import { ChartColors } from '@/src/components/Common/MetricCard/models';
import { QueryBuilderI18nKey } from '@/src/constants/i18n';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';
import { QueryFunction } from '@/src/models/analytics/query-function';
import {
  QueryLogicalOperator,
  QueryMode,
  QueryOperator,
  QueryPageType,
  QuerySortDirection,
  QuerySortNulls,
  QueryValueType,
  StructuredQuery,
} from '@/src/models/analytics/query';
import { ServerActionResponse } from '@/src/models/server-action';
import { TimeRange } from '@/src/models/time-range';

// The toolbar time filter serializes into the structured query as ge/le predicates on this field —
// resolved once per build so the JSON view, Copy, and Run all carry the same visible time bound.
// `period` names the preset the range came from, and is what makes the pair relative to the current
// instant instead of two fixed ones; a custom range leaves it unset and serializes as instants.
export interface QueryTimeBound {
  field: string;
  range: TimeRange;
  period?: string;
}

// The pair of served functions a relative time bound needs, resolved from the catalog together so a
// caller cannot hold one without the other.
export interface RelativeTimeFunctions {
  subtract: QueryFunction;
  now: QueryFunction;
}

export enum FilterNodeKind {
  Group = 'group',
  Predicate = 'predicate',
}

// What a condition compares its left operand against: a typed literal (the value input), or a
// scalar-function call. Kept as its own member rather than derived from `rightFn`, because "switched
// to a function, none picked yet" is a state with its own editor.
export enum FilterOperandKind {
  Literal = 'literal',
  Function = 'function',
  Param = 'param',
}

// One condition. Its left operand is either a schema column (fn = null, named by `field`) or a
// scalar-function call, named the same way an ExpressionRow names one. Its right operand is either
// the literal `value`/`valueType`/`isNull` triple or, under `rightKind: Function`, a call named by
// `rightFn` with one `rightArgs` slot per catalog argument.
export interface FilterPredicateNode {
  id: string;
  kind: FilterNodeKind.Predicate;
  field: string;
  fn: string | null;
  args: FnArgValue[];
  op: QueryOperator;
  valueType: QueryValueType;
  value: string;
  isNull: boolean;
  rightKind: FilterOperandKind;
  rightFn: string | null;
  rightArgs: FnArgValue[];
  rightParam: string | null;
}

export interface CallerValue {
  name: string;
  label: string;
  description: string;
}

export interface FilterGroupNode {
  id: string;
  kind: FilterNodeKind.Group;
  op: QueryLogicalOperator;
  children: FilterNode[];
}

export type FilterNode = FilterGroupNode | FilterPredicateNode;

// A call standing in for an `expression` argument's value, with one `args` slot per the called
// function's own catalog arguments.
export interface TimeBinFunction {
  fn: QueryFunction;
  amountIndex: number;
  unitIndex: number;
  timestampIndex: number;
  units: string[] | null;
  minAmount: number;
}

export interface FnCallValue {
  fn: string;
  args: FnArgValue[];
}

// One ordered argument value of a function row. Exactly one member is populated per the catalog
// argument's kind: for an `expression` argument either `field` or `call`, `literal` for a literal
// argument. The type is recursive while the argument editor renders one level of nesting only — the
// depth limit belongs to the editor and the representability check, not to the shape a query may
// take, so the two can move apart without a model change.
export interface FnArgValue {
  field?: string;
  literal?: string;
  call?: FnCallValue;
}

// One entry of a column list the user assembles — a Group by key or a row-mode projection column:
// a plain column (fn = null, named by `field`) or a scalar-function expression (fn is a catalog
// function name, `args` holds one value slot per that function's catalog argument in order, and
// `field` is unused). `aliasEdited` marks the alias as owned by the user: a function row's alias is
// derived from its function and arguments and rederived as they change, until the user types one of
// their own.
export interface ExpressionRow {
  id: string;
  fn: string | null;
  field: string;
  alias: string;
  aliasEdited: boolean;
  args: FnArgValue[];
}

export type GroupByRow = ExpressionRow;

export type SelectRow = ExpressionRow;

// One aggregate metric: a catalog function (aggregate / ordered_set_aggregate group) with one arg
// value slot per catalog argument, an optional distinct flag, and an alias.
export interface AggregateRow {
  id: string;
  fn: string;
  distinct: boolean;
  alias: string;
  aliasEdited: boolean;
  args: FnArgValue[];
}

// A group-by function entry or an aggregate, flattened to what naming a computed output column needs.
export interface ComputedRow {
  id: string;
  fn: QueryFunction;
  args: FnArgValue[];
  distinct: boolean;
  alias: string;
  aliasEdited: boolean;
}

export interface SortRow {
  id: string;
  field: string;
  dir: QuerySortDirection;
  nulls: QuerySortNulls;
}

export interface PageState {
  enabled: boolean;
  type: QueryPageType;
  offset: number;
  limit: number;
  includeTotal: boolean;
  cursor: string;
  cursorLimit: number;
}

export interface QueryBuilderState {
  entityName: string;
  fields: AnalyticsEntityField[];
  // The served function catalog (GET /v1/queries/functions); empty when the fetch failed. Sole
  // source of the builder's function set — preserved across entity/mode/state resets.
  functions: QueryFunction[];
  mode: QueryMode;
  distinct: boolean;
  filter: FilterGroupNode;
  select: SelectRow[];
  groupBy: GroupByRow[];
  aggregates: AggregateRow[];
  having: FilterGroupNode;
  sort: SortRow[];
  page: PageState;
}

export interface FieldOption {
  name: string;
  type?: string;
  tag?: string;
  display_name?: string;
  description?: string;
  sensitive?: boolean;
  isProjectionOnly?: boolean;
}

export interface FieldOptionGroup {
  tag: string;
  options: FieldOption[];
}

// A function entry offered by the categorized dropdown alongside columns; `name` is the catalog
// function name (the value picked), `label` how it reads in the list, and `hint` its catalog
// description shown next to the label.
export interface FunctionOption {
  name: string;
  label: string;
  hint: string;
}

// How the categorized field dropdown behaves. Picker renders a select-like trigger showing the
// current value; Add renders a "+ Add"-style ghost trigger; MultiAdd renders the same ghost trigger
// but toggles membership of a list, keeping the overlay open across picks.
export enum FieldDropdownMode {
  Picker = 'picker',
  Add = 'add',
  MultiAdd = 'multi-add',
}

// A CompactSelect option whose user-facing text is resolved at render time, so a fixed option set
// can live in constants: `labelKey` is the full name shown in both the option list and the trigger,
// `descriptionKey` the option's hover tooltip.
export interface CompactSelectOptionDescriptor {
  value: string;
  labelKey: QueryBuilderI18nKey;
  descriptionKey: QueryBuilderI18nKey;
}

export enum QuerySourceProblem {
  Unavailable = 'unavailable',
  SchemaFailed = 'schema-failed',
}

export enum QueryCopyMode {
  SaveDraft = 'save-draft',
  Duplicate = 'duplicate',
  SaveCopy = 'save-copy',
}

export enum QueryBuilderView {
  Form = 'form',
  Sql = 'sql',
}

// A query run request. Structured (Form/JSON views) posts a StructuredQuery to /execute; SQL posts
// the editor text to /execute-sql. Discriminated so the result sidebar can branch the transport
// while sharing all result rendering.
export enum QueryRequestKind {
  Structured = 'structured',
  Sql = 'sql',
}

// What to tell the user about an exported file that may not hold every matching row: the key and the
// numbers its text interpolates.
export interface PartialExportNotice {
  key: QueryBuilderI18nKey;
  params: Record<string, number>;
}

export enum CsvExportRowScope {
  All = 'all',
  First = 'first',
}

export type CsvExportChoice = { scope: CsvExportRowScope.All } | { scope: CsvExportRowScope.First; rowCount: number };

export interface CsvExportFailureMessage {
  type: string;
  exportId: string;
  envelope: ServerActionResponse;
}

export type QueryRunRequest =
  | { kind: QueryRequestKind.Structured; query: StructuredQuery }
  | { kind: QueryRequestKind.Sql; sql: string };

export enum SqlTokenKind {
  Word = 'word',
  Quoted = 'quoted',
  Group = 'group',
  Symbol = 'symbol',
}

export interface SqlToken {
  kind: SqlTokenKind;
  text: string;
  start: number;
}

export enum SqlLimitRefusal {
  Unreadable = 'unreadable',
  UnionOrWith = 'union-or-with',
  NotTrailing = 'not-trailing',
}

export enum SqlRowLimitRemovalKind {
  Unchanged = 'unchanged',
  Removed = 'removed',
  Refused = 'refused',
}

export type SqlRowLimitRemoval =
  | { kind: SqlRowLimitRemovalKind.Unchanged }
  | { kind: SqlRowLimitRemovalKind.Removed; sql: string }
  | { kind: SqlRowLimitRemovalKind.Refused; reason: SqlLimitRefusal };

// The builder's own color language, mirroring how the same query reads in the Monaco JSON view:
// fields/keys are teal, values blue, grouping brackets purple, keywords yellow, numbers orange.
export enum QueryBuilderColor {
  Dimension = 'dimension',
  Measure = 'measure',
  Grouping = 'grouping',
  Constraint = 'constraint',
  Keyword = 'keyword',
  Numeric = 'numeric',
}

export interface QueryBuilderColorClasses {
  marker: string;
  text: string;
  chipBg: string;
  chipText: string;
  borderAccent: string;
}

export enum QueryResultView {
  Table = 'table',
  Chart = 'chart',
}

export enum ChartType {
  Bar = 'bar',
  Line = 'line',
  Pie = 'pie',
  Scatter = 'scatter',
  Scorecard = 'scorecard',
}

export enum ChartLegendPosition {
  Above = 'above',
  Right = 'right',
  Below = 'below',
  Left = 'left',
}

export interface ChartLegendConfig {
  isVisible: boolean;
  position: ChartLegendPosition;
}

export interface ChartConfig {
  type: ChartType;
  xField: string | null;
  yFields: string[] | null;
  legend?: ChartLegendConfig;
}

export interface ResolvedChartAxes {
  xField: string | null;
  yFields: string[];
}

// Where a chart slot draws its column options from. Numeric means "any result column whose every
// value is numeric or date-like" — detected from the rows, since aggregates can be non-numeric
// (min/max over text) and group-bys can be numeric (length(), numeric codes).
export enum ChartColumnSource {
  Dimensions = 'dimensions',
  Aggregates = 'aggregates',
  Numeric = 'numeric',
}

// Per-chart-type contract for the two column selectors: where each slot's options come from and how
// the selector is labeled (X axis / Y axis vs Category / Value). ChartConfig stays shape-stable
// across types; only this descriptor varies.
export interface ChartSlotDescriptor {
  xSource: ChartColumnSource;
  ySource: ChartColumnSource;
  isMultiY: boolean;
  xLabelKey: QueryBuilderI18nKey;
  yLabelKey: QueryBuilderI18nKey;
}

// Result-derived context buildChartOptions needs beyond the two slot fields: pie localizes its
// "Other" bucket, scatter labels points by the row's dimension values, a split chart takes its series
// from `splitField`, and axis titles/tooltips show columns by their display label (see
// ExecutedQueryMeta.columnLabels).
export interface ChartBuildContext {
  colors: ChartColors;
  dimensionColumns: string[];
  otherLabel: string;
  columnLabels: Record<string, string>;
  splitField?: string | null;
}

// How a result cell renders its value. Resolved from the executed query, not from the live builder
// state, so what the grid shows follows the run that produced the shown result.
export enum ResultValueClass {
  Compact = 'compact',
  Significant = 'significant',
  DateTime = 'date-time',
  Duration = 'duration',
}

// Snapshot of the query a result came from. Chart availability and the X/Y option lists must follow
// what was actually executed — the live builder state can diverge from the shown result between runs.
// columnLabels maps result columns to their schema display names (group-by columns of the executed
// entity); columns without an entry (aggregate aliases, scalar-fn aliases) display as themselves.
export interface ExecutedQueryMeta {
  kind: QueryRequestKind;
  mode: QueryMode;
  dimensionColumns: string[];
  aggregateColumns: string[];
  columnLabels: Record<string, string>;
  columnValueClasses: Record<string, ResultValueClass>;
  source?: string;
}

export interface ResultColumnClassification {
  dimensionColumns: string[];
  aggregateColumns: string[];
}
