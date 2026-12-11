import { FC, SVGProps } from 'react';

import BarChartSample from '@/public/images/board-builder/bar-chart.svg';
import LineChartSample from '@/public/images/board-builder/line-chart.svg';
import ScatterChartSample from '@/public/images/board-builder/scatter-chart.svg';
import ShareSample from '@/public/images/board-builder/share.svg';
import SingleValueSample from '@/public/images/board-builder/single-value.svg';
import TableSample from '@/public/images/board-builder/table.svg';
import { BoardBuilderUiStep, BoardFormOption } from '@/src/components/Analytics/BoardBuilder/models';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';
import { BoardBuilderStep, BoardForm, BoardWidgetView } from '@/src/models/analytics/board-builder';

export const BOARD_BUILDER_REVIEW_STEPS = [
  BoardBuilderUiStep.Understand,
  BoardBuilderUiStep.Propose,
  BoardBuilderUiStep.Build,
];

export const BOARD_BUILDER_STEP_LABELS: Record<BoardBuilderUiStep, BoardBuilderI18nKey> = {
  [BoardBuilderUiStep.Start]: BoardBuilderI18nKey.Start,
  [BoardBuilderUiStep.Understand]: BoardBuilderI18nKey.StepUnderstand,
  [BoardBuilderUiStep.Propose]: BoardBuilderI18nKey.StepPropose,
  [BoardBuilderUiStep.Build]: BoardBuilderI18nKey.StepBuild,
};

export const BOARD_BUILDER_EXAMPLES = [
  BoardBuilderI18nKey.ExampleNormal,
  BoardBuilderI18nKey.ExampleTokens,
  BoardBuilderI18nKey.ExampleRatings,
];

export const BOARD_FORM_OPTIONS: BoardFormOption[] = [
  {
    form: BoardForm.Monitoring,
    label: BoardBuilderI18nKey.FormMonitoring,
    hint: BoardBuilderI18nKey.FormMonitoringHint,
  },
  { form: BoardForm.Goal, label: BoardBuilderI18nKey.FormGoal, hint: BoardBuilderI18nKey.FormGoalHint },
  { form: BoardForm.Drivers, label: BoardBuilderI18nKey.FormDrivers, hint: BoardBuilderI18nKey.FormDriversHint },
  { form: BoardForm.Story, label: BoardBuilderI18nKey.FormStory, hint: BoardBuilderI18nKey.FormStoryHint },
];

export const BOARD_VIEW_LABELS: Record<BoardWidgetView, BoardBuilderI18nKey> = {
  [BoardWidgetView.SingleValue]: BoardBuilderI18nKey.ViewSingleValue,
  [BoardWidgetView.BarChart]: BoardBuilderI18nKey.ViewBarChart,
  [BoardWidgetView.LineChart]: BoardBuilderI18nKey.ViewLineChart,
  [BoardWidgetView.Share]: BoardBuilderI18nKey.ViewShare,
  [BoardWidgetView.ScatterChart]: BoardBuilderI18nKey.ViewScatterChart,
  [BoardWidgetView.Table]: BoardBuilderI18nKey.ViewTable,
};

export const BOARD_VIEW_SAMPLES: Record<BoardWidgetView, FC<SVGProps<SVGSVGElement>>> = {
  [BoardWidgetView.SingleValue]: SingleValueSample,
  [BoardWidgetView.BarChart]: BarChartSample,
  [BoardWidgetView.LineChart]: LineChartSample,
  [BoardWidgetView.Share]: ShareSample,
  [BoardWidgetView.ScatterChart]: ScatterChartSample,
  [BoardWidgetView.Table]: TableSample,
};

export const BOARD_PROGRESS_LABELS: Record<BoardBuilderStep, BoardBuilderI18nKey> = {
  [BoardBuilderStep.CallingBuilder]: BoardBuilderI18nKey.ProgressCallingBuilder,
  [BoardBuilderStep.CheckingPlan]: BoardBuilderI18nKey.ProgressCheckingPlan,
  [BoardBuilderStep.Reviewing]: BoardBuilderI18nKey.ProgressReviewing,
  [BoardBuilderStep.CheckingData]: BoardBuilderI18nKey.ProgressCheckingData,
  [BoardBuilderStep.Retrying]: BoardBuilderI18nKey.ProgressCallingBuilder,
};
