import { beforeEach, describe, expect, test, vi } from 'vitest';

import { boardBuilderApi } from '@/src/app/api/api';
import { BoardBuilderPhase, BoardCheckRule, CriticVerdict, ProposeResult } from '@/src/models/analytics/board-builder';
import { QueryAssistantRole } from '@/src/models/analytics/query-assistant';
import { buildCriticMessage, reviewPhase } from '@/src/server/board-builder/review';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';

vi.mock('@/src/app/api/api', () => ({ boardBuilderApi: { chatCompletion: vi.fn() } }));

const RESULT: ProposeResult = {
  contract_version: '2',
  phase: BoardBuilderPhase.Propose,
  summary: 'Cost by model.',
  not_split_by: [],
  widgets: [],
  dropped: [],
  changed: [],
};

const CALL = {
  question: 'What drives LLM costs?',
  subQuestions: ['Which models cost the most?'],
  result: RESULT,
  deployment: 'critic',
};
const signal = new AbortController().signal;
const USAGE = { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 };

const answer = (content: string) => ({
  success: true,
  response: {
    choices: [{ index: 0, finish_reason: 'stop', message: { role: QueryAssistantRole.Assistant, content } }],
    usage: USAGE,
  },
});

describe('buildCriticMessage', () => {
  test('names the question, the sub-questions and the plan', () => {
    expect(buildCriticMessage(CALL.question, CALL.subQuestions, RESULT)).toBe(
      `Question: "What drives LLM costs?"\nSub-questions from the plan, in widget order: ["Which models cost the most?"]\nPlan:\n${JSON.stringify(RESULT)}`,
    );
  });
});

describe('reviewPhase', () => {
  beforeEach(() => {
    vi.mocked(boardBuilderApi.chatCompletion).mockResolvedValue(
      answer(
        '```json\n{"verdict":"fail","issues":[{"target":"widget:w3","rule":"coherence","detail":"Ranks by total."}]}\n```',
      ),
    );
  });

  test('sends one user message to the critic with the token and returns its verdict and usage', async () => {
    expect(await reviewPhase(CALL, TOKEN_MOCK, signal)).toEqual({
      review: {
        verdict: CriticVerdict.Fail,
        issues: [{ target: 'widget:w3', rule: BoardCheckRule.Coherence, detail: 'Ranks by total.' }],
      },
      usage: USAGE,
    });
    expect(boardBuilderApi.chatCompletion).toHaveBeenCalledWith(
      [{ role: QueryAssistantRole.User, content: buildCriticMessage(CALL.question, CALL.subQuestions, RESULT) }],
      'critic',
      TOKEN_MOCK,
      signal,
    );
  });

  test('returns no review when the critic call fails', async () => {
    vi.mocked(boardBuilderApi.chatCompletion).mockResolvedValue({ success: false, status: 500 });
    expect(await reviewPhase(CALL, TOKEN_MOCK, signal)).toEqual({ review: null });
  });

  test('returns no review when the answer cannot be read', async () => {
    vi.mocked(boardBuilderApi.chatCompletion).mockResolvedValue(answer('No verdict.'));
    expect((await reviewPhase(CALL, TOKEN_MOCK, signal)).review).toBeNull();
  });
});
