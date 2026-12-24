import { EntitiesI18nKey } from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { QueryFilterNode } from '@/src/models/analytics/query';
import { ConfigEntityRow } from '@/src/models/dial/config-file';

export enum AnalyticsTableType {
  Source = 'source',
  Enrichment = 'enrichment',
}

// A source table's write discipline, declared once at create and immutable afterwards: it selects the
// storage engine, which is frozen when the table is materialized, so no later request changes it.
// Source-only — an enrichment always collapses on its grain key, and the service rejects the member for
// one (422).
export enum TableWriteMode {
  Append = 'append',
  UpsertByKey = 'upsert_by_key',
}

export enum TableStatus {
  Pending = 'pending',
  Active = 'active',
  Failed = 'failed',
}

export enum PartitionGranularity {
  Day = 'day',
  Month = 'month',
  Year = 'year',
}

// v1 supports a single cardinality; modeled as an enum for contract completeness even though the UI
// never surfaces a choice (the enrichment draft always sends this value).
export enum Cardinality {
  ZeroOrOne = 'zero_or_one',
}

export interface AnalyticsTableColumn {
  source_name: string;
  name: string;
  type: AnalyticsFieldType;
  // Required when `type` is Array; the array's scalar value type (no nested array/object/map).
  element_type?: AnalyticsFieldType;
  // Required when `type` is Enum, and rejected on a column of any other type; the closed value set in
  // declared order (see AnalyticsFieldType.Enum). Immutable once the column exists — a schema patch
  // `update` carrying it is rejected rather than ignored, so widening a domain means dropping the column
  // and adding it again.
  enum_values?: string[];
  nullable?: boolean;
  tag?: string;
  display_name?: string;
  description?: string;
  sensitive?: boolean;
}

export interface AnalyticsTablePartition {
  column: string;
  granularity: PartitionGranularity;
}

export interface AnalyticsTableGrain {
  grain_key: string;
  cardinality?: Cardinality;
}

// The caller's effective per-table permissions, after implication (Modify includes Get). `rows_restricted`
// says a row policy confines the caller.
// A system table reports `write` and `modify` false for everyone.
export interface TablePermissions {
  get: boolean;
  read: boolean;
  write: boolean;
  modify: boolean;
  grant?: boolean;
  rows_restricted: boolean;
  columns_restricted?: boolean;
}

export interface AnalyticsTable {
  name: string;
  description?: string;
  status?: TableStatus;
  system?: boolean;
  type: AnalyticsTableType;
  source_table?: string;
  columns?: AnalyticsTableColumn[];
  // Exposed-column count; present on list items only (single-get returns `columns` instead).
  column_count?: number;
  grain?: AnalyticsTableGrain;
  ordering_key?: string[];
  partition_by?: AnalyticsTablePartition;
  identity_column?: string;
  version_column?: string;
  tag_order?: string[];
  permissions?: TablePermissions;
}

export enum TableGrantKey {
  Get = 'get',
  Read = 'read',
  Write = 'write',
  Modify = 'modify',
}

export enum IneffectiveGrantReason {
  AlreadyGlobal = 'already_global',
  LiftsRowPolicies = 'lifts_row_policies',
  LiftsColumnPolicies = 'lifts_column_policies',
  EveryoneReadsAllRows = 'everyone_reads_all_rows',
}

export interface IneffectiveGrant {
  role: string;
  key: TableGrantKey;
  reason: IneffectiveGrantReason;
  message: string;
}

export interface RowPolicy {
  filter: QueryFilterNode;
}

export enum ColumnSelector {
  All = 'all',
  NonSensitive = 'non_sensitive',
}

export interface ColumnSelectorPolicy {
  selector: ColumnSelector;
}

export type TableColumnPolicy = ColumnSelectorPolicy | string[];

// The service requires `columns` beside `read`; without `read` it may be null.
export interface TableAccessEntry {
  privileges: TableGrantKey[];
  rows: RowPolicy | null;
  columns: TableColumnPolicy | null;
}

export interface TableAccessConfig {
  generation: number;
  roles: Record<string, TableAccessEntry>;
  ineffective_grants: IneffectiveGrant[];
}

export interface TableAccessEntryDto extends TableAccessEntry {
  generation: number;
}

export interface TableAccessEntryResult extends TableAccessEntry {
  generation: number;
  role: string;
  ineffective_grants: IneffectiveGrant[];
}

export interface AnalyticsRoleCatalog {
  roles: ConfigEntityRow[];
  warnings: EntitiesI18nKey[];
}

export interface CreateSourceTableDto {
  name: string;
  type: AnalyticsTableType.Source;
  description?: string;
  write: TableWriteMode;
}

export interface CreateEnrichmentTableDto {
  name: string;
  type: AnalyticsTableType.Enrichment;
  source_table: string;
  description?: string;
}

export type CreateTableDto = CreateSourceTableDto | CreateEnrichmentTableDto;

// Body for POST /v1/tables/{name}/schema (see AnalyticsDataApi.defineTableSchema) — allowed only while
// the table is PENDING/FAILED.
export interface DraftSourceSchemaDto {
  columns: AnalyticsTableColumn[];
  ordering_key?: string[];
  partition_by?: AnalyticsTablePartition;
  identity_column?: string;
  version_column?: string;
}

export interface DraftEnrichmentSchemaDto {
  columns: AnalyticsTableColumn[];
  grain_key?: string;
  cardinality?: Cardinality;
}

export type DraftSchemaDto = DraftSourceSchemaDto | DraftEnrichmentSchemaDto;

// The JSON-editor draft document (see draft-document.ts): the column form's schema DTO plus the
// table's catalog metadata, widened with an index signature so a member this console does not read or
// write — pasted from another environment's `GET /v1/tables/{name}` response — still type-checks. The
// document itself is never sent as-is; `splitDraftDocument` carves each request body out of it as a
// narrower subset (see design.md D3).
export type DraftTableDocument = DraftSchemaDto & {
  description?: string;
  tag_order?: string[];
  [key: string]: unknown;
};

// PUT /v1/tables/{name} — table catalog metadata merge-patch: absent/null leaves a field unchanged,
// `tag_order: []` clears it, a non-empty `tag_order` replaces it.
export interface UpdateTableDto {
  description?: string;
  tag_order?: string[];
}

export interface AnalyticsColumnRename {
  from: string;
  to: string;
}

// Per-column metadata merge-patch: an omitted field leaves that attribute unchanged, a blank string
// clears it, and a non-blank string sets it; `sensitive` (omitted → unchanged, true/false → set) is
// typed for contract completeness but never populated by the UI.
export interface AnalyticsColumnMetadataUpdate {
  name: string;
  tag?: string;
  display_name?: string;
  description?: string;
  sensitive?: boolean;
}

export interface AnalyticsSchemaPatch {
  add?: AnalyticsTableColumn[];
  drop?: string[];
  rename?: AnalyticsColumnRename[];
  update?: AnalyticsColumnMetadataUpdate[];
}

export interface WriteRowsDto {
  rows: Array<Record<string, unknown>>;
}
