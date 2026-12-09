import { BoardWidgetView } from '@/src/models/analytics/board-builder';
import { ChartType } from '@/src/models/analytics/query-builder';

export const BOARD_BUILDER_CONTRACT_VERSION = '2';

export const BOARD_BUILDER_DEFAULT_PERIOD = '30d';

export const BOARD_BUILDER_MAX_ATTEMPTS = 3;

export const BOARD_BUILDER_TIMEOUT_MS = 10 * 60 * 1000;

export const BOARD_VIEW_CHART_TYPES: Record<BoardWidgetView, ChartType | null> = {
  [BoardWidgetView.SingleValue]: ChartType.Scorecard,
  [BoardWidgetView.BarChart]: ChartType.Bar,
  [BoardWidgetView.LineChart]: ChartType.Line,
  [BoardWidgetView.Share]: ChartType.Pie,
  [BoardWidgetView.ScatterChart]: ChartType.Scatter,
  [BoardWidgetView.Table]: null,
};

export const BOARD_JUDGEMENT_WORDS = [
  'normal',
  'abnormal',
  'anomaly',
  'anomalous',
  'spike',
  'spiked',
  'surge',
  'surged',
  'plunge',
  'plunged',
  'problem',
  'growth',
  'grew',
  'drop',
  'dropped',
  'decline',
  'declined',
  'drove',
  'caused',
  'culprit',
];

export const BOARD_MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

export const BOARD_HASH_COLUMNS = ['user_hash', 'rater_hash'];
