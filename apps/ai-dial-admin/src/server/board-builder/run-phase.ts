import { boardBuilderApi } from '@/src/app/api/api';
import { ComparePeriod } from '@/src/components/Analytics/Usage/models';
import { BOARD_BUILDER_DEFAULT_PERIOD, BOARD_BUILDER_MAX_ATTEMPTS } from '@/src/constants/analytics/board-builder';
import {
  BoardBuilderErrorCode,
  BoardBuilderPhase,
  BoardBuilderRequest,
  BoardBuilderStep,
  BoardBuilderUsage,
  BoardCheckFailure,
  BoardCheckRule,
  BuildResult,
  CriticVerdict,
  DroppedWidget,
  PlannedWidget,
  ProposeResult,
  ReviewNote,
  UnderstandResult,
} from '@/src/models/analytics/board-builder';
import { DashboardWidget, WidgetView } from '@/src/models/analytics/dashboard';
import { QueryAssistantMessage, QueryAssistantRole } from '@/src/models/analytics/query-assistant';
import { SavedQueryTimeMode } from '@/src/models/analytics/saved-query';
import { checkWidgetData } from '@/src/server/board-builder/check-data';
import { checkPlan } from '@/src/server/board-builder/check-plan';
import { AttemptEvaluation, RunPhaseOptions, RunPhaseResult } from '@/src/server/board-builder/models';
import { parsePhaseAnswer } from '@/src/server/board-builder/parse-contract';
import { reviewPhase } from '@/src/server/board-builder/review';
import { packBoardLayout, toStoredBoardWidget } from '@/src/utils/analytics/board-layout';

const failure = (target: string, rule: BoardCheckRule, detail: string): BoardCheckFailure => ({ target, rule, detail });

const errorResult = (code: BoardBuilderErrorCode, reasons: BoardCheckFailure[]): RunPhaseResult => ({
  error: { code, reasons },
});

const cancelled = (): RunPhaseResult => errorResult(BoardBuilderErrorCode.Cancelled, []);

const addUsage = (total: BoardBuilderUsage, usage?: BoardBuilderUsage): void => {
  total.prompt_tokens += usage?.prompt_tokens ?? 0;
  total.completion_tokens += usage?.completion_tokens ?? 0;
  total.total_tokens += usage?.total_tokens ?? 0;
};

export const validateRequest = (request: BoardBuilderRequest): BoardCheckFailure[] => {
  const failures: BoardCheckFailure[] = [];
  if (!Object.values(BoardBuilderPhase).includes(request?.phase)) {
    failures.push(failure('request', BoardCheckRule.Contract, 'The phase must be understand, propose or build.'));
  }
  if (typeof request?.message !== 'string') {
    failures.push(failure('request', BoardCheckRule.Contract, 'The message must be text.'));
  }
  const state = request?.state ?? {};
  if (request?.phase === BoardBuilderPhase.Propose && !state.understand && !state.board) {
    failures.push(
      failure('request', BoardCheckRule.Contract, 'Propose needs the confirmed Understand output or a board.'),
    );
  }
  if (request?.phase === BoardBuilderPhase.Build && !state.propose?.widgets?.length) {
    failures.push(failure('request', BoardCheckRule.Contract, 'Build needs the confirmed Propose output.'));
  }
  return failures;
};

export const buildRetryMessage = (failures: BoardCheckFailure[]): string =>
  [
    'The previous answer failed these checks. Fix only what they name and return the whole output again, in the same contract:',
    ...failures.map(({ target, rule, detail }) => `- ${target} [${rule}]: ${detail}`),
  ].join('\n');

const getQuestion = (request: BoardBuilderRequest): string =>
  request.state.understand?.understood_as ?? request.state.board?.name ?? request.message;

const getBoardTime = (request: BoardBuilderRequest) =>
  request.state.understand?.time ??
  request.state.board?.time ?? { mode: SavedQueryTimeMode.Relative, period: BOARD_BUILDER_DEFAULT_PERIOD };

const getBoardCompare = (request: BoardBuilderRequest): ComparePeriod =>
  request.state.understand?.compare ?? request.state.board?.compare ?? ComparePeriod.Off;

const widgetTargets = (widget: PlannedWidget, index: number): string[] => [
  `widget:${widget.id}`,
  `widget:${index + 1}`,
];

const isWidgetFailure = (widgets: PlannedWidget[], item: BoardCheckFailure): boolean =>
  widgets.some((widget, index) => widgetTargets(widget, index).includes(item.target));

const failingWidgetIds = (widgets: PlannedWidget[], failures: BoardCheckFailure[]): Set<string> =>
  new Set(
    widgets
      .filter((widget, index) => failures.some((item) => widgetTargets(widget, index).includes(item.target)))
      .map((widget) => widget.id),
  );

const hasBoardFailure = (widgets: PlannedWidget[], failures: BoardCheckFailure[]): boolean =>
  failures.some((item) => !isWidgetFailure(widgets, item));

const lastReason = (widget: PlannedWidget, index: number, failures: BoardCheckFailure[]): string =>
  failures.filter((item) => widgetTargets(widget, index).includes(item.target)).pop()?.detail ?? 'It kept failing.';

const criticFailures = (issues: BoardCheckFailure[]): BoardCheckFailure[] =>
  issues.length
    ? issues
    : [failure('board', BoardCheckRule.Coherence, 'The critic rejected the result without naming an issue.')];

const toReviewNotes = (widgets: PlannedWidget[], issues: BoardCheckFailure[]): ReviewNote[] =>
  issues.map(({ target, detail }) => ({
    widget_id: widgets.find((widget, index) => widgetTargets(widget, index).includes(target))?.id ?? null,
    detail,
  }));

const toDashboardWidget = (widget: PlannedWidget): DashboardWidget => ({
  id: widget.id,
  title: widget.title,
  description: widget.description,
  inline_query: widget.inline_query,
  saved_query_id: widget.saved_query_id,
  row_limit: widget.row_limit,
  view: widget.view as unknown as WidgetView,
  value_column: widget.value_column,
  change_direction: widget.change_direction,
  settings: widget.settings,
  layout: { x: 0, y: 0, w: 0, h: 0 },
});

const evaluateAttempt = async (
  options: RunPhaseOptions,
  content: string,
  attempt: number,
  usage: BoardBuilderUsage,
  canCriticSendBack: boolean,
): Promise<AttemptEvaluation> => {
  const { request, token, signal, onProgress } = options;
  const parsed = parsePhaseAnswer(request.phase as BoardBuilderPhase.Understand | BoardBuilderPhase.Propose, content);
  if (!parsed.result) return { failures: parsed.failures, reviewed: false };
  const result = parsed.result;
  if (result.phase !== BoardBuilderPhase.Propose) return { result, failures: [], reviewed: false };

  onProgress({ step: BoardBuilderStep.CheckingPlan, attempt });
  const failures = checkPlan(result);
  let reviewed = false;
  let isSentBackByCritic = false;
  let notes: BoardCheckFailure[] = [];

  const critic = process.env.DIAL_BOARD_CRITIC_DEPLOYMENT;
  if (!failures.length && critic) {
    onProgress({ step: BoardBuilderStep.Reviewing, attempt });
    const subQuestions = result.widgets.map((widget) => widget.sub_question);
    const { review, usage: criticUsage } = await reviewPhase(
      { question: getQuestion(request), subQuestions, result, deployment: critic },
      token,
      signal,
    );
    addUsage(usage, criticUsage);
    reviewed = review != null;
    if (review?.verdict === CriticVerdict.Fail) {
      isSentBackByCritic = canCriticSendBack;
      if (canCriticSendBack) failures.push(...criticFailures(review.issues));
      else notes = review.issues;
    }
  }

  if (!hasBoardFailure(result.widgets, failures)) {
    onProgress({ step: BoardBuilderStep.CheckingData, attempt });
    const failing = failingWidgetIds(result.widgets, failures);
    const period = getBoardTime(request).period;
    const dataFailures = await Promise.all(
      result.widgets
        .filter((widget) => !failing.has(widget.id))
        .map((widget) => checkWidgetData(toDashboardWidget(widget), period, token, signal)),
    );
    failures.push(...dataFailures.filter((item): item is BoardCheckFailure => item != null));
  }

  return {
    result: { ...result, review_notes: toReviewNotes(result.widgets, notes) },
    failures,
    reviewed,
    isSentBackByCritic,
  };
};

const finishPropose = (
  result: ProposeResult,
  failures: BoardCheckFailure[],
  kept: Map<string, PlannedWidget>,
): ProposeResult => {
  const failing = failingWidgetIds(result.widgets, failures);
  const widgets: PlannedWidget[] = [];
  const dropped: DroppedWidget[] = [...result.dropped];
  result.widgets.forEach((widget, index) => {
    if (!failing.has(widget.id)) widgets.push(widget);
    else if (kept.has(widget.id)) widgets.push(kept.get(widget.id) as PlannedWidget);
    else dropped.push({ sub_question: widget.sub_question, reason: lastReason(widget, index, failures) });
  });
  const reviewNotes = (result.review_notes ?? []).filter(
    (note) => note.widget_id == null || widgets.some((widget) => widget.id === note.widget_id),
  );
  return { ...result, widgets, dropped, review_notes: reviewNotes };
};

export const assembleBoard = (request: BoardBuilderRequest): BuildResult => {
  const propose = request.state.propose as ProposeResult;
  return {
    contract_version: propose.contract_version,
    phase: BoardBuilderPhase.Build,
    time: getBoardTime(request),
    compare: getBoardCompare(request),
    widgets: packBoardLayout(propose.widgets.map(toDashboardWidget)).map(toStoredBoardWidget),
    dropped: propose.dropped ?? [],
    changed: [],
  };
};

const isPropose = (result?: UnderstandResult | ProposeResult): result is ProposeResult =>
  result?.phase === BoardBuilderPhase.Propose;

export const runPhase = async (options: RunPhaseOptions): Promise<RunPhaseResult> => {
  const { request, token, signal, onProgress } = options;
  const builder = process.env.DIAL_BOARD_BUILDER_DEPLOYMENT;
  if (!builder) {
    return errorResult(BoardBuilderErrorCode.NotConfigured, [
      failure('builder', BoardCheckRule.Contract, 'The board builder is not configured.'),
    ]);
  }
  const invalid = validateRequest(request);
  if (invalid.length) return errorResult(BoardBuilderErrorCode.InvalidRequest, invalid);

  const usage: BoardBuilderUsage = { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 };
  if (request.phase === BoardBuilderPhase.Build) {
    return { outcome: { result: assembleBoard(request), reviewed: false, attempts: 0, usage } };
  }

  const messages: QueryAssistantMessage[] = [
    {
      role: QueryAssistantRole.User,
      content: JSON.stringify({ phase: request.phase, message: request.message, state: request.state }),
    },
  ];
  const kept = new Map<string, PlannedWidget>();
  let last: AttemptEvaluation = { failures: [], reviewed: false };
  let attempts = 0;
  let hasCriticSentBack = false;

  for (let attempt = 1; attempt <= BOARD_BUILDER_MAX_ATTEMPTS; attempt++) {
    if (signal.aborted) return cancelled();
    attempts = attempt;
    onProgress({ step: attempt === 1 ? BoardBuilderStep.CallingBuilder : BoardBuilderStep.Retrying, attempt });

    const response = await boardBuilderApi.chatCompletion(messages, builder, token, signal);
    if (signal.aborted) return cancelled();
    if (!response.success || !response.response) {
      last = {
        failures: [
          failure(
            'builder',
            BoardCheckRule.Contract,
            `The builder call failed: ${response.errorMessage ?? response.errorHeader ?? 'no details'}.`,
          ),
        ],
        reviewed: false,
      };
      continue;
    }
    addUsage(usage, response.response.usage);
    const content = response.response.choices?.[0]?.message?.content ?? '';

    const canCriticSendBack = !hasCriticSentBack && attempt < BOARD_BUILDER_MAX_ATTEMPTS;
    last = await evaluateAttempt(options, content, attempt, usage, canCriticSendBack);
    hasCriticSentBack ||= Boolean(last.isSentBackByCritic);
    if (signal.aborted) return cancelled();
    if (last.result && !last.failures.length) {
      return { outcome: { result: last.result, reviewed: last.reviewed, attempts, usage } };
    }

    if (isPropose(last.result) && !hasBoardFailure(last.result.widgets, last.failures)) {
      const failing = failingWidgetIds(last.result.widgets, last.failures);
      last.result.widgets.filter((widget) => !failing.has(widget.id)).forEach((widget) => kept.set(widget.id, widget));
    }
    messages.push(
      { role: QueryAssistantRole.Assistant, content },
      { role: QueryAssistantRole.User, content: buildRetryMessage(last.failures) },
    );
  }

  if (isPropose(last.result) && !hasBoardFailure(last.result.widgets, last.failures)) {
    return {
      outcome: {
        result: finishPropose(last.result, last.failures, kept),
        reviewed: last.reviewed,
        attempts,
        usage,
      },
    };
  }
  const code = last.result ? BoardBuilderErrorCode.PhaseFailed : BoardBuilderErrorCode.BuilderFailed;
  return errorResult(code, last.failures);
};
