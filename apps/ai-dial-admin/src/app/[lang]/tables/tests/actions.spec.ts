import { beforeEach, describe, expect, test, vi } from 'vitest';

import { analyticsDataApi, rolesApi } from '@/src/app/api/api';
import { EntitiesI18nKey } from '@/src/constants/i18n';
import { AnalyticsTableType, CreateTableDto, TableGrantKey, TableWriteMode } from '@/src/models/analytics/table';
import { TableBackfillState } from '@/src/models/analytics/table-backfill';
import { readConfigEntities } from '@/src/server/config-entities/read-page-options';
import { ConfigEntityOrigin, ConfigFileEntityType } from '@/src/types/config-file-entity';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import {
  addRows,
  createTable,
  defineTableSchema,
  deleteTable,
  getRoles,
  getTable,
  getTableAccess,
  getTables,
  saveTableSchemaDraft,
  listTableBackfillRuns,
  startTableBackfill,
  putTableAccessEntry,
  deleteTableAccessEntry,
  updateTable,
  updateTableSchema,
} from '../actions';

vi.mock('@/src/utils/auth/auth-request');
vi.mock('@/src/utils/env/get-auth-toggle');
vi.mock('@/src/app/api/api');
vi.mock('@/src/server/config-entities/read-page-options');

describe('Tables server actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (getUserToken as any).mockResolvedValue(TOKEN_MOCK);
    (getIsEnableAuthToggle as any).mockReturnValue(true);
  });

  test('getTables passes the token to the client', async () => {
    (analyticsDataApi.getTables as any).mockResolvedValue([]);

    await getTables();

    expect(getUserToken).toHaveBeenCalled();
    expect(analyticsDataApi.getTables).toHaveBeenCalledWith(TOKEN_MOCK);
  });

  test('getTable passes name + token', async () => {
    (analyticsDataApi.getTable as any).mockResolvedValue(null);

    await getTable('events');

    expect(analyticsDataApi.getTable).toHaveBeenCalledWith('events', TOKEN_MOCK);
  });

  test('createTable passes the dto + token', async () => {
    const dto: CreateTableDto = { name: 'events', type: AnalyticsTableType.Source, write: TableWriteMode.Append };
    (analyticsDataApi.createTable as any).mockResolvedValue({ success: true });

    await createTable(dto);

    expect(analyticsDataApi.createTable).toHaveBeenCalledWith(dto, TOKEN_MOCK);
  });

  test('addRows passes name, rows + token and returns the result', async () => {
    const dto = { rows: [{ event_id: 'a' }] };
    const refused = { success: false, errorMessage: 'unknown column' };
    vi.mocked(analyticsDataApi.addRows).mockResolvedValue(refused);

    expect(await addRows('events', dto)).toEqual(refused);
    expect(analyticsDataApi.addRows).toHaveBeenCalledWith('events', dto, TOKEN_MOCK);
  });

  test('updateTable passes name, dto + token', async () => {
    const dto = { description: 'Updated', tag_order: ['pii'] };
    (analyticsDataApi.updateTable as any).mockResolvedValue({ success: true });

    await updateTable('events', dto);

    expect(analyticsDataApi.updateTable).toHaveBeenCalledWith('events', dto, TOKEN_MOCK);
  });

  test('deleteTable passes name + token', async () => {
    (analyticsDataApi.deleteTable as any).mockResolvedValue({ success: true });

    await deleteTable('events');

    expect(analyticsDataApi.deleteTable).toHaveBeenCalledWith('events', TOKEN_MOCK);
  });

  test('defineTableSchema passes name, schema dto + token', async () => {
    const schema = { columns: [], ordering_key: ['ts'] };
    (analyticsDataApi.defineTableSchema as any).mockResolvedValue({ success: true });

    await defineTableSchema('events', schema);

    expect(analyticsDataApi.defineTableSchema).toHaveBeenCalledWith('events', schema, TOKEN_MOCK);
  });

  test('saveTableSchemaDraft passes name, schema dto + token', async () => {
    const schema = { columns: [], ordering_key: ['ts'] };
    (analyticsDataApi.saveTableSchemaDraft as any).mockResolvedValue({ success: true });

    await saveTableSchemaDraft('events', schema);

    expect(analyticsDataApi.saveTableSchemaDraft).toHaveBeenCalledWith('events', schema, TOKEN_MOCK);
  });

  test('updateTableSchema passes name, patch + token', async () => {
    const patch = { drop: ['old_col'] };
    (analyticsDataApi.updateTableSchema as any).mockResolvedValue({ success: true });

    await updateTableSchema('events', patch);

    expect(analyticsDataApi.updateTableSchema).toHaveBeenCalledWith('events', patch, TOKEN_MOCK);
  });

  test('getTableAccess passes name + token', async () => {
    (analyticsDataApi.getTableAccess as any).mockResolvedValue({ success: true });

    await getTableAccess('events');

    expect(analyticsDataApi.getTableAccess).toHaveBeenCalledWith('events', TOKEN_MOCK);
  });

  test('putTableAccessEntry passes name, role, the entry + token', async () => {
    const entry = { privileges: [TableGrantKey.Read], rows: null, columns: ['region'], generation: 4 };
    (analyticsDataApi.putTableAccessEntry as any).mockResolvedValue({ success: true });

    await putTableAccessEntry('events', 'team-x', entry);

    expect(analyticsDataApi.putTableAccessEntry).toHaveBeenCalledWith('events', 'team-x', entry, TOKEN_MOCK);
  });

  test('deleteTableAccessEntry passes name, role, the generation + token', async () => {
    (analyticsDataApi.deleteTableAccessEntry as any).mockResolvedValue({ success: true });

    await deleteTableAccessEntry('events', 'team-x', 4);

    expect(analyticsDataApi.deleteTableAccessEntry).toHaveBeenCalledWith('events', 'team-x', 4, TOKEN_MOCK);
  });

  test('deleteTableAccessEntry reports a failure to the caller', async () => {
    const failure = { success: false, status: 409, errorHeader: 'access_conflict' };
    (analyticsDataApi.deleteTableAccessEntry as any).mockResolvedValue(failure);

    expect(await deleteTableAccessEntry('events', 'team-x', 4)).toEqual(failure);
  });

  test('getRoles reads the role catalog from Core, not from the admin backend', async () => {
    (readConfigEntities as any).mockResolvedValue([
      { name: 'analytics-writer', displayName: 'analytics-writer', origin: ConfigEntityOrigin.Api },
    ]);

    const catalog = await getRoles();

    expect(readConfigEntities).toHaveBeenCalledWith(TOKEN_MOCK, ConfigFileEntityType.Roles, []);
    expect(rolesApi.getRolesList).not.toHaveBeenCalled();
    expect(catalog.roles).toEqual([
      { name: 'analytics-writer', displayName: 'analytics-writer', origin: ConfigEntityOrigin.Api },
    ]);
  });

  test('getRoles returns the warnings the Core read reported', async () => {
    (readConfigEntities as any).mockImplementation(
      async (_token: unknown, _type: unknown, warnings: EntitiesI18nKey[]) => {
        warnings.push(EntitiesI18nKey.OptionListPartial);
        return [];
      },
    );

    const catalog = await getRoles();

    expect(catalog).toEqual({ roles: [], warnings: [EntitiesI18nKey.OptionListPartial] });
  });

  describe('table backfill', () => {
    test('startTableBackfill passes the dates, the re-ingest choice and the token to the client', async () => {
      (analyticsDataApi.startTableBackfill as any).mockResolvedValue({ success: true });

      await startTableBackfill('2026-09-01', '2026-09-30', true);

      expect(analyticsDataApi.startTableBackfill).toHaveBeenCalledWith('2026-09-01', '2026-09-30', true, TOKEN_MOCK);
    });

    test('startTableBackfill carries a refusal through untouched', async () => {
      (analyticsDataApi.startTableBackfill as any).mockResolvedValue({
        success: false,
        errorHeader: 'backfill_conflict',
        errorMessage: 'A run is in progress',
      });

      const res = await startTableBackfill('2026-09-01', '2026-09-30', false);

      expect(res).toEqual({ success: false, errorHeader: 'backfill_conflict', errorMessage: 'A run is in progress' });
    });

    test('listTableBackfillRuns reads every retained run when no state is given', async () => {
      (analyticsDataApi.listTableBackfillRuns as any).mockResolvedValue({ success: true, response: [] });

      await listTableBackfillRuns();

      expect(analyticsDataApi.listTableBackfillRuns).toHaveBeenCalledWith(TOKEN_MOCK, undefined);
    });

    test('listTableBackfillRuns passes the state filter', async () => {
      (analyticsDataApi.listTableBackfillRuns as any).mockResolvedValue({ success: true, response: [] });

      await listTableBackfillRuns(TableBackfillState.Running);

      expect(analyticsDataApi.listTableBackfillRuns).toHaveBeenCalledWith(TOKEN_MOCK, TableBackfillState.Running);
    });
  });
});
