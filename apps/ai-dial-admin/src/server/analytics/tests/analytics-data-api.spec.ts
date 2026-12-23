import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { CatalogComponentType } from '@/src/types/analytics/export';
import { CatalogResolutionPolicy } from '@/src/types/analytics/import';
import { QueryMode, StructuredQuery } from '@/src/models/analytics/query';
import { QueryResultView } from '@/src/models/analytics/query-builder';
import { SavedQuery, SavedQueryRequest, SavedQueryScope } from '@/src/models/analytics/saved-query';
import {
  CreatePipelineDto,
  PipelineEnabledFilter,
  PipelineKind,
  TriggerKind,
  TransformType,
} from '@/src/models/analytics/pipeline';
import {
  TableWriteMode,
  AnalyticsTableType,
  CreateTableDto,
  TableAccessEntryDto,
  TableGrantKey,
} from '@/src/models/analytics/table';
import { IngestFailureKind, IngestFailureState } from '@/src/models/analytics/ingest-failure';
import { TableBackfillState } from '@/src/models/analytics/table-backfill';
import { ANALYTICS_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';
import { AnalyticsDataApi } from '../analytics-data-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const sentRequest = () => fetch.mock.lastCall as [Request, RequestInit];
const sentUrl = (index = 0): string => (fetch.mock.calls[index][0] as Request).url;
const sentBody = async (): Promise<unknown> => JSON.parse(await sentRequest()[0].clone().text());

const JSON_HEADERS = { headers: { 'content-type': 'application/json' } };

const ACCESS_ENTRY: TableAccessEntryDto = {
  privileges: [TableGrantKey.Read],
  rows: null,
  columns: ['region'],
  generation: 3,
};

describe('Server :: AnalyticsDataApi', () => {
  const instance = new AnalyticsDataApi({ host: ANALYTICS_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('getEntities issues GET /v1/queries/entities and returns the parsed list', async () => {
    const entities = [{ name: 'conversation' }, { name: 'message', complex: true }];
    fetch.mockResponseOnce(JSON.stringify(entities), JSON_HEADERS);

    const res = await instance.getEntities(TOKEN_MOCK);

    expect(res).toEqual(expect.objectContaining({ success: true, response: entities }));
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/queries/entities'), method: 'GET' }),
      expect.anything(),
    );
  });

  test('getEntitySchema issues GET with a URL-encoded entity name', async () => {
    const schema = { fields: [{ name: 'id', type: AnalyticsFieldType.Uuid, source: 'id' }] };
    fetch.mockResponseOnce(JSON.stringify(schema), JSON_HEADERS);

    const res = await instance.getEntitySchema('my entity', TOKEN_MOCK);

    expect(res).toEqual(expect.objectContaining({ success: true, response: schema }));
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining('/v1/queries/entities/schema/my%20entity'),
        method: 'GET',
      }),
      expect.anything(),
    );
  });

  test('getFunctions issues GET /v1/queries/functions and returns the parsed catalog', async () => {
    const functions = [
      {
        name: 'count',
        group: 'aggregate',
        signature: 'count([value])',
        returns: 'long',
        distinct_supported: true,
        description: 'row count',
        args: [],
      },
    ];
    fetch.mockResponseOnce(JSON.stringify(functions), JSON_HEADERS);

    const res = await instance.getFunctions(TOKEN_MOCK);

    expect(res).toEqual(expect.objectContaining({ success: true, response: functions }));
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/queries/functions'), method: 'GET' }),
      expect.anything(),
    );
  });

  test('executeAction POSTs the structured-query envelope to /v1/queries/execute', async () => {
    const query: StructuredQuery = { entity: 'conversation', mode: QueryMode.Row };
    fetch.mockResponseOnce(JSON.stringify({ columns: ['id'], rows: [{ id: '1' }] }));

    const res = await instance.executeAction(query, TOKEN_MOCK);

    expect(res.success).toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/queries/execute'), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(query);
  });

  test('executeSqlAction POSTs { sql } to /v1/queries/execute-sql', async () => {
    const sql = 'SELECT id FROM conversation LIMIT 10';
    fetch.mockResponseOnce(JSON.stringify({ columns: ['id'], rows: [{ id: '1' }] }));

    const res = await instance.executeSqlAction(sql, TOKEN_MOCK);

    expect(res.success).toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/queries/execute-sql'), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual({ sql });
  });

  test('executeCsvAction POSTs the structured query to /v1/queries/execute-csv and returns the file', async () => {
    const query: StructuredQuery = { entity: 'conversation', mode: QueryMode.Row };
    fetch.mockResponseOnce('id\r\n1\r\n', {
      headers: {
        'content-type': 'text/csv; charset=UTF-8',
        'content-disposition': 'attachment; filename="result.csv"',
        'x-total-count': '12',
      },
    });

    const res = await instance.executeCsvAction(query, TOKEN_MOCK);

    expect(res.success).toBe(true);
    expect(res.response?.fileName).toBe('result.csv');
    expect(res.response?.totalCount).toBe(12);
    expect(await res.response?.blob.text()).toBe('id\r\n1\r\n');
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringMatching(/\/v1\/queries\/execute-csv$/), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(query);
  });

  test('executeSqlCsvAction POSTs { sql } to /v1/queries/execute-sql-csv', async () => {
    const sql = 'SELECT id FROM conversation';
    fetch.mockResponseOnce('id\r\n', { headers: { 'content-type': 'text/csv' } });

    const res = await instance.executeSqlCsvAction(sql, TOKEN_MOCK);

    expect(res.success).toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringMatching(/\/v1\/queries\/execute-sql-csv$/), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual({ sql });
  });

  test.each([400, 422])('executeCsvAction maps a %s ErrorView to the failure envelope', async (status) => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'bad_request', message: 'limit above 1000' }), {
      status,
      headers: { 'content-type': 'application/json' },
    });

    const res = await instance.executeCsvAction({ entity: 'conversation', mode: QueryMode.Row }, TOKEN_MOCK);

    expect(res).toEqual(expect.objectContaining({ success: false, status }));
    expect(res.response).toBeUndefined();
  });

  test('executeCsvStreamAction POSTs the query to /v1/queries/execute-csv and leaves the body unread', async () => {
    const query: StructuredQuery = { entity: 'conversation', mode: QueryMode.Row };
    fetch.mockResponseOnce('id\r\n1\r\n', { headers: { 'content-type': 'text/csv; charset=UTF-8' } });

    const res = await instance.executeCsvStreamAction(query, TOKEN_MOCK);

    expect(res.response?.bodyUsed).toBe(false);
    expect(await res.response?.text()).toBe('id\r\n1\r\n');
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringMatching(/\/v1\/queries\/execute-csv$/), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(query);
  });

  test('executeSqlCsvStreamAction POSTs { sql } to /v1/queries/execute-sql-csv', async () => {
    const sql = 'SELECT id FROM conversation';
    fetch.mockResponseOnce('id\r\n', { headers: { 'content-type': 'text/csv' } });

    const res = await instance.executeSqlCsvStreamAction(sql, TOKEN_MOCK);

    expect(res.success).toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringMatching(/\/v1\/queries\/execute-sql-csv$/), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual({ sql });
  });

  test('validateSqlAction POSTs { sql } to /v1/queries/validate-sql and returns the verdict', async () => {
    const sql = 'SELECT id FROM conversation LIMIT 500';
    fetch.mockResponseOnce(
      JSON.stringify({ valid: true, effective_limit: 500, issues: [], warnings: [] }),
      JSON_HEADERS,
    );

    const res = await instance.validateSqlAction(sql, TOKEN_MOCK);

    expect(res.response).toEqual(expect.objectContaining({ valid: true, effective_limit: 500 }));
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringMatching(/\/v1\/queries\/validate-sql$/), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual({ sql });
  });

  test('translateAction POSTs the structured query to /v1/queries/translate', async () => {
    const query: StructuredQuery = { entity: 'conversation', mode: QueryMode.Row };
    fetch.mockResponseOnce(JSON.stringify({ sql: 'SELECT *\nFROM conversation' }));

    const res = await instance.translateAction(query, TOKEN_MOCK);

    expect(res.success).toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/queries/translate'), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(query);
  });

  test('translateSqlAction POSTs { sql } to /v1/queries/translate-sql', async () => {
    const sql = 'SELECT id FROM conversation';
    fetch.mockResponseOnce(JSON.stringify({ query: { entity: 'conversation', mode: 'row' } }));

    const res = await instance.translateSqlAction(sql, TOKEN_MOCK);

    expect(res.success).toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/queries/translate-sql'), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual({ sql });
  });

  test('translateAction surfaces a backend 400 as a failed response', async () => {
    fetch.mockResponseOnce(JSON.stringify({ message: 'include_total not expressible' }), { status: 400 });

    const res = await instance.translateAction({ entity: 'conversation', mode: QueryMode.Row }, TOKEN_MOCK);

    expect(res.success).toBe(false);
  });

  test('getEntities carries a failed response as an unsuccessful envelope', async () => {
    fetch.mockResponseOnce('nope', { status: 500 });

    const res = await instance.getEntities(TOKEN_MOCK);

    expect(res).toEqual(expect.objectContaining({ success: false, status: 500 }));
    expect(res.response).toBeUndefined();
  });

  test('getTables issues GET /v1/tables and unwraps the { tables } envelope', async () => {
    const tables = [{ name: 'dial_usage_log', type: AnalyticsTableType.Source }];
    fetch.mockResponseOnce(JSON.stringify({ tables }), { headers: { 'content-type': 'application/json' } });

    const res = await instance.getTables(TOKEN_MOCK);

    expect(res).toEqual(expect.objectContaining({ success: true, response: tables }));
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/tables'), method: 'GET' }),
      expect.anything(),
    );
  });

  test('getTable URL-encodes the table name', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'a/b', type: AnalyticsTableType.Source }));

    await instance.getTable('a/b', TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/tables/a%2Fb'), method: 'GET' }),
      expect.anything(),
    );
  });

  test('createTable POSTs the identity-only create payload to /v1/tables', async () => {
    const dto: CreateTableDto = {
      name: 'events',
      type: AnalyticsTableType.Source,
      description: 'Raw events',
      write: TableWriteMode.Append,
    };
    fetch.mockResponseOnce(JSON.stringify({ success: true }));

    const res = await instance.createTable(dto, TOKEN_MOCK);

    expect(res).toEqual({ response: JSON.stringify({ success: true }), success: true });
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/tables'), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(dto);
  });

  test('updateTable PUTs the metadata payload to /v1/tables/{name}', async () => {
    const dto = { description: 'Updated', tag_order: ['pii'] };
    fetch.mockResponseOnce(JSON.stringify({ success: true }));

    await instance.updateTable('events', dto, TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/tables/events'), method: 'PUT' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(dto);
  });

  test('deleteTable issues DELETE on the encoded table URL', async () => {
    fetch.mockResponseOnce(JSON.stringify({ success: true }));

    await instance.deleteTable('events', TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/tables/events'), method: 'DELETE' }),
      expect.anything(),
    );
  });

  test('defineTableSchema POSTs the complete schema to /v1/tables/{name}/schema (defines + materializes)', async () => {
    const schema = {
      columns: [{ source_name: 'ts', name: 'timestamp', type: AnalyticsFieldType.Timestamp }],
      ordering_key: ['ts'],
    };
    fetch.mockResponseOnce(JSON.stringify({ success: true }));

    await instance.defineTableSchema('events', schema, TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/tables/events/schema'), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(schema);
  });

  test('saveTableSchemaDraft PUTs the schema to /v1/tables/{name}/schema without materializing', async () => {
    const schema = { columns: [], ordering_key: ['ts'] };
    fetch.mockResponseOnce(JSON.stringify({ success: true }));

    await instance.saveTableSchemaDraft('events', schema, TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/tables/events/schema'), method: 'PUT' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(schema);
  });

  test('saveTableSchemaDraft does not send an omitted member as null', async () => {
    fetch.mockResponseOnce(JSON.stringify({ success: true }));

    await instance.saveTableSchemaDraft('events', { columns: [] }, TOKEN_MOCK);

    const body = await sentBody();
    expect(body).not.toHaveProperty('ordering_key');
    expect(body).not.toHaveProperty('partition_by');
  });

  test('getTable returns the scan-metadata pair as sent by the service', async () => {
    const table = {
      name: 'events',
      type: AnalyticsTableType.Source,
      ordering_key: ['event_id'],
      identity_column: 'event_id',
      version_column: '_ingested_at',
    };
    fetch.mockResponseOnce(JSON.stringify(table), { headers: { 'content-type': 'application/json' } });

    expect(await instance.getTable('events', TOKEN_MOCK)).toEqual(
      expect.objectContaining({ success: true, response: table }),
    );
  });

  test('defineTableSchema sends the scan-metadata pair only when declared', async () => {
    const withPair = {
      columns: [{ source_name: 'seen_at', name: 'seen_at', type: AnalyticsFieldType.Timestamp }],
      ordering_key: ['seen_at'],
      identity_column: 'order_id',
      version_column: 'seen_at',
    };
    fetch.mockResponseOnce(JSON.stringify({ success: true }));
    await instance.defineTableSchema('events', withPair, TOKEN_MOCK);
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/tables/events/schema') }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(withPair);

    // An omitted member leaves any stored value untouched, so the absent keys must not be sent as null.
    const withoutPair = { columns: withPair.columns, ordering_key: withPair.ordering_key };
    fetch.mockResponseOnce(JSON.stringify({ success: true }));
    await instance.defineTableSchema('events', withoutPair, TOKEN_MOCK);
    const body = await sentBody();
    expect(body).not.toHaveProperty('identity_column');
    expect(body).not.toHaveProperty('version_column');
  });

  test('updateTableSchema PATCHes /v1/tables/{name}/schema with the patch body', async () => {
    const patch = { drop: ['old_col'] };
    fetch.mockResponseOnce(JSON.stringify({ success: true }));

    await instance.updateTableSchema('events', patch, TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/tables/events/schema'), method: 'PATCH' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(patch);
  });

  test('addRows POSTs to /v1/tables/{name}/rows', async () => {
    const dto = { rows: [{ id: '1' }] };
    fetch.mockResponseOnce(JSON.stringify({ inserted: 1 }));

    await instance.addRows('events', dto, TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/tables/events/rows'), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(dto);
  });

  test('getTableAccess issues GET /v1/tables/{name}/access and returns the role-keyed configuration', async () => {
    const access = {
      generation: 3,
      roles: { 'analytics-writer': { privileges: ['write'], rows: null, columns: null } },
      ineffective_grants: [],
    };
    fetch.mockResponseOnce(JSON.stringify(access), JSON_HEADERS);

    const res = await instance.getTableAccess('events', TOKEN_MOCK);

    expect(res).toEqual(expect.objectContaining({ success: true, response: access }));
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringMatching(/\/v1\/tables\/events\/access$/), method: 'GET' }),
      expect.anything(),
    );
  });

  test('putTableAccessEntry PUTs the whole entry with the role in the query, a slash encoded', async () => {
    const stored = { ...ACCESS_ENTRY, generation: 4, role: 'team x/1', ineffective_grants: [] };
    fetch.mockResponseOnce(JSON.stringify(stored), JSON_HEADERS);

    const res = await instance.putTableAccessEntry('events', 'team x/1', ACCESS_ENTRY, TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringMatching(/\/v1\/tables\/events\/access\?role=team%20x%2F1$/),
        method: 'PUT',
      }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(ACCESS_ENTRY);
    expect(res.response).toEqual(stored);
  });

  test('putTableAccessEntry addresses the everyone grantee through the query, never the path', async () => {
    fetch.mockResponseOnce(JSON.stringify({}), JSON_HEADERS);

    await instance.putTableAccessEntry('events', '*', ACCESS_ENTRY, TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringMatching(/\/v1\/tables\/events\/access\?role=(\*|%2A)$/),
        method: 'PUT',
      }),
      expect.anything(),
    );
  });

  test('a refused entry write surfaces the failure to the caller', async () => {
    fetch.mockResponseOnce(JSON.stringify({ message: 'region is not a column' }), { status: 422 });

    const res = await instance.putTableAccessEntry('events', 'team-x', ACCESS_ENTRY, TOKEN_MOCK);

    expect(res.success).toBe(false);
    expect(res.status).toBe(422);
  });

  test('deleteTableAccessEntry issues DELETE with the role and the generation in the query', async () => {
    fetch.mockResponseOnce(JSON.stringify({ success: true }));

    const res = await instance.deleteTableAccessEntry('events', 'team/x', 7, TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringMatching(/\/v1\/tables\/events\/access\?role=team%2Fx&generation=7$/),
        method: 'DELETE',
      }),
      expect.anything(),
    );
    expect(res.success).toBe(true);
  });

  test('deleteTableAccessEntry returns a 404 as success, because the entry is already gone', async () => {
    fetch.mockResponseOnce(JSON.stringify({ message: 'no entry' }), { status: 404 });

    expect(await instance.deleteTableAccessEntry('events', 'team-x', 7, TOKEN_MOCK)).toEqual({ success: true });
  });

  test('deleteTableAccessEntry reports any other failure', async () => {
    fetch.mockResponseOnce(JSON.stringify({ message: 'stale' }), { status: 409 });

    const res = await instance.deleteTableAccessEntry('events', 'team-x', 7, TOKEN_MOCK);

    expect(res).toEqual(expect.objectContaining({ success: false, status: 409 }));
  });
});

describe('Server :: AnalyticsDataApi — saved queries', () => {
  const instance = new AnalyticsDataApi({ host: ANALYTICS_TEST_URL });

  const savedQuery: SavedQuery = {
    id: 'sq_1',
    name: 'Top chats',
    scope: SavedQueryScope.Personal,
    result_view: QueryResultView.Table,
    generation: 1,
    created_at: '2026-08-01T00:00:00Z',
    updated_at: '2026-08-02T00:00:00Z',
  };

  const request: SavedQueryRequest = {
    name: 'Top chats',
    scope: SavedQueryScope.Personal,
    result_view: QueryResultView.Table,
    query: { entity: 'dial_usage_log', mode: QueryMode.Row },
  };

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('listSavedQueries issues GET with the scope as a query parameter', async () => {
    fetch.mockResponseOnce(JSON.stringify({ saved_queries: [savedQuery] }), JSON_HEADERS);

    await instance.listSavedQueries(SavedQueryScope.Common, TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/saved-queries?scope=common'), method: 'GET' }),
      expect.anything(),
    );
  });

  test('listSavedQueries unwraps the { saved_queries } envelope to a bare array', async () => {
    fetch.mockResponseOnce(JSON.stringify({ saved_queries: [savedQuery] }), JSON_HEADERS);

    const res = await instance.listSavedQueries(SavedQueryScope.Personal, TOKEN_MOCK);

    expect(res).toEqual(expect.objectContaining({ success: true, response: [savedQuery] }));
  });

  test('listSavedQueries reads a missing envelope as an unreadable body', async () => {
    fetch.mockResponseOnce(JSON.stringify({}), JSON_HEADERS);

    const res = await instance.listSavedQueries(SavedQueryScope.Personal, TOKEN_MOCK);

    expect(res.success).toBe(false);
    expect(res.response).toBeUndefined();
  });

  test('getSavedQuery issues GET on the encoded saved-query URL and returns the parsed query', async () => {
    fetch.mockResponseOnce(JSON.stringify(savedQuery), JSON_HEADERS);

    const res = await instance.getSavedQuery('sq /1', TOKEN_MOCK);

    expect(res).toEqual(expect.objectContaining({ success: true, response: savedQuery }));
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/saved-queries/sq%20%2F1'), method: 'GET' }),
      expect.anything(),
    );
  });

  test('createSavedQuery POSTs the payload to /v1/saved-queries', async () => {
    fetch.mockResponseOnce(JSON.stringify(savedQuery), JSON_HEADERS);

    const res = await instance.createSavedQuery(request, TOKEN_MOCK);

    expect(res.success).toBeTruthy();
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/saved-queries'), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(request);
  });

  test('createSavedQuery surfaces the machine error code on the failure envelope', async () => {
    fetch.mockResponseOnce(JSON.stringify({ status: 422, error: 'validation_error', message: 'blank name' }), {
      status: 422,
      headers: { 'content-type': 'application/json' },
    });

    const res = await instance.createSavedQuery(request, TOKEN_MOCK);

    expect(res.success).toBeFalsy();
    expect(res.errorHeader).toBe('validation_error');
    expect(res.errorMessage).toBe('blank name');
  });

  test('updateSavedQuery PUTs the payload to the encoded saved-query URL', async () => {
    fetch.mockResponseOnce(JSON.stringify(savedQuery), JSON_HEADERS);

    await instance.updateSavedQuery('sq_1', request, TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/saved-queries/sq_1'), method: 'PUT' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(request);
  });

  test('updateSavedQuery sends no If-Match header — the service takes no precondition', async () => {
    fetch.mockResponseOnce(JSON.stringify(savedQuery), JSON_HEADERS);

    await instance.updateSavedQuery('sq_1', request, TOKEN_MOCK);

    const sentHeaders = (fetch.mock.calls[0][1] as RequestInit).headers as Record<string, string>;
    expect(Object.keys(sentHeaders).some((key) => key.toLowerCase() === 'if-match')).toBeFalsy();
  });

  test('deleteSavedQuery issues DELETE on the encoded saved-query URL', async () => {
    fetch.mockResponseOnce('');

    await instance.deleteSavedQuery('sq_1', TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/saved-queries/sq_1'), method: 'DELETE' }),
      expect.anything(),
    );
  });
  describe('pipelines', () => {
    const pipeline = {
      name: 'turn_feedback_live',
      kind: PipelineKind.Enrich,
      target: 'turn_feedback',
      inputs: ['response_ratings'],
      trigger: { kind: TriggerKind.Schedule },
      transform: { type: TransformType.Sql, outputs: { rate_event_count: 'count(*)' } },
      response_schema: { type: 'object', properties: { rate_event_count: { type: 'number' } } },
      grain_key: 'response_id',
      enabled: true,
      generation: 5,
      created_at: '2026-08-20T14:39:05Z',
      updated_at: '2026-08-21T09:37:29Z',
    };

    const createDto: CreatePipelineDto = {
      name: 'new_pipeline',
      kind: PipelineKind.Enrich,
      target: 'turn_feedback',
      trigger: { kind: TriggerKind.Schedule },
      transform: { type: TransformType.Sql, outputs: { rate_event_count: 'count(*)' } },
      enabled: false,
    };

    test('getPipelines unwraps the {pipelines} envelope, not {items}', async () => {
      fetch.mockResponseOnce(JSON.stringify({ pipelines: [pipeline] }), JSON_HEADERS);

      expect(await instance.getPipelines(undefined, TOKEN_MOCK)).toEqual(
        expect.objectContaining({ success: true, response: [pipeline] }),
      );
    });

    test('getPipelines reads a list under any other key as an unreadable body', async () => {
      fetch.mockResponseOnce(JSON.stringify({ items: [pipeline] }), JSON_HEADERS);

      const res = await instance.getPipelines(undefined, TOKEN_MOCK);

      expect(res.success).toBe(false);
      expect(res.response).toBeUndefined();
    });

    // Deployed builds disagree: some answer a bare array, some the wrapper.
    test('getPipelines accepts a bare array as well as the wrapper', async () => {
      fetch.mockResponseOnce(JSON.stringify([pipeline]), JSON_HEADERS);

      expect(await instance.getPipelines(undefined, TOKEN_MOCK)).toEqual(
        expect.objectContaining({ success: true, response: [pipeline] }),
      );
    });

    test('getPipelines reads an empty bare array as no pipelines rather than a failure', async () => {
      fetch.mockResponseOnce(JSON.stringify([]), JSON_HEADERS);

      expect(await instance.getPipelines(undefined, TOKEN_MOCK)).toEqual(
        expect.objectContaining({ success: true, response: [] }),
      );
    });

    test('getPipelines carries a refusal as status 403 so the page can render its own fallback', async () => {
      fetch.mockResponseOnce('', { status: 403 });

      const res = await instance.getPipelines(undefined, TOKEN_MOCK);

      expect(res).toEqual(expect.objectContaining({ success: false, status: 403 }));
      expect(res.response).toBeUndefined();
    });

    test('getPipelines carries any other failure with the service status and words', async () => {
      fetch.mockResponseOnce('{"error":"upstream","message":"registry timed out"}', { status: 500 });

      expect(await instance.getPipelines(undefined, TOKEN_MOCK)).toEqual(
        expect.objectContaining({
          success: false,
          status: 500,
          errorHeader: 'upstream',
          errorMessage: 'registry timed out',
        }),
      );
    });

    test('getPipelines omits enabled entirely when no preference is expressed', async () => {
      fetch.mockResponseOnce(JSON.stringify({ pipelines: [] }), JSON_HEADERS);

      await instance.getPipelines({ enabled: PipelineEnabledFilter.All }, TOKEN_MOCK);

      const url = sentUrl(0);
      expect(url).not.toContain('enabled');
    });

    // The service refuses `view=compiled` in a listing that is not scoped to `kind=enrich`, and the
    // default `source` projection already carries every member the grid renders.
    test('getPipelines names no projection, so a cross-kind listing is not refused', async () => {
      fetch.mockResponseOnce(JSON.stringify({ pipelines: [] }), JSON_HEADERS);

      await instance.getPipelines(undefined, TOKEN_MOCK);

      expect(sentUrl(0)).not.toContain('view=');
    });

    test('getPipelines leaves no dangling query separator when no filter is set', async () => {
      fetch.mockResponseOnce(JSON.stringify({ pipelines: [] }), JSON_HEADERS);

      await instance.getPipelines(undefined, TOKEN_MOCK);

      expect(sentUrl(0)).toMatch(/\/v1\/pipelines$/);
    });

    test('getPipelines sends enabled=true for the enabled-only filter', async () => {
      fetch.mockResponseOnce(JSON.stringify({ pipelines: [] }), JSON_HEADERS);

      await instance.getPipelines({ enabled: PipelineEnabledFilter.Enabled }, TOKEN_MOCK);

      expect(sentUrl(0)).toContain('enabled=true');
    });

    test('getPipelines sends enabled=false for the disabled-only filter', async () => {
      fetch.mockResponseOnce(JSON.stringify({ pipelines: [] }), JSON_HEADERS);

      await instance.getPipelines({ enabled: PipelineEnabledFilter.Disabled }, TOKEN_MOCK);

      expect(sentUrl(0)).toContain('enabled=false');
    });

    test('getPipelines scopes the listing to one kind', async () => {
      fetch.mockResponseOnce(JSON.stringify({ pipelines: [] }), JSON_HEADERS);

      await instance.getPipelines({ kind: PipelineKind.Aggregate }, TOKEN_MOCK);

      expect(sentUrl(0)).toContain('kind=aggregate');
    });

    test('getPipelines combines every filter rather than one replacing the other', async () => {
      fetch.mockResponseOnce(JSON.stringify({ pipelines: [] }), JSON_HEADERS);

      await instance.getPipelines(
        {
          kind: PipelineKind.Enrich,
          enabled: PipelineEnabledFilter.Enabled,
          updatedSince: '2026-08-01T00:00:00Z',
        },
        TOKEN_MOCK,
      );

      const url = sentUrl(0);
      expect(url).toContain('kind=enrich');
      expect(url).toContain('enabled=true');
      expect(url).toContain('updated_since=2026-08-01T00%3A00%3A00Z');
    });

    test('getPipelines sends updated_since alone when enabled is unfiltered', async () => {
      fetch.mockResponseOnce(JSON.stringify({ pipelines: [] }), JSON_HEADERS);

      await instance.getPipelines(
        { enabled: PipelineEnabledFilter.All, updatedSince: '2026-08-01T00:00:00Z' },
        TOKEN_MOCK,
      );

      const url = sentUrl(0);
      expect(url).toContain('updated_since=');
      expect(url).not.toContain('enabled');
    });

    test('getPipeline reads the declaration first, then the compiled projection for an enrich pipeline', async () => {
      const declaration = { ...pipeline, response_schema: undefined, grain_key: undefined };
      fetch.mockResponseOnce(JSON.stringify(declaration), JSON_HEADERS);
      fetch.mockResponseOnce(JSON.stringify(pipeline), JSON_HEADERS);

      const res = await instance.getPipeline('turn feedback', TOKEN_MOCK);

      // The compiled answer is what the caller gets: it is the one carrying the resolved members.
      expect(res).toEqual(expect.objectContaining({ success: true, response: pipeline }));
      expect(sentUrl(0)).toContain('/v1/pipelines/turn%20feedback?view=source');
      expect(sentUrl(1)).toContain('/v1/pipelines/turn%20feedback?view=compiled');
      expect(fetch).toHaveBeenLastCalledWith(expect.objectContaining({ method: 'GET' }), expect.anything());
    });

    // `view=compiled` is refused with 422 for every kind but `enrich`, so asking for it here would turn a
    // readable aggregate pipeline into a failed read — which the detail page renders as a 404.
    test('getPipeline reads an aggregate pipeline once and never asks for the compiled projection', async () => {
      const aggregate = {
        name: 'turns_rollup',
        kind: PipelineKind.Aggregate,
        target: 'turns',
        inputs: ['dial_usage_log'],
        trigger: { kind: TriggerKind.Schedule },
        enabled: true,
        generation: 8,
        created_at: '2026-08-14T13:47:58Z',
        updated_at: '2026-09-04T07:52:02Z',
      };
      fetch.mockResponseOnce(JSON.stringify(aggregate), JSON_HEADERS);

      const res = await instance.getPipeline('turns_rollup', TOKEN_MOCK);

      expect(res).toEqual(expect.objectContaining({ success: true, response: aggregate }));
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(sentUrl(0)).toContain('view=source');
    });

    // Downgrading to the declaration would leave the detail view printing `grain_key` and
    // `version_column` as "not set" — a false statement about an enrich pipeline, not a missing one.
    test('getPipeline reports a failed compiled read rather than falling back to the declaration', async () => {
      fetch.mockResponseOnce(JSON.stringify({ ...pipeline, response_schema: undefined }), JSON_HEADERS);
      fetch.mockResponseOnce('', { status: 500 });

      const res = await instance.getPipeline('turn_feedback_live', TOKEN_MOCK);

      expect(res).toEqual(expect.objectContaining({ success: false, status: 500 }));
      expect(res.response).toBeUndefined();
      // Both reads were issued, so it is the compiled one that failed — not the declaration.
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    // A pipeline registered before it was declared has nothing to compile, and the service says so with
    // 422. Reporting that would make the page the author finishes the declaration on a 404.
    test('getPipeline serves the declaration when the compiled projection refuses an incomplete one', async () => {
      const declaration = { ...pipeline, response_schema: undefined, grain_key: undefined, trigger: undefined };
      fetch.mockResponseOnce(JSON.stringify(declaration), JSON_HEADERS);
      fetch.mockResponseOnce(JSON.stringify({ error: 'pipeline_validation_failed' }), { status: 422 });

      const res = await instance.getPipeline('half-written', TOKEN_MOCK);

      expect(res).toEqual(expect.objectContaining({ success: true, response: declaration }));
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    // A 2xx whose body is not a pipeline leaves `handleResponse` with no error to describe, so the read
    // reports the failure through an empty envelope rather than presenting an unusable object. The
    // detail page turns that into its not-found state, which is why both reads need the guard.
    test('getPipeline reports an unreadable declaration rather than an empty success', async () => {
      fetch.mockResponseOnce('', { status: 200 });

      const res = await instance.getPipeline('turn_feedback_live', TOKEN_MOCK);

      expect(res).toEqual(expect.objectContaining({ success: false }));
      expect(res.response).toBeUndefined();
      expect(fetch).toHaveBeenCalledTimes(1);
    });

    test('getPipeline reports an unreadable compiled answer rather than an empty success', async () => {
      fetch.mockResponseOnce(JSON.stringify({ ...pipeline, response_schema: undefined }), JSON_HEADERS);
      fetch.mockResponseOnce('', { status: 200 });

      const res = await instance.getPipeline('turn_feedback_live', TOKEN_MOCK);

      expect(res).toEqual(expect.objectContaining({ success: false }));
      expect(res.response).toBeUndefined();
    });

    test('getPipeline carries a refusal as status 403 rather than reporting the pipeline missing', async () => {
      fetch.mockResponseOnce('', { status: 403 });

      const res = await instance.getPipeline('turn_feedback_live', TOKEN_MOCK);

      expect(res).toEqual(expect.objectContaining({ success: false, status: 403 }));
      expect(res.response).toBeUndefined();
    });

    test('createPipeline POSTs the whole pipeline in one request', async () => {
      fetch.mockResponseOnce(JSON.stringify(pipeline), JSON_HEADERS);

      await instance.createPipeline(createDto, TOKEN_MOCK);

      expect(fetch).toHaveBeenCalledWith(
        expect.objectContaining({ url: expect.stringContaining('/v1/pipelines'), method: 'POST' }),
        expect.anything(),
      );
      expect(await sentBody()).toEqual(createDto);
    });

    test('updatePipeline PATCHes the name-addressed pipeline', async () => {
      fetch.mockResponseOnce(JSON.stringify(pipeline), JSON_HEADERS);

      await instance.updatePipeline('turn_feedback_live', createDto, TOKEN_MOCK);

      expect(fetch).toHaveBeenCalledWith(
        expect.objectContaining({ url: expect.stringContaining('/v1/pipelines/turn_feedback_live'), method: 'PATCH' }),
        expect.anything(),
      );
      expect(await sentBody()).toEqual(createDto);
    });

    test('deletePipeline issues DELETE on the encoded name URL', async () => {
      fetch.mockResponseOnce('');

      await instance.deletePipeline('turn_feedback_live', TOKEN_MOCK);

      expect(fetch).toHaveBeenCalledWith(
        expect.objectContaining({ url: expect.stringContaining('/v1/pipelines/turn_feedback_live'), method: 'DELETE' }),
        expect.anything(),
      );
    });

    describe('previewPipeline', () => {
      const preview = { columns: [], rows: [], notes: [] };

      test('POSTs the name-addressed preview endpoint and returns the parsed sample', async () => {
        fetch.mockResponseOnce(JSON.stringify(preview), JSON_HEADERS);

        const res = await instance.previewPipeline('turn_feedback_live', TOKEN_MOCK);

        expect(fetch).toHaveBeenCalledWith(
          expect.objectContaining({
            url: expect.stringContaining('/v1/pipelines/turn_feedback_live/preview'),
            method: 'POST',
          }),
          expect.anything(),
        );
        expect(res).toEqual(expect.objectContaining({ success: true, response: preview }));
      });

      // The body only narrows an enrich sample, and an aggregate refuses any, so none is ever sent.
      test('sends no body', async () => {
        fetch.mockResponseOnce(JSON.stringify(preview), JSON_HEADERS);

        await instance.previewPipeline('turn_feedback_live', TOKEN_MOCK);

        expect(await sentRequest()[0].clone().text()).toBe('');
      });

      test('encodes a name that is not a path segment', async () => {
        fetch.mockResponseOnce(JSON.stringify(preview), JSON_HEADERS);

        await instance.previewPipeline('retrieval/quality', TOKEN_MOCK);

        expect(fetch).toHaveBeenCalledWith(
          expect.objectContaining({ url: expect.stringContaining('/v1/pipelines/retrieval%2Fquality/preview') }),
          expect.anything(),
        );
      });

      // The caller tells a refused declaration from a budget refusal and from no access by this code.
      test("returns the service's code, message and status when the preview is refused", async () => {
        fetch.mockResponseOnce(
          JSON.stringify({ status: 422, error: 'pipeline_validation_failed', message: 'transform.outputs is empty' }),
          { status: 422, headers: { 'content-type': 'application/json' } },
        );

        const res = await instance.previewPipeline('turn_feedback_live', TOKEN_MOCK);

        expect(res).toEqual(
          expect.objectContaining({
            success: false,
            status: 422,
            errorHeader: 'pipeline_validation_failed',
            errorMessage: 'transform.outputs is empty',
          }),
        );
      });

      test('reports a success with no readable body as a failure', async () => {
        fetch.mockResponseOnce('');

        const res = await instance.previewPipeline('turn_feedback_live', TOKEN_MOCK);

        expect(res.success).toBe(false);
        expect(res.response).toBeUndefined();
      });
    });
  });

  // No evaluator call is exposed at all: the transform travels on the pipeline request, and a client
  // method for a surface that authors nothing is a way to reintroduce one by accident.
  test('exposes no call against any /v1/evaluators path', () => {
    const surface = Object.getOwnPropertyNames(Object.getPrototypeOf(instance));

    expect(surface.filter((name) => name.toLowerCase().includes('evaluator'))).toEqual([]);
  });
});

describe('Server :: AnalyticsDataApi — catalog export', () => {
  const instance = new AnalyticsDataApi({ host: ANALYTICS_TEST_URL });
  const request = { components: [{ type: CatalogComponentType.TABLE, name: 'usage_sentiment' }] };

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('previewCatalogExport issues POST /v1/catalog/export/preview with the selection', async () => {
    const preview = { objects: [], required_system_tables: [], skipped: [] };
    fetch.mockResponseOnce(JSON.stringify(preview), JSON_HEADERS);

    const res = await instance.previewCatalogExport(request, TOKEN_MOCK);

    expect(res).toEqual(expect.objectContaining({ success: true, response: preview }));
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('/v1/catalog/export/preview'), method: 'POST' }),
      expect.anything(),
    );
    expect(await sentBody()).toEqual(request);
  });

  test('exportCatalog returns the JSON bundle as a blob under the Content-Disposition name', async () => {
    const bundle = JSON.stringify({ format: 'adas-catalog', format_version: 1 });
    fetch.mockResponseOnce(bundle, {
      headers: {
        'content-type': 'application/json',
        'content-disposition': 'attachment; filename="adas-catalog-20261007T120000Z.json"',
      },
    });

    const res = await instance.exportCatalog(request, TOKEN_MOCK);

    expect(res.success).toBe(true);
    expect(res.response?.fileName).toBe('adas-catalog-20261007T120000Z.json');
    expect(await res.response?.blob.text()).toBe(bundle);
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringMatching(/\/v1\/catalog\/export$/), method: 'POST' }),
      expect.anything(),
    );
  });

  test('exportCatalog returns the error envelope when the service refuses the selection', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'catalog_export_invalid', message: 'otel_x is an OTLP table' }), {
      status: 422,
      headers: { 'content-type': 'application/json' },
    });

    const res = await instance.exportCatalog(request, TOKEN_MOCK);

    expect(res).toEqual(expect.objectContaining({ success: false, status: 422 }));
    expect(res.response).toBeUndefined();
  });
});

describe('Server :: AnalyticsDataApi — catalog import', () => {
  const instance = new AnalyticsDataApi({ host: ANALYTICS_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('previewCatalogImport posts the bundle with the policy and confirmation as query params', async () => {
    const preview = { tables: [], pipelines: [], required_system_tables: [], env_specific: [], validation_errors: [] };
    fetch.mockResponseOnce(JSON.stringify(preview), JSON_HEADERS);
    const body = new FormData();

    const res = await instance.previewCatalogImport(
      body,
      CatalogResolutionPolicy.SKIP_IF_EXISTS,
      false,
      false,
      TOKEN_MOCK,
    );

    expect(res).toEqual(expect.objectContaining({ success: true, response: preview }));
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining(
          '/v1/catalog/import/preview?resolution_policy=SKIP_IF_EXISTS&acknowledge_reused_names=false',
        ),
        method: 'POST',
      }),
      expect.anything(),
    );
    expect(sentRequest()[0].headers.get('content-type')).toContain('multipart/form-data');
  });

  test('importCatalog sends the confirmation and returns the error envelope on a conflict', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'catalog_import_conflict', message: 'usage_sentiment exists' }), {
      status: 409,
      headers: { 'content-type': 'application/json' },
    });

    const res = await instance.importCatalog(
      new FormData(),
      CatalogResolutionPolicy.FAIL_IF_EXISTS,
      true,
      false,
      TOKEN_MOCK,
    );

    expect(res).toEqual(expect.objectContaining({ success: false, status: 409 }));
    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringMatching(
          /\/v1\/catalog\/import\?resolution_policy=FAIL_IF_EXISTS&acknowledge_reused_names=true$/,
        ),
      }),
      expect.anything(),
    );
  });

  test('previewCatalogImport asks for access only when it is included', async () => {
    fetch.mockResponseOnce(JSON.stringify({}), JSON_HEADERS);

    await instance.previewCatalogImport(
      new FormData(),
      CatalogResolutionPolicy.SKIP_IF_EXISTS,
      false,
      true,
      TOKEN_MOCK,
    );

    expect(sentUrl()).toMatch(
      /\/v1\/catalog\/import\/preview\?resolution_policy=SKIP_IF_EXISTS&acknowledge_reused_names=false&include_access=true$/,
    );
  });

  test('importCatalog asks for access only when it is included', async () => {
    fetch.mockResponseOnce(JSON.stringify({}), JSON_HEADERS);

    await instance.importCatalog(new FormData(), CatalogResolutionPolicy.FAIL_IF_EXISTS, false, true, TOKEN_MOCK);

    expect(fetch).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining('&include_access=true') }),
      expect.anything(),
    );
  });

  describe('table backfill', () => {
    const run = {
      runId: 'run-1',
      from: '2026-09-01',
      to: '2026-09-30',
      daysTotal: 30,
      state: 'running',
      daysCompleted: 11,
      daysFailed: 0,
      filesProcessed: 120,
      rowsInserted: 5000,
      rowsSkipped: 0,
      rowsDropped: 0,
      startedAt: '2026-09-24T10:00:00Z',
    };

    test('startTableBackfill posts the dates with re-ingest off unless asked for', async () => {
      fetch.mockResponseOnce(JSON.stringify({ runId: 'run-1', from: '2026-09-01', to: '2026-09-30', days: 30 }), {
        status: 202,
        ...JSON_HEADERS,
      });

      const res = await instance.startTableBackfill('2026-09-01', '2026-09-30', false, TOKEN_MOCK);

      expect(res).toEqual(
        expect.objectContaining({ success: true, response: expect.objectContaining({ runId: 'run-1' }) }),
      );
      expect(sentUrl()).toMatch(/\/v1\/data-sync\/backfill$/);
      expect(sentRequest()[0].method).toBe('POST');
      expect(await sentBody()).toEqual({ from: '2026-09-01', to: '2026-09-30', includeIngested: false });
    });

    test('startTableBackfill posts re-ingest on when asked for', async () => {
      fetch.mockResponseOnce(JSON.stringify({ runId: 'run-1', from: '2026-09-01', to: '2026-09-30', days: 30 }), {
        status: 202,
        ...JSON_HEADERS,
      });

      const res = await instance.startTableBackfill('2026-09-01', '2026-09-30', true, TOKEN_MOCK);

      expect(res).toEqual(
        expect.objectContaining({ success: true, response: expect.objectContaining({ runId: 'run-1' }) }),
      );
      expect(sentUrl()).toMatch(/\/v1\/data-sync\/backfill$/);
      expect(sentRequest()[0].method).toBe('POST');
      expect(await sentBody()).toEqual({ from: '2026-09-01', to: '2026-09-30', includeIngested: true });
    });

    test('startTableBackfill carries the service refusal through', async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ status: 409, error: 'backfill_conflict', message: 'A run is in progress' }),
        {
          status: 409,
          ...JSON_HEADERS,
        },
      );

      const res = await instance.startTableBackfill('2026-09-01', '2026-09-30', false, TOKEN_MOCK);

      expect(res).toEqual(
        expect.objectContaining({
          success: false,
          errorHeader: 'backfill_conflict',
          errorMessage: 'A run is in progress',
        }),
      );
    });

    test('startTableBackfill carries the refusal of a backfill that is switched off', async () => {
      fetch.mockResponseOnce(
        JSON.stringify({ status: 503, error: 'backfill_disabled', message: 'Backfill is disabled' }),
        {
          status: 503,
          ...JSON_HEADERS,
        },
      );

      const res = await instance.startTableBackfill('2026-09-01', '2026-09-30', false, TOKEN_MOCK);

      expect(res).toEqual(expect.objectContaining({ success: false, errorHeader: 'backfill_disabled' }));
    });

    test('listTableBackfillRuns unwraps the envelope and sends no filter by default', async () => {
      fetch.mockResponseOnce(JSON.stringify({ runs: [run] }), JSON_HEADERS);

      const res = await instance.listTableBackfillRuns(TOKEN_MOCK);

      expect(res).toEqual(expect.objectContaining({ success: true, response: [run] }));
      expect(fetch).toHaveBeenCalledWith(
        expect.objectContaining({ url: expect.stringMatching(/\/v1\/data-sync\/backfill$/) }),
        expect.anything(),
      );
    });

    test('listTableBackfillRuns filters by state', async () => {
      fetch.mockResponseOnce(JSON.stringify({ runs: [] }), JSON_HEADERS);

      await instance.listTableBackfillRuns(TOKEN_MOCK, TableBackfillState.Running);

      expect(fetch).toHaveBeenCalledWith(
        expect.objectContaining({ url: expect.stringContaining('/v1/data-sync/backfill?state=running') }),
        expect.anything(),
      );
    });

    test('listTableBackfillRuns reads an empty list as no runs, not as a failure', async () => {
      fetch.mockResponseOnce(JSON.stringify({ runs: [] }), JSON_HEADERS);

      const res = await instance.listTableBackfillRuns(TOKEN_MOCK);

      expect(res).toEqual(expect.objectContaining({ success: true, response: [] }));
    });

    test('listTableBackfillRuns reports a body without the envelope as a failure', async () => {
      fetch.mockResponseOnce(JSON.stringify({ unexpected: true }), JSON_HEADERS);

      const res = await instance.listTableBackfillRuns(TOKEN_MOCK);

      expect(res.success).toBe(false);
    });
  });
  describe('ingest failures', () => {
    const list = {
      failures: [],
      truncated: false,
      total: 0,
      by_state: { pending: 0, parked: 0 },
      retry_sweep: { enabled: true, next_sweep_at: '2026-11-05T10:15:00Z', max_per_sweep: 500 },
    };

    test('listIngestFailures sends the filters as a query string', async () => {
      fetch.mockResponseOnce(JSON.stringify(list), JSON_HEADERS);

      const res = await instance.listIngestFailures(
        { state: IngestFailureState.Parked, backfill_run_id: 'run-1', limit: 1000 },
        TOKEN_MOCK,
      );

      expect(res).toEqual(expect.objectContaining({ success: true, response: list }));
      expect(fetch).toHaveBeenCalledWith(
        expect.objectContaining({
          url: expect.stringContaining('/v1/data-sync/failures?state=parked&backfill_run_id=run-1&limit=1000'),
        }),
        expect.anything(),
      );
    });

    test('listIngestFailures carries a 404 through for the caller to read as unavailable', async () => {
      fetch.mockResponseOnce(JSON.stringify({ status: 404, message: 'Not found' }), { status: 404, ...JSON_HEADERS });

      const res = await instance.listIngestFailures({}, TOKEN_MOCK);

      expect(res).toEqual(expect.objectContaining({ success: false, status: 404 }));
    });

    test('listIngestFailures reports a body without failures as a failure', async () => {
      fetch.mockResponseOnce(JSON.stringify({ unexpected: true }), JSON_HEADERS);

      const res = await instance.listIngestFailures({}, TOKEN_MOCK);

      expect(res.success).toBe(false);
    });

    test('retryIngestFailures posts targets that name each kind', async () => {
      fetch.mockResponseOnce(JSON.stringify({ requeued: 2, retry_sweep: list.retry_sweep }), JSON_HEADERS);
      const body = {
        targets: [
          { kind: IngestFailureKind.Blob, subject: 'logs/a.gz' },
          { kind: IngestFailureKind.Records, subject: 'logs/a.gz' },
        ],
      };

      const res = await instance.retryIngestFailures(body, TOKEN_MOCK);

      expect(res).toEqual(
        expect.objectContaining({ success: true, response: expect.objectContaining({ requeued: 2 }) }),
      );
      expect(fetch).toHaveBeenCalledWith(
        expect.objectContaining({ url: expect.stringMatching(/\/v1\/data-sync\/failures\/retry$/), method: 'POST' }),
        expect.anything(),
      );
      expect(await sentBody()).toEqual(body);
    });

    test('retryIngestFailures carries the service refusal through', async () => {
      fetch.mockResponseOnce(JSON.stringify({ status: 403, error: 'forbidden', message: 'Not allowed' }), {
        status: 403,
        ...JSON_HEADERS,
      });

      const res = await instance.retryIngestFailures({ state: IngestFailureState.Parked }, TOKEN_MOCK);

      expect(res).toEqual(expect.objectContaining({ success: false, errorMessage: 'Not allowed' }));
    });
  });
});
