'use client';

import { FC, ReactNode, useMemo } from 'react';

import { GhostButton, OutlinedButton, PrimaryButton, Steps, StepStatus } from '@epam/ai-dial-ui-kit';
import { IconPlayerStop } from '@tabler/icons-react';

import BoardBuilderError from '@/src/components/Analytics/BoardBuilder/BoardBuilderError';
import BoardBuilderInput from '@/src/components/Analytics/BoardBuilder/BoardBuilderInput';
import BoardBuilderProgress from '@/src/components/Analytics/BoardBuilder/BoardBuilderProgress';
import { BoardBuilderStatus, BoardBuilderUiStep } from '@/src/components/Analytics/BoardBuilder/models';
import ProposeReview from '@/src/components/Analytics/BoardBuilder/Propose/ProposeReview';
import BoardBuilderStart from '@/src/components/Analytics/BoardBuilder/Start/BoardBuilderStart';
import UnderstandReview from '@/src/components/Analytics/BoardBuilder/Understand/UnderstandReview';
import { useBoardBuilder } from '@/src/components/Analytics/BoardBuilder/use-board-builder';
import CompareSelect from '@/src/components/Analytics/Usage/Controls/CompareSelect';
import { getStepStatusLabels } from '@/src/components/Common/Steps/utils';
import TimeFilter from '@/src/components/Common/TimeFilter/TimeFilter';
import {
  BOARD_BUILDER_REVIEW_STEPS,
  BOARD_BUILDER_STEP_LABELS,
  BOARD_PROGRESS_LABELS,
} from '@/src/constants/analytics/board-builder-ui';
import { BoardBuilderI18nKey, ButtonsI18nKey, MenuI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { Dashboard } from '@/src/models/analytics/dashboard';

interface Props {
  stored?: Dashboard;
}

const PLACEHOLDERS: Record<BoardBuilderUiStep, BoardBuilderI18nKey> = {
  [BoardBuilderUiStep.Start]: BoardBuilderI18nKey.QuestionPlaceholder,
  [BoardBuilderUiStep.Understand]: BoardBuilderI18nKey.PlaceholderUnderstand,
  [BoardBuilderUiStep.Propose]: BoardBuilderI18nKey.PlaceholderPropose,
  [BoardBuilderUiStep.Build]: BoardBuilderI18nKey.PlaceholderBuild,
};

const BoardBuilderView: FC<Props> = ({ stored }) => {
  const t = useI18n();
  const builder = useBoardBuilder(stored);
  const { step, understand, propose, board, isRunning, isSaving, timeFilter } = builder;
  const hasBoard = !!understand || !!board;
  const boardName = understand?.board.name ?? board?.name ?? t(BoardBuilderI18nKey.NewBoard);

  const steps = useMemo(
    () =>
      BOARD_BUILDER_REVIEW_STEPS.map((id) => ({
        id,
        name: t(BOARD_BUILDER_STEP_LABELS[id]),
        status: builder.canGoTo(id) ? StepStatus.VALID : undefined,
        disabled: !builder.canGoTo(id) && id !== step,
      })),
    [builder, step, t],
  );

  const latest = builder.progress.at(-1);
  let progressLabel = t(BoardBuilderI18nKey.ProgressCallingBuilder);
  if (isSaving || step === BoardBuilderUiStep.Build) {
    progressLabel = t(builder.isUpdate ? BoardBuilderI18nKey.SavingBoard : BoardBuilderI18nKey.CreatingBoard);
  } else if (latest) {
    progressLabel = t(BOARD_PROGRESS_LABELS[latest.step], { attempt: latest.attempt });
  }

  let content: ReactNode = null;
  if (isRunning) {
    content = <BoardBuilderProgress label={progressLabel} />;
  } else if (step === BoardBuilderUiStep.Start) {
    content = <BoardBuilderStart isDisabled={isRunning} onStart={builder.start} />;
  } else if (step === BoardBuilderUiStep.Understand && understand) {
    content = <UnderstandReview result={understand} />;
  } else if (step === BoardBuilderUiStep.Propose && propose) {
    content = <ProposeReview result={propose} isDisabled={isRunning} onRemoveWidget={builder.removeWidget} />;
  }

  const isUpdatePlan = builder.isUpdate && step === BoardBuilderUiStep.Propose;
  const placeholder = isUpdatePlan ? BoardBuilderI18nKey.PlaceholderUpdate : PLACEHOLDERS[step];
  const isPrimaryShown = !isRunning;
  const isPrimaryDisabled =
    (step === BoardBuilderUiStep.Understand && !understand) ||
    (step === BoardBuilderUiStep.Propose && !propose?.widgets.length);

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-5 overflow-hidden pb-3">
      <h1 className="dial-h1-text">{t(MenuI18nKey.Dashboard)}</h1>

      <div className="flex flex-row flex-wrap items-center gap-x-3 gap-y-2">
        <span className="dial-body-semi-text text-primary">{boardName}</span>
        {hasBoard && !isRunning && (
          <>
            <TimeFilter
              timePeriod={timeFilter.timePeriod}
              onTimePeriodChange={timeFilter.onTimePeriodChange}
              timeRange={timeFilter.timeRange}
              onTimeRangeChange={timeFilter.onTimeRangeChange}
            />
            <CompareSelect value={builder.compare} onChange={builder.onCompareChange} />
          </>
        )}
        {builder.isUpdate && step !== BoardBuilderUiStep.Build && (
          <>
            <div className="grow" />
            <GhostButton label={t(ButtonsI18nKey.Cancel)} onClick={builder.cancel} />
          </>
        )}
      </div>

      {step !== BoardBuilderUiStep.Start && (
        <Steps
          className="self-center"
          steps={steps}
          currentStep={step}
          onChangeStep={(id) => builder.goTo(id as BoardBuilderUiStep)}
          ariaLabel={t(BoardBuilderI18nKey.Steps)}
          statusLabels={getStepStatusLabels(t)}
        />
      )}

      {builder.status === BoardBuilderStatus.Failed && builder.error && (
        <BoardBuilderError error={builder.error} onRetry={builder.retry} />
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-auto">{content}</div>

      {step !== BoardBuilderUiStep.Start && step !== BoardBuilderUiStep.Build && (
        <div className="mx-auto flex w-full max-w-[880px] items-end gap-3">
          <BoardBuilderInput
            id="board-builder-message"
            placeholder={t(placeholder)}
            isDisabled={isRunning}
            onSend={builder.send}
          />
          {isRunning && (
            <OutlinedButton
              iconBefore={<IconPlayerStop {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
              label={t(ButtonsI18nKey.Stop)}
              onClick={builder.stop}
            />
          )}
          {isPrimaryShown && (
            <PrimaryButton label={t(ButtonsI18nKey.Next)} disabled={isPrimaryDisabled} onClick={builder.next} />
          )}
        </div>
      )}
    </div>
  );
};

export default BoardBuilderView;
