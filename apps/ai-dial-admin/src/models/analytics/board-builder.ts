import { ComparePeriod } from '@/src/components/Analytics/Usage/models';
import { DashboardWidget, DashboardWidgetSettings, WidgetInlineQuery } from '@/src/models/analytics/dashboard';
import { ChatCompletionResponse } from '@/src/models/analytics/query-assistant';
import { SavedQueryRelativeTime } from '@/src/models/analytics/saved-query';

export enum BoardBuilderPhase {
  Understand = 'understand',
  Propose = 'propose',
  Build = 'build',
}

export enum BoardForm {
  Monitoring = 'monitoring',
  Goal = 'goal',
  Drivers = 'drivers',
  Story = 'story',
}

export enum BoardWidgetView {
  SingleValue = 'single_value',
  BarChart = 'bar_chart',
  LineChart = 'line_chart',
  Share = 'share',
  ScatterChart = 'scatter_chart',
  Table = 'table',
}

export enum BoardCheckRule {
  Contract = 'contract',
  View = 'view',
  Period = 'period',
  Neutral = 'neutral',
  Recurs = 'recurs',
  Words = 'words',
  Layout = 'layout',
  Coherence = 'coherence',
  Glance = 'glance',
  Data = 'data',
}

export enum CriticVerdict {
  Pass = 'pass',
  Fail = 'fail',
}

export enum BoardBuilderEventType {
  Progress = 'progress',
  Result = 'result',
  Error = 'error',
}

export enum BoardBuilderStep {
  CallingBuilder = 'calling_builder',
  CheckingPlan = 'checking_plan',
  Reviewing = 'reviewing',
  CheckingData = 'checking_data',
  Retrying = 'retrying',
}

export enum BoardBuilderErrorCode {
  NotConfigured = 'not_configured',
  InvalidRequest = 'invalid_request',
  BuilderFailed = 'builder_failed',
  PhaseFailed = 'phase_failed',
  Cancelled = 'cancelled',
}

export interface BoardKeyFact {
  label: string;
  value: string;
}

export interface BoardSummary {
  name: string;
  description: string;
  form: BoardForm;
}

export interface UnderstandResult {
  contract_version: string;
  phase: BoardBuilderPhase.Understand;
  understood_as: string;
  board: BoardSummary;
  key_facts: BoardKeyFact[];
  time: SavedQueryRelativeTime;
  compare: ComparePeriod;
  changed: string[];
}

export interface PlannedWidget {
  id: string;
  sub_question: string;
  view: BoardWidgetView;
  data: string;
  filter: string;
  sort: string;
  compare: string;
  lets_you_see: string;
  title: string;
  description?: string;
  inline_query?: WidgetInlineQuery;
  saved_query_id?: string;
  row_limit: number;
  value_column?: string;
  change_direction?: DashboardWidget['change_direction'];
  settings?: DashboardWidgetSettings;
}

export interface DroppedWidget {
  sub_question: string;
  reason: string;
}

export interface ReviewNote {
  widget_id: string | null;
  detail: string;
}

export interface ProposeResult {
  contract_version: string;
  phase: BoardBuilderPhase.Propose;
  summary: string;
  not_split_by: string[];
  widgets: PlannedWidget[];
  dropped: DroppedWidget[];
  review_notes?: ReviewNote[];
  changed: string[];
}

export interface BuildResult {
  contract_version: string;
  phase: BoardBuilderPhase.Build;
  time: SavedQueryRelativeTime;
  compare: ComparePeriod;
  widgets: DashboardWidget[];
  dropped: DroppedWidget[];
  changed: string[];
}

export type BoardPhaseResult = UnderstandResult | ProposeResult | BuildResult;

export interface BoardBuilderCurrentBoard {
  name: string;
  description?: string;
  time?: SavedQueryRelativeTime;
  compare?: ComparePeriod;
  widgets: DashboardWidget[];
}

export interface BoardBuilderState {
  understand?: UnderstandResult;
  propose?: ProposeResult;
  board?: BoardBuilderCurrentBoard;
}

export interface BoardBuilderRequest {
  phase: BoardBuilderPhase;
  message: string;
  state: BoardBuilderState;
}

export interface BoardCheckFailure {
  target: string;
  rule: BoardCheckRule;
  detail: string;
}

export interface CriticReview {
  verdict: CriticVerdict;
  issues: BoardCheckFailure[];
}

export interface BoardBuilderUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface BoardBuilderCompletion extends ChatCompletionResponse {
  usage?: BoardBuilderUsage;
}

export interface BoardBuilderProgress {
  step: BoardBuilderStep;
  attempt: number;
}

export interface BoardBuilderOutcome {
  result: BoardPhaseResult;
  reviewed: boolean;
  attempts: number;
  usage: BoardBuilderUsage;
}

export interface BoardBuilderError {
  code: BoardBuilderErrorCode;
  reasons: BoardCheckFailure[];
}

export type BoardBuilderEvent =
  | { type: BoardBuilderEventType.Progress; data: BoardBuilderProgress }
  | { type: BoardBuilderEventType.Result; data: BoardBuilderOutcome }
  | { type: BoardBuilderEventType.Error; data: BoardBuilderError };
