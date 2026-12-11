import { beforeEach, describe, expect, test, vi } from 'vitest';

import { boardBuilderApi } from '@/src/app/api/api';
import {
  BoardBuilderErrorCode,
  BoardBuilderPhase,
  BoardBuilderRequest,
  BoardBuilderStep,
  BoardCheckRule,
  BuildResult,
  CriticVerdict,
} from '@/src/models/analytics/board-builder';
import { QueryAssistantRole } from '@/src/models/analytics/query-assistant';
import { checkWidgetData } from '@/src/server/board-builder/check-data';
import { reviewPhase } from '@/src/server/board-builder/review';
import { assembleBoard, buildRetryMessage, runPhase, validateRequest } from '@/src/server/board-builder/run-phase';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';

vi.mock('@/src/app/api/api', () => ({ boardBuilderApi: { chatCompletion: vi.fn() } }));
vi.mock('@/src/server/board-builder/check-data');
vi.mock('@/src/server/board-builder/review');

const USAGE = { prompt_tokens: 100, completion_tokens: 10, total_tokens: 110 };

const UNDERSTAND = {
  contract_version: '2',
  phase: 'understand',
  understood_as: 'What drives LLM costs from month to month?',
  board: { name: 'LLM cost drivers', description: 'Costs.', form: 'drivers' },
  key_facts: [{ label: 'Period', value: 'Last 30 days' }],
  time: { mode: 'relative', period: '30d' },
  compare: 'previous-month',
  changed: [],
};

const planned = (id: string, title: string, chart: string) => ({
  id,
  sub_question: title,
  view: chart === 'bar' ? 'bar_chart' : 'line_chart',
  data: 'a',
  filter: '',
  sort: '',
  compare: '',
  lets_you_see: 'b',
  title,
  inline_query: {
    name: title,
    sql: 'SELECT deployment AS model FROM dial_usage_log',
    result_view: 'chart',
    chart: { type: chart, x_field: 'model', y_field: ['cost'] },
  },
  row_limit: 10,
});

const PROPOSE = {
  contract_version: '2',
  phase: 'propose',
  summary: 'Cost by model and per day.',
  not_split_by: ['users'],
  widgets: [planned('w1', 'Cost by model', 'bar'), planned('w2', 'Cost per day', 'line')],
  changed: [],
};

const answer = (value: unknown) => ({
  success: true,
  response: {
    choices: [
      {
        index: 0,
        finish_reason: 'stop',
        message: { role: QueryAssistantRole.Assistant, content: `\`\`\`json\n${JSON.stringify(value)}\n\`\`\`` },
      },
    ],
    usage: USAGE,
  },
});

const request = (phase: BoardBuilderPhase, state: BoardBuilderRequest['state'] = {}): BoardBuilderRequest => ({
  phase,
  message: 'next',
  state,
});

const run = (req: BoardBuilderRequest, signal = new AbortController().signal) => {
  const onProgress = vi.fn();
  return { onProgress, promise: runPhase({ request: req, token: TOKEN_MOCK, signal, onProgress }) };
};

describe('validateRequest', () => {
  test('accepts Understand with no state', () => {
    expect(validateRequest(request(BoardBuilderPhase.Understand))).toEqual([]);
  });

  test('refuses Build without a confirmed Propose output', () => {
    expect(validateRequest(request(BoardBuilderPhase.Build, { understand: UNDERSTAND as never }))[0].detail).toBe(
      'Build needs the confirmed Propose output.',
    );
  });

  test('refuses an unknown phase', () => {
    expect(validateRequest({ phase: 'other', message: 'x', state: {} } as never)[0].detail).toBe(
      'The phase must be understand, propose or build.',
    );
  });
});

describe('buildRetryMessage', () => {
  test('lists every failure with its target and rule', () => {
    expect(buildRetryMessage([{ target: 'widget:w1', rule: BoardCheckRule.Words, detail: 'No alias.' }])).toBe(
      'The previous answer failed these checks. Fix only what they name and return the whole output again, in the same contract:\n- widget:w1 [words]: No alias.',
    );
  });
});

describe('runPhase', () => {
  beforeEach(() => {
    vi.stubEnv('DIAL_BOARD_BUILDER_DEPLOYMENT', 'builder');
    vi.stubEnv('DIAL_BOARD_CRITIC_DEPLOYMENT', undefined);
    vi.mocked(checkWidgetData).mockResolvedValue(null);
    vi.mocked(reviewPhase).mockResolvedValue({ review: { verdict: CriticVerdict.Pass, issues: [] }, usage: USAGE });
  });

  test('answers not configured without calling Core when the builder is unset', async () => {
    vi.stubEnv('DIAL_BOARD_BUILDER_DEPLOYMENT', undefined);
    const { promise } = run(request(BoardBuilderPhase.Understand));
    expect((await promise).error?.code).toBe(BoardBuilderErrorCode.NotConfigured);
    expect(boardBuilderApi.chatCompletion).not.toHaveBeenCalled();
  });

  test('refuses a request without its prerequisite state before calling Core', async () => {
    const { promise } = run(request(BoardBuilderPhase.Build));
    expect((await promise).error?.code).toBe(BoardBuilderErrorCode.InvalidRequest);
    expect(boardBuilderApi.chatCompletion).not.toHaveBeenCalled();
  });

  test('returns Understand on the first attempt with the envelope sent under the token', async () => {
    vi.mocked(boardBuilderApi.chatCompletion).mockResolvedValue(answer(UNDERSTAND));
    const { promise, onProgress } = run({
      phase: BoardBuilderPhase.Understand,
      message: 'Why did costs go up?',
      state: {},
    });
    expect(await promise).toEqual({ outcome: { result: UNDERSTAND, reviewed: false, attempts: 1, usage: USAGE } });
    expect(boardBuilderApi.chatCompletion).toHaveBeenCalledWith(
      [
        {
          role: QueryAssistantRole.User,
          content: JSON.stringify({ phase: 'understand', message: 'Why did costs go up?', state: {} }),
        },
      ],
      'builder',
      TOKEN_MOCK,
      expect.any(AbortSignal),
    );
    expect(onProgress).toHaveBeenCalledWith({ step: BoardBuilderStep.CallingBuilder, attempt: 1 });
    expect(reviewPhase).not.toHaveBeenCalled();
  });

  test('retries Propose with the critic issues and returns the reviewed second answer', async () => {
    vi.stubEnv('DIAL_BOARD_CRITIC_DEPLOYMENT', 'critic');
    vi.mocked(boardBuilderApi.chatCompletion).mockResolvedValue(answer(PROPOSE));
    const issue = { target: 'widget:1', rule: BoardCheckRule.Coherence, detail: 'Overlaps widget 2.' };
    vi.mocked(reviewPhase)
      .mockResolvedValueOnce({ review: { verdict: CriticVerdict.Fail, issues: [issue] } })
      .mockResolvedValueOnce({ review: { verdict: CriticVerdict.Pass, issues: [] } });

    const { promise, onProgress } = run(request(BoardBuilderPhase.Propose, { understand: UNDERSTAND as never }));
    const { outcome } = await promise;

    expect(outcome?.attempts).toBe(2);
    expect(outcome?.reviewed).toBe(true);
    expect(outcome?.result).toMatchObject({ review_notes: [] });
    expect(onProgress).toHaveBeenCalledWith({ step: BoardBuilderStep.Retrying, attempt: 2 });
    expect(vi.mocked(boardBuilderApi.chatCompletion).mock.lastCall?.[0].slice(1)).toEqual([
      { role: QueryAssistantRole.Assistant, content: answer(PROPOSE).response.choices[0].message.content },
      { role: QueryAssistantRole.User, content: buildRetryMessage([issue]) },
    ]);
  });

  test('keeps a widget the critic still disputes after one retry and returns the issue as a note', async () => {
    vi.stubEnv('DIAL_BOARD_CRITIC_DEPLOYMENT', 'critic');
    vi.mocked(boardBuilderApi.chatCompletion).mockResolvedValue(answer(PROPOSE));
    const issue = { target: 'widget:1', rule: BoardCheckRule.Coherence, detail: 'The query counts something else.' };
    vi.mocked(reviewPhase).mockResolvedValue({ review: { verdict: CriticVerdict.Fail, issues: [issue] } });

    const { promise } = run(request(BoardBuilderPhase.Propose, { understand: UNDERSTAND as never }));
    const { outcome } = await promise;

    expect(boardBuilderApi.chatCompletion).toHaveBeenCalledTimes(2);
    expect(reviewPhase).toHaveBeenCalledTimes(2);
    expect(outcome?.attempts).toBe(2);
    expect(outcome?.result).toEqual({
      ...PROPOSE,
      dropped: [],
      review_notes: [{ widget_id: 'w1', detail: issue.detail }],
    });
  });

  test('returns the plan with a note when the critic keeps an issue about the plan as a whole', async () => {
    vi.stubEnv('DIAL_BOARD_CRITIC_DEPLOYMENT', 'critic');
    vi.mocked(boardBuilderApi.chatCompletion).mockResolvedValue(answer(PROPOSE));
    const issue = { target: 'board', rule: BoardCheckRule.Coherence, detail: 'Two widgets overlap.' };
    vi.mocked(reviewPhase).mockResolvedValue({ review: { verdict: CriticVerdict.Fail, issues: [issue] } });

    const { promise } = run(request(BoardBuilderPhase.Propose, { understand: UNDERSTAND as never }));
    const { outcome, error } = await promise;

    expect(error).toBeUndefined();
    expect(outcome?.result).toMatchObject({
      widgets: PROPOSE.widgets,
      review_notes: [{ widget_id: null, detail: issue.detail }],
    });
  });

  test('removes the note of a widget that is dropped by its data check', async () => {
    vi.stubEnv('DIAL_BOARD_CRITIC_DEPLOYMENT', 'critic');
    vi.mocked(boardBuilderApi.chatCompletion).mockResolvedValue(answer(PROPOSE));
    const issue = { target: 'widget:w2', rule: BoardCheckRule.Coherence, detail: 'The query counts something else.' };
    const noData = { target: 'widget:w2', rule: BoardCheckRule.Data, detail: 'The query returned no data.' };
    vi.mocked(reviewPhase).mockResolvedValue({ review: { verdict: CriticVerdict.Fail, issues: [issue] } });
    vi.mocked(checkWidgetData).mockImplementation(async (widget) => (widget.id === 'w2' ? noData : null));

    const { promise } = run(request(BoardBuilderPhase.Propose, { understand: UNDERSTAND as never }));
    const { outcome } = await promise;

    expect(outcome?.result).toEqual({
      ...PROPOSE,
      widgets: [PROPOSE.widgets[0]],
      dropped: [{ sub_question: 'Cost per day', reason: noData.detail }],
      review_notes: [],
    });
  });

  test('returns the result as not reviewed when the critic gives no verdict', async () => {
    vi.stubEnv('DIAL_BOARD_CRITIC_DEPLOYMENT', 'critic');
    vi.mocked(boardBuilderApi.chatCompletion).mockResolvedValue(answer(PROPOSE));
    vi.mocked(reviewPhase).mockResolvedValue({ review: null });
    const { promise } = run(request(BoardBuilderPhase.Propose, { understand: UNDERSTAND as never }));
    expect((await promise).outcome?.reviewed).toBe(false);
  });

  test('drops a planned widget that fails its data check on every attempt and keeps the rest', async () => {
    vi.mocked(boardBuilderApi.chatCompletion).mockResolvedValue(answer(PROPOSE));
    const noData = {
      target: 'widget:w2',
      rule: BoardCheckRule.Data,
      detail: 'The query returned no data for the board period.',
    };
    vi.mocked(checkWidgetData).mockImplementation(async (widget) => (widget.id === 'w2' ? noData : null));

    const { promise } = run(request(BoardBuilderPhase.Propose, { understand: UNDERSTAND as never }));
    const { outcome } = await promise;

    expect(boardBuilderApi.chatCompletion).toHaveBeenCalledTimes(3);
    expect(checkWidgetData).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'w1' }),
      '30d',
      TOKEN_MOCK,
      expect.any(AbortSignal),
    );
    expect(outcome?.result).toEqual({
      ...PROPOSE,
      widgets: [PROPOSE.widgets[0]],
      dropped: [{ sub_question: 'Cost per day', reason: noData.detail }],
      review_notes: [],
    });
  });

  test('assembles Build from the confirmed plan, laid out and stored, without calling the model', async () => {
    const plan = { ...PROPOSE, dropped: [{ sub_question: 'Errors', reason: 'No data.' }] };
    const { promise } = run(
      request(BoardBuilderPhase.Build, { understand: UNDERSTAND as never, propose: plan as never }),
    );
    const { outcome } = await promise;

    expect(boardBuilderApi.chatCompletion).not.toHaveBeenCalled();
    expect(checkWidgetData).not.toHaveBeenCalled();
    expect(outcome?.result).toEqual(
      assembleBoard(request(BoardBuilderPhase.Build, { understand: UNDERSTAND as never, propose: plan as never })),
    );
    expect(outcome?.result).toMatchObject({
      phase: BoardBuilderPhase.Build,
      time: UNDERSTAND.time,
      compare: UNDERSTAND.compare,
      dropped: plan.dropped,
    });
    const widgets = (outcome?.result as BuildResult).widgets;
    expect(widgets.map(({ layout }) => layout)).toEqual([
      { x: 0, y: 0, w: 6, h: 4 },
      { x: 6, y: 0, w: 6, h: 4 },
    ]);
    expect(widgets[0]).toMatchObject({ id: 'w1', settings: { chart: { type: 'bar' } } });
    expect(widgets[0].view).toBeUndefined();
  });

  test('ends Understand with an error after three answers without a contract block', async () => {
    vi.mocked(boardBuilderApi.chatCompletion).mockResolvedValue({
      success: true,
      response: {
        choices: [
          { index: 0, finish_reason: 'stop', message: { role: QueryAssistantRole.Assistant, content: 'Prose.' } },
        ],
      },
    });
    const { promise } = run(request(BoardBuilderPhase.Understand));
    expect(await promise).toEqual({
      error: {
        code: BoardBuilderErrorCode.BuilderFailed,
        reasons: [
          { target: 'answer', rule: BoardCheckRule.Contract, detail: 'The answer holds no fenced JSON block.' },
        ],
      },
    });
    expect(boardBuilderApi.chatCompletion).toHaveBeenCalledTimes(3);
  });

  test('stops without further calls once the client aborts', async () => {
    const controller = new AbortController();
    vi.mocked(boardBuilderApi.chatCompletion).mockImplementation(async () => {
      controller.abort();
      return { success: false, status: 0 };
    });
    const { promise } = run(request(BoardBuilderPhase.Understand), controller.signal);
    expect((await promise).error?.code).toBe(BoardBuilderErrorCode.Cancelled);
    expect(boardBuilderApi.chatCompletion).toHaveBeenCalledOnce();
  });
});
