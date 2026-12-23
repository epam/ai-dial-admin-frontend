import { Token } from '@/src/models/auth';
import { CatalogExportPreview, CatalogExportRequest } from '@/src/models/analytics/catalog-export';
import { CatalogImportPreview, CatalogImportResult } from '@/src/models/analytics/catalog-import';
import { AnalyticsEntity, AnalyticsEntitySchema } from '@/src/models/analytics/entity';
import { QueryFunction } from '@/src/models/analytics/query-function';
import {
  SqlValidationResponse,
  StructuredQuery,
  StructuredQueryResult,
  TranslateResponse,
  TranslateSqlResponse,
} from '@/src/models/analytics/query';
import {
  SavedQuery,
  SavedQueryListResponse,
  SavedQueryRequest,
  SavedQueryScope,
} from '@/src/models/analytics/saved-query';
import {
  CreatePipelineDto,
  Pipeline,
  PipelineEnabledDto,
  PipelineEnabledFilter,
  PipelineKind,
  PipelineView,
  PipelinesListFilters,
} from '@/src/models/analytics/pipeline';
import { PipelinePreview } from '@/src/models/analytics/pipeline-preview';
import {
  AnalyticsSchemaPatch,
  AnalyticsTable,
  CreateTableDto,
  DraftSchemaDto,
  TableAccessConfig,
  TableAccessEntryDto,
  TableAccessEntryResult,
  UpdateTableDto,
  WriteRowsDto,
} from '@/src/models/analytics/table';
import {
  TableBackfillRun,
  TableBackfillRunsResponse,
  TableBackfillStart,
  TableBackfillState,
} from '@/src/models/analytics/table-backfill';
import {
  IngestFailureFilters,
  IngestFailureList,
  IngestFailureRetryRequest,
  IngestFailureRetryResult,
} from '@/src/models/analytics/ingest-failure';
import { DownloadedFile } from '@/src/models/download';
import { ServerActionResponse } from '@/src/models/server-action';
import { AnalyticsServiceApi, toUncheckedBody, toWire } from '@/src/server/analytics/analytics-service-api';
import { CatalogImportQuery, IngestFailuresQuery, PipelinesListQuery } from '@/src/server/analytics/models';
import { CatalogResolutionPolicy } from '@/src/types/analytics/import';

// The service has shipped two envelopes for its list endpoints — a bare array and a `{key: [...]}`
// wrapper — and which one answers depends on the deployed build. Accepting both keeps the client
// working against either rather than reading the unexpected shape as a failure.
const unwrapList = <T>(res: unknown, key: string): T[] | null => {
  if (Array.isArray(res)) return res as T[];
  const wrapped = (res as Record<string, unknown> | null)?.[key];
  return Array.isArray(wrapped) ? (wrapped as T[]) : null;
};

/** What the service answers when a declaration is too incomplete to compile. */
const UNPROCESSABLE = 422;

const NOT_FOUND = 404;

const pipelinesQuery = (filters?: PipelinesListFilters): PipelinesListQuery => {
  const query: PipelinesListQuery = {};

  if (filters?.kind) query.kind = toWire(filters.kind);
  if (filters?.enabled === PipelineEnabledFilter.Enabled) query.enabled = true;
  if (filters?.enabled === PipelineEnabledFilter.Disabled) query.enabled = false;
  if (filters?.updatedSince) query.updated_since = filters.updatedSince;

  // No `view`: the service serves `compiled` in a listing only alongside `kind=enrich` and refuses the
  // cross-kind combination with 400. The default `source` carries the authored transform, so the type
  // cell is unaffected; `inputs` it carries as declared rather than as resolved, which leaves the cell
  // empty for the one pipeline that declared no input and inherits its target's — read on that
  // pipeline's own page, which does ask for `compiled`.
  return query;
};

// A 2xx whose body is not a shape the read accepts: `handleResponse` found no error to describe, so the
// envelope carries the failure and no words.
export const unreadableBody = <T extends object>({
  status,
  requestId,
}: ServerActionResponse): ServerActionResponse<T> => ({
  success: false,
  status,
  requestId,
});

const ingestFailuresQuery = ({
  state,
  kind,
  reason,
  backfill_run_id,
  limit,
}: IngestFailureFilters): IngestFailuresQuery => ({
  ...(state && { state }),
  ...(kind && { kind }),
  ...(reason && { reason }),
  ...(backfill_run_id && { backfill_run_id }),
  ...(limit != null && { limit: String(limit) }),
});

const catalogImportQuery = (
  policy: CatalogResolutionPolicy,
  isReusedNamesAcknowledged: boolean,
  isAccessIncluded: boolean,
): CatalogImportQuery => ({
  resolution_policy: toWire(policy),
  acknowledge_reused_names: isReusedNamesAcknowledged,
  ...(isAccessIncluded && { include_access: true }),
});

export class AnalyticsDataApi extends AnalyticsServiceApi {
  checkAccess(token: Token): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) => this.sdk.listEntities(init));
  }

  getEntities(token: Token): Promise<ServerActionResponse<AnalyticsEntity[]>> {
    return this.sdkAction(token, (init) => this.sdk.listEntities(init));
  }

  getEntitySchema(name: string, token: Token): Promise<ServerActionResponse<AnalyticsEntitySchema>> {
    return this.sdkAction(token, (init) => this.sdk.getEntitySchema(encodeURIComponent(name), init));
  }

  getFunctions(token: Token): Promise<ServerActionResponse<QueryFunction[]>> {
    return this.sdkAction(token, (init) => this.sdk.listQueryFunctions(init));
  }

  /**
   * `signal` is the client's, handed over by the route handler that serves an interactive read: a view the
   * operator has left stops its query here rather than only stopping itself from listening.
   */
  executeAction(
    query: StructuredQuery,
    token: Token,
    signal?: AbortSignal,
  ): Promise<ServerActionResponse<StructuredQueryResult>> {
    return this.sdkAction(token, (init) => this.sdk.executeQuery({ ...init, body: toUncheckedBody(query) }), signal);
  }

  // Ad-hoc SQL: the backend translates a single read-only SELECT to the structured DSL and runs it
  // through the same pipeline as `executeAction`, returning the same result envelope (no totalCount).
  executeSqlAction(
    sql: string,
    token: Token,
    signal?: AbortSignal,
  ): Promise<ServerActionResponse<StructuredQueryResult>> {
    return this.sdkAction(token, (init) => this.sdk.executeSql({ ...init, body: { sql } }), signal);
  }

  // CSV twins of `executeAction` / `executeSqlAction`: the same body through the same pipeline and limits,
  // answered as a `text/csv` attachment; a failure is the usual `ErrorView`.
  executeCsvAction(
    query: StructuredQuery,
    token: Token,
    signal?: AbortSignal,
  ): Promise<ServerActionResponse<DownloadedFile>> {
    return this.sdkDownload(
      token,
      (init) => this.sdk.executeQueryCsv({ ...init, body: toUncheckedBody(query) }),
      signal,
    );
  }

  executeSqlCsvAction(sql: string, token: Token, signal?: AbortSignal): Promise<ServerActionResponse<DownloadedFile>> {
    return this.sdkDownload(token, (init) => this.sdk.executeSqlCsv({ ...init, body: { sql } }), signal);
  }

  executeCsvStreamAction(
    query: StructuredQuery,
    token: Token,
    signal?: AbortSignal,
  ): Promise<ServerActionResponse<Response>> {
    return this.sdkStream(token, (init) => this.sdk.executeQueryCsv({ ...init, body: toUncheckedBody(query) }), signal);
  }

  executeSqlCsvStreamAction(sql: string, token: Token, signal?: AbortSignal): Promise<ServerActionResponse<Response>> {
    return this.sdkStream(token, (init) => this.sdk.executeSqlCsv({ ...init, body: { sql } }), signal);
  }

  validateSqlAction(sql: string, token: Token): Promise<ServerActionResponse<SqlValidationResponse>> {
    return this.sdkAction(token, (init) => this.sdk.validateSql({ ...init, body: { sql } }));
  }

  // Validation-only translation (never contacts ClickHouse): renders a structured query as the
  // external-dialect SQL subset `executeSqlAction` accepts. Rejected with 400 when the DSL is not
  // expressible in that subset.
  translateAction(query: StructuredQuery, token: Token): Promise<ServerActionResponse<TranslateResponse>> {
    return this.sdkAction(token, (init) => this.sdk.translateQuery({ ...init, body: toUncheckedBody(query) }));
  }

  // Validation-only reverse translation: parses a SQL SELECT into the structured DSL the `execute`
  // endpoint accepts verbatim. Rejected with 400 for unparseable/unsupported SQL.
  translateSqlAction(sql: string, token: Token): Promise<ServerActionResponse<TranslateSqlResponse>> {
    return this.sdkAction(token, (init) => this.sdk.translateSql({ ...init, body: { sql } }));
  }

  // Saved queries. Reads use `get` — a failure is indistinguishable from an empty result to the
  // caller, which is all the list and the detail page need. Writes use the `*Action` variants
  // because their failures are load-bearing: the caller branches on the machine code the envelope
  // carries (see `utils/saved-query-error.ts`).
  async listSavedQueries(scope: SavedQueryScope, token: Token): Promise<ServerActionResponse<SavedQuery[]>> {
    const res: ServerActionResponse = await this.sdkAction(token, (init) =>
      this.sdk.listSavedQueries({ ...init, params: { query: { scope } } }),
    );

    if (!res.success) {
      return res;
    }

    const saved = (res.response as SavedQueryListResponse | undefined)?.saved_queries;
    return saved ? { ...res, response: saved } : unreadableBody(res);
  }

  async getSavedQuery(id: string, token: Token): Promise<ServerActionResponse<SavedQuery>> {
    const res = await this.sdkAction<SavedQuery>(token, (init) => this.sdk.getSavedQuery(encodeURIComponent(id), init));
    return res.success && !res.response ? unreadableBody(res) : res;
  }

  createSavedQuery(dto: SavedQueryRequest, token: Token): Promise<ServerActionResponse<SavedQuery>> {
    return this.sdkAction(token, (init) => this.sdk.createSavedQuery({ ...init, body: toUncheckedBody(dto) }));
  }

  // Full replace. Deliberately no If-Match: the service returns `generation` but accepts no
  // precondition header, so concurrent writes are last-write-wins by contract.
  updateSavedQuery(id: string, dto: SavedQueryRequest, token: Token): Promise<ServerActionResponse<SavedQuery>> {
    return this.sdkAction(token, (init) =>
      this.sdk.replaceSavedQuery(encodeURIComponent(id), { ...init, body: toUncheckedBody(dto) }),
    );
  }

  deleteSavedQuery(id: string, token: Token): Promise<ServerActionResponse> {
    return this.sdkDelete(token, (init) => this.sdk.deleteSavedQuery(encodeURIComponent(id), init));
  }

  async getTables(token: Token): Promise<ServerActionResponse<AnalyticsTable[]>> {
    const res: ServerActionResponse = await this.sdkAction(token, (init) => this.sdk.listTables(init));

    if (!res.success) {
      return res;
    }

    const tables = (res.response as { tables?: AnalyticsTable[] } | undefined)?.tables;
    return tables ? { ...res, response: tables } : unreadableBody(res);
  }

  async getTable(name: string, token: Token): Promise<ServerActionResponse<AnalyticsTable>> {
    const res = await this.sdkAction<AnalyticsTable>(token, (init) =>
      this.sdk.getTable(encodeURIComponent(name), init),
    );
    return res.success && !res.response ? unreadableBody(res) : res;
  }

  createTable(dto: CreateTableDto, token: Token): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) => this.sdk.createTable({ ...init, body: toWire(dto) }));
  }

  updateTable(name: string, dto: UpdateTableDto, token: Token): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) =>
      this.sdk.updateTable(encodeURIComponent(name), { ...init, body: toWire(dto) }),
    );
  }

  deleteTable(name: string, token: Token): Promise<ServerActionResponse> {
    return this.sdkDelete(token, (init) => this.sdk.deleteTable(encodeURIComponent(name), init));
  }

  // Defines the complete physical schema of a not-yet-materialized table AND materializes it (issues
  // CREATE TABLE, flips to ACTIVE) in one atomic call.
  defineTableSchema(name: string, dto: DraftSchemaDto, token: Token): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) =>
      this.sdk.defineTableSchema(encodeURIComponent(name), { ...init, body: toWire(dto) }),
    );
  }

  // Stores the schema as a draft, replacing the stored one as a whole: no CREATE TABLE, status unchanged,
  // and the body may be incomplete as long as what it declares is valid.
  saveTableSchemaDraft(name: string, dto: DraftSchemaDto, token: Token): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) =>
      this.sdk.replaceTableSchemaDraft(encodeURIComponent(name), { ...init, body: toWire(dto) }),
    );
  }

  updateTableSchema(name: string, patch: AnalyticsSchemaPatch, token: Token): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) =>
      this.sdk.patchTableSchema(encodeURIComponent(name), { ...init, body: toWire(patch) }),
    );
  }

  addRows(name: string, dto: WriteRowsDto, token: Token): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) =>
      this.sdk.writeTableRows(encodeURIComponent(name), { ...init, body: toWire(dto) }),
    );
  }

  getTableAccess(name: string, token: Token): Promise<ServerActionResponse<TableAccessConfig>> {
    return this.sdkAction(token, (init) => this.sdk.getTableAccess(encodeURIComponent(name), init));
  }

  putTableAccessEntry(
    name: string,
    role: string,
    entry: TableAccessEntryDto,
    token: Token,
  ): Promise<ServerActionResponse<TableAccessEntryResult>> {
    return this.sdkAction(token, (init) =>
      this.sdk.replaceTableAccess(encodeURIComponent(name), {
        ...init,
        params: { query: { role } },
        body: toUncheckedBody(entry),
      }),
    );
  }

  async deleteTableAccessEntry(
    name: string,
    role: string,
    generation: number,
    token: Token,
  ): Promise<ServerActionResponse> {
    const res = await this.sdkDelete(token, (init) =>
      this.sdk.deleteTableAccess(encodeURIComponent(name), {
        ...init,
        params: { query: { role, generation: String(generation) } },
      }),
    );

    return res.status === NOT_FOUND ? { success: true } : res;
  }

  async getPipelines(
    filters: PipelinesListFilters | undefined,
    token: Token,
  ): Promise<ServerActionResponse<Pipeline[]>> {
    const res: ServerActionResponse = await this.sdkAction(token, (init) =>
      this.sdk.listPipelines({ ...init, params: { query: pipelinesQuery(filters) } }),
    );

    if (!res.success) {
      return res;
    }

    const pipelines = unwrapList<Pipeline>(res.response, 'pipelines');
    return pipelines ? { ...res, response: pipelines } : unreadableBody(res);
  }

  /**
   * Two reads for an enrich pipeline, one for every other kind. `view=compiled` resolves for `Enrich`
   * alone and the kind is not known until the declaration has been read, so the projection is chosen
   * from the first answer rather than guessed. A failed second read is reported rather than downgraded to
   * the first: the detail view renders `grain_key` and `version_column` as "not set" when they are
   * absent, which for an enrich pipeline would be a false statement rather than a missing one.
   *
   * The exception is a declaration the service cannot compile at all, which it answers 422 for. That is
   * an ordinary state now that a pipeline is registered before it is declared, and the authored
   * projection is the whole of what such a pipeline has — reporting the refusal instead would leave the
   * page the author has to finish the declaration on unreachable.
   */
  async getPipeline(name: string, token: Token): Promise<ServerActionResponse<Pipeline>> {
    const source = await this.readPipeline(name, PipelineView.Source, token);

    if (!source.success) return source;
    if (!source.response) return unreadableBody(source);
    if (source.response.kind !== PipelineKind.Enrich) return source;

    const compiled = await this.readPipeline(name, PipelineView.Compiled, token);
    if (compiled.status === UNPROCESSABLE) return source;
    if (!compiled.success) return compiled;

    return compiled.response ? compiled : unreadableBody(compiled);
  }

  // `Compiled` is what carries everything the service resolved — the composed response schema, the grain
  // key, the version column, the output mapping and the read source — and it resolves for the `Enrich`
  // kind alone: the service refuses it with 422 for any other kind rather than answering the declaration
  // under the compiled name. So the projection is named per read, by whoever knows the kind.
  private readPipeline(name: string, view: PipelineView, token: Token): Promise<ServerActionResponse<Pipeline>> {
    return this.sdkAction(token, (init) =>
      this.sdk.getPipeline(encodeURIComponent(name), { ...init, params: { query: { view: toWire(view) } } }),
    );
  }

  createPipeline(dto: CreatePipelineDto, token: Token): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) => this.sdk.createPipeline({ ...init, body: toWire(dto) }));
  }

  // A body carrying any declaration member re-declares the pipeline, which a running aggregate one
  // answers 409 for; `PipelineEnabledDto` is how the toggle stays a state change.
  updatePipeline(
    name: string,
    dto: CreatePipelineDto | PipelineEnabledDto,
    token: Token,
  ): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) =>
      this.sdk.patchPipeline(encodeURIComponent(name), { ...init, body: toWire(dto) }),
    );
  }

  deletePipeline(name: string, token: Token): Promise<ServerActionResponse> {
    return this.sdkDelete(token, (init) => this.sdk.deletePipeline(encodeURIComponent(name), init));
  }

  /**
   * The dry-run of the saved declaration. No body is sent: the body only narrows an enrich sample, and an
   * aggregate refuses any. A failure is returned untouched, its `errorHeader` carrying the service's code,
   * because the caller tells a refused declaration from a budget refusal and from no access by that code.
   */
  async previewPipeline(name: string, token: Token): Promise<ServerActionResponse<PipelinePreview>> {
    const res = await this.sdkAction<PipelinePreview>(token, (init) =>
      this.sdk.previewPipeline(encodeURIComponent(name), init),
    );

    if (!res.success) return res;

    return res.response ? res : unreadableBody(res);
  }

  previewCatalogExport(
    request: CatalogExportRequest,
    token: Token,
  ): Promise<ServerActionResponse<CatalogExportPreview>> {
    return this.sdkAction(token, (init) => this.sdk.previewCatalogExport({ ...init, body: toUncheckedBody(request) }));
  }

  exportCatalog(request: CatalogExportRequest, token: Token): Promise<ServerActionResponse<DownloadedFile>> {
    return this.sdkDownload(token, (init) => this.sdk.exportCatalog({ ...init, body: toUncheckedBody(request) }));
  }

  previewCatalogImport(
    file: FormData,
    policy: CatalogResolutionPolicy,
    isReusedNamesAcknowledged: boolean,
    isAccessIncluded: boolean,
    token: Token,
  ): Promise<ServerActionResponse<CatalogImportPreview>> {
    return this.sdkAction(token, (init) =>
      this.sdk.previewCatalogImport({
        ...init,
        params: { query: catalogImportQuery(policy, isReusedNamesAcknowledged, isAccessIncluded) },
        body: file,
      }),
    );
  }

  importCatalog(
    file: FormData,
    policy: CatalogResolutionPolicy,
    isReusedNamesAcknowledged: boolean,
    isAccessIncluded: boolean,
    token: Token,
  ): Promise<ServerActionResponse<CatalogImportResult>> {
    return this.sdkAction(token, (init) =>
      this.sdk.importCatalog({
        ...init,
        params: { query: catalogImportQuery(policy, isReusedNamesAcknowledged, isAccessIncluded) },
        body: file,
      }),
    );
  }

  startTableBackfill(
    from: string,
    to: string,
    includeIngested: boolean,
    token: Token,
  ): Promise<ServerActionResponse<TableBackfillStart>> {
    return this.sdkAction(token, (init) => this.sdk.triggerBackfill({ ...init, body: { from, to, includeIngested } }));
  }

  /** At most five, in one instance's memory: an empty list is a run-less instance, not proof that none exists. */
  async listTableBackfillRuns(
    token: Token,
    state?: TableBackfillState,
  ): Promise<ServerActionResponse<TableBackfillRun[]>> {
    const res: ServerActionResponse = await this.sdkAction(token, (init) =>
      this.sdk.listBackfillRuns({ ...init, params: { query: { state: toWire(state) } } }),
    );

    if (!res.success) return res;

    const runs = (res.response as TableBackfillRunsResponse | undefined)?.runs;
    return Array.isArray(runs) ? { ...res, response: runs } : unreadableBody(res);
  }

  async listIngestFailures(
    filters: IngestFailureFilters,
    token: Token,
  ): Promise<ServerActionResponse<IngestFailureList>> {
    const res: ServerActionResponse = await this.sdkAction(token, (init) =>
      this.sdk.listDataSyncFailures({ ...init, params: { query: ingestFailuresQuery(filters) } }),
    );

    if (!res.success) return res;

    const list = res.response as IngestFailureList | undefined;
    return Array.isArray(list?.failures) ? { ...res, response: list } : unreadableBody(res);
  }

  retryIngestFailures(
    body: IngestFailureRetryRequest,
    token: Token,
  ): Promise<ServerActionResponse<IngestFailureRetryResult>> {
    return this.sdkAction(token, (init) => this.sdk.requeueDataSyncFailures({ ...init, body: toWire(body) }));
  }
}
