import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useRouter } from 'next/navigation';

import { createDashboard, replaceDashboard } from '@/src/app/[lang]/dashboards/custom-actions';
import {
  BoardBuilderRun,
  BoardBuilderStatus,
  BoardBuilderUiStep,
} from '@/src/components/Analytics/BoardBuilder/models';
import {
  streamBoardBuilder,
  toRequestFailure,
} from '@/src/components/Analytics/BoardBuilder/utils/stream-board-builder';
import { getDashboardWriteErrorNotification } from '@/src/components/Analytics/CustomDashboards/utils/write-error';
import { ComparePeriod } from '@/src/components/Analytics/Usage/models';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useTimeFilter } from '@/src/hooks/use-time-filter';
import { useI18n } from '@/src/locales/client';
import {
  BoardBuilderError,
  BoardBuilderErrorCode,
  BoardBuilderPhase,
  BoardBuilderProgress,
  BoardBuilderState,
  BoardCheckRule,
  BoardPhaseResult,
  BuildResult,
  ProposeResult,
  UnderstandResult,
} from '@/src/models/analytics/board-builder';
import { Dashboard } from '@/src/models/analytics/dashboard';
import { SavedQueryRelativeTime, SavedQueryTimeMode } from '@/src/models/analytics/saved-query';
import { toBoardDashboardRequest, toBoardPlan, toCurrentBoard } from '@/src/utils/analytics/board-builder-request';
import { getDashboardHref, toDashboardTime, toTimeFilterValue } from '@/src/utils/analytics/dashboard-request';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';

const STEP_ORDER = [
  BoardBuilderUiStep.Start,
  BoardBuilderUiStep.Understand,
  BoardBuilderUiStep.Propose,
  BoardBuilderUiStep.Build,
];

interface RunOutcome {
  error: BoardBuilderError | null;
  result: BoardPhaseResult | null;
}

const toNothingBuilt = (result: BuildResult, nothingBuilt: string): BoardBuilderError => ({
  code: BoardBuilderErrorCode.PhaseFailed,
  reasons: [
    { target: 'board', rule: BoardCheckRule.Data, detail: nothingBuilt },
    ...result.dropped.map((item) => ({
      target: item.sub_question,
      rule: BoardCheckRule.Data,
      detail: `${item.sub_question}: ${item.reason}`,
    })),
  ],
});

export const useBoardBuilder = (stored?: Dashboard) => {
  const t = useI18n();
  const router = useRouter();
  const { showNotification } = useNotification();

  const [step, setStep] = useState(stored ? BoardBuilderUiStep.Propose : BoardBuilderUiStep.Start);
  const [question, setQuestion] = useState('');
  const [understand, setUnderstand] = useState<UnderstandResult>();
  const [propose, setPropose] = useState<ProposeResult | undefined>(() => (stored ? toBoardPlan(stored) : undefined));
  const [build, setBuild] = useState<BuildResult>();
  const [status, setStatus] = useState(BoardBuilderStatus.Idle);
  const [progress, setProgress] = useState<BoardBuilderProgress[]>([]);
  const [error, setError] = useState<BoardBuilderError | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [compare, setCompare] = useState<ComparePeriod>(stored?.compare ?? ComparePeriod.Off);
  const timeFilter = useTimeFilter({ defaultTimeFilter: toTimeFilterValue(stored?.time) });
  const { timePeriod, timeRange, isCustom, onTimePeriodChange } = timeFilter;

  const abortRef = useRef<AbortController | null>(null);
  const retryRef = useRef<(() => void) | null>(null);
  const board = useMemo(() => (stored ? toCurrentBoard(stored) : undefined), [stored]);
  const isRunning = status === BoardBuilderStatus.Running;

  useEffect(() => () => abortRef.current?.abort(), []);

  const headerTime = useMemo<SavedQueryRelativeTime | undefined>(
    () => (isCustom ? undefined : { mode: SavedQueryTimeMode.Relative, period: timePeriod }),
    [isCustom, timePeriod],
  );

  const getState = useCallback(
    (isPlanIncluded: boolean): BoardBuilderState => ({
      ...(understand ? { understand: { ...understand, time: headerTime ?? understand.time, compare } } : {}),
      ...(isPlanIncluded && propose ? { propose } : {}),
      ...(board ? { board: { ...board, time: headerTime ?? board.time, compare } } : {}),
    }),
    [understand, propose, board, headerTime, compare],
  );

  const applyResult = useCallback(
    (result: BoardPhaseResult, target: BoardBuilderUiStep) => {
      if (result.phase === BoardBuilderPhase.Understand) {
        setUnderstand(result);
        setPropose(undefined);
        setBuild(undefined);
        onTimePeriodChange(result.time.period);
        setCompare(result.compare);
      } else if (result.phase === BoardBuilderPhase.Propose) {
        setPropose(result);
        setBuild(undefined);
      } else {
        setBuild(result);
      }
      setStep(target);
    },
    [onTimePeriodChange],
  );

  const saveBoard = useCallback(
    async (result: BuildResult) => {
      const request = toBoardDashboardRequest(
        result,
        toDashboardTime(timePeriod, timeRange, isCustom),
        compare,
        understand?.board,
        stored,
      );
      setIsSaving(true);
      const res = stored
        ? await replaceDashboard(stored.id, request, stored.generation)
        : await createDashboard(request);
      if (!res.success || !res.response) {
        const title = t(stored ? BoardBuilderI18nKey.SaveFailed : BoardBuilderI18nKey.CreateFailed);
        showNotification(
          stored
            ? getDashboardWriteErrorNotification(res, t)
            : getErrorNotification(title, res.errorMessage, res.requestId),
        );
        retryRef.current = () => void saveBoard(result);
        setIsSaving(false);
        setError({
          code: BoardBuilderErrorCode.BuilderFailed,
          reasons: [{ target: 'board', rule: BoardCheckRule.Contract, detail: res.errorMessage ?? title }],
        });
        setStatus(BoardBuilderStatus.Failed);
        return;
      }
      const dropped = result.dropped.map((item) => item.sub_question).join('; ');
      showNotification(
        getSuccessNotification(
          t(stored ? BoardBuilderI18nKey.Saved : BoardBuilderI18nKey.Created),
          dropped ? `${t(BoardBuilderI18nKey.Dropped)}: ${dropped}` : res.response.name,
        ),
      );
      router.push(getDashboardHref(res.response.id));
    },
    [compare, isCustom, router, showNotification, stored, t, timePeriod, timeRange, understand],
  );

  const execute = useCallback(
    async (run: BoardBuilderRun) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      retryRef.current = () => void execute(run);
      setStep(run.target);
      setStatus(BoardBuilderStatus.Running);
      setProgress([]);
      setError(null);

      const outcome: RunOutcome = { error: null, result: null };
      const failure = t(BoardBuilderI18nKey.RequestFailed);
      try {
        await streamBoardBuilder(
          run.request,
          controller.signal,
          {
            onProgress: (item) => setProgress((prev) => [...prev, item]),
            onResult: (result) => {
              outcome.result = result;
              applyResult(result, run.target);
            },
            onError: (item) => {
              outcome.error = item;
            },
          },
          failure,
        );
      } catch {
        outcome.error = toRequestFailure(failure);
      }

      if (controller.signal.aborted) {
        setStep(run.origin);
        setStatus(BoardBuilderStatus.Idle);
        setProgress([]);
        return;
      }
      const built = outcome.result?.phase === BoardBuilderPhase.Build ? outcome.result : null;
      if (!outcome.error && built?.widgets.length) {
        await saveBoard(built);
        return;
      }
      const nothingBuilt = built ? toNothingBuilt(built, t(BoardBuilderI18nKey.NothingBuilt)) : null;
      const runError = outcome.error ?? nothingBuilt ?? (outcome.result ? null : toRequestFailure(failure));
      setError(runError);
      setStatus(runError ? BoardBuilderStatus.Failed : BoardBuilderStatus.Idle);
    },
    [applyResult, saveBoard, t],
  );

  const start = useCallback(
    (text: string) => {
      setQuestion(text);
      void execute({
        request: { phase: BoardBuilderPhase.Understand, message: text, state: {} },
        origin: BoardBuilderUiStep.Start,
        target: BoardBuilderUiStep.Understand,
      });
    },
    [execute],
  );

  const send = useCallback(
    (message: string) => {
      if (!question) setQuestion(message);
      const phase = step === BoardBuilderUiStep.Understand ? BoardBuilderPhase.Understand : BoardBuilderPhase.Propose;
      const target =
        step === BoardBuilderUiStep.Understand ? BoardBuilderUiStep.Understand : BoardBuilderUiStep.Propose;
      void execute({ request: { phase, message, state: getState(true) }, origin: step, target });
    },
    [execute, getState, question, step],
  );

  const next = useCallback(() => {
    if (step === BoardBuilderUiStep.Understand) {
      const request = { phase: BoardBuilderPhase.Propose, message: question, state: getState(false) };
      setPropose(undefined);
      setBuild(undefined);
      void execute({ request, origin: step, target: BoardBuilderUiStep.Propose });
    } else if (step === BoardBuilderUiStep.Propose) {
      const request = { phase: BoardBuilderPhase.Build, message: question, state: getState(true) };
      setBuild(undefined);
      void execute({ request, origin: step, target: BoardBuilderUiStep.Build });
    }
  }, [execute, getState, question, step]);

  const hasResult = useCallback(
    (target: BoardBuilderUiStep): boolean => {
      if (target === BoardBuilderUiStep.Understand) return !!understand;
      if (target === BoardBuilderUiStep.Propose) return !!propose;
      if (target === BoardBuilderUiStep.Build) return !!build;
      return false;
    },
    [understand, propose, build],
  );

  const canGoTo = useCallback(
    (target: BoardBuilderUiStep): boolean =>
      !isRunning && STEP_ORDER.indexOf(target) < STEP_ORDER.indexOf(step) && hasResult(target),
    [hasResult, isRunning, step],
  );

  const goTo = useCallback(
    (target: BoardBuilderUiStep) => {
      if (canGoTo(target)) {
        setStep(target);
        setError(null);
        setStatus(BoardBuilderStatus.Idle);
      }
    },
    [canGoTo],
  );

  const removeWidget = useCallback((index: number) => {
    setPropose((prev) => (prev ? { ...prev, widgets: prev.widgets.filter((_, item) => item !== index) } : prev));
  }, []);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const retry = useCallback(() => retryRef.current?.(), []);

  const onCompareChange = useCallback((value: ComparePeriod) => setCompare(value), []);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    if (stored) router.push(getDashboardHref(stored.id));
  }, [router, stored]);

  return {
    step,
    question,
    understand,
    propose,
    build,
    board,
    status,
    progress,
    error,
    isRunning,
    isSaving,
    isUpdate: !!stored,
    timeFilter,
    compare,
    onCompareChange,
    start,
    send,
    next,
    canGoTo,
    hasResult,
    goTo,
    removeWidget,
    stop,
    retry,
    cancel,
  };
};

export type BoardBuilderController = ReturnType<typeof useBoardBuilder>;
