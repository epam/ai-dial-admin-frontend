import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getSqlEffectiveLimit, isSqlStatementValid } from '@/src/app/[lang]/queries/actions';
import ExportCsvPopup from '@/src/components/Analytics/QueryBuilder/Modals/ExportCsvPopup';
import { ButtonsI18nKey, QueryBuilderI18nKey } from '@/src/constants/i18n';
import { QueryMode, QueryPageType, StructuredQuery } from '@/src/models/analytics/query';
import { CsvExportRowScope, QueryRequestKind, QueryRunRequest } from '@/src/models/analytics/query-builder';

vi.mock('@/src/app/[lang]/queries/actions');

const QUERY: StructuredQuery = {
  entity: 'dial_usage_log',
  mode: QueryMode.Row,
  page: { type: QueryPageType.Offset, offset: 0, limit: 25, include_total: false },
};
const STRUCTURED: QueryRunRequest = { kind: QueryRequestKind.Structured, query: QUERY };
const SQL_TEXT = 'SELECT trace_id FROM dial_usage_log LIMIT 500';
const SQL: QueryRunRequest = { kind: QueryRequestKind.Sql, sql: SQL_TEXT };

describe('ExportCsvPopup', () => {
  const onExport = vi.fn();
  const onClose = vi.fn();

  beforeEach(() => {
    vi.mocked(getSqlEffectiveLimit).mockResolvedValue(null);
    vi.mocked(isSqlStatementValid).mockResolvedValue(true);
  });

  const renderPopup = (request: QueryRunRequest = STRUCTURED, shownRowCount = 25) =>
    render(<ExportCsvPopup request={request} shownRowCount={shownRowCount} onExport={onExport} onClose={onClose} />);

  const exportButton = () => screen.getByRole('button', { name: ButtonsI18nKey.ExportCsv });
  const allRowsRadio = () => screen.getByRole('radio', { name: QueryBuilderI18nKey.ExportCsvAllRows });

  test('opens with the query limit selected and exports that many rows', async () => {
    const user = userEvent.setup();
    renderPopup();

    expect(screen.getByRole('radio', { name: QueryBuilderI18nKey.ExportCsvLimitRows })).toBeChecked();
    expect(screen.getByLabelText(QueryBuilderI18nKey.ExportCsvRowCount)).toHaveValue(25);
    await user.click(exportButton());

    expect(onExport).toHaveBeenCalledWith({ scope: CsvExportRowScope.First, rowCount: 25 });
  });

  test('exports all matching rows when chosen', async () => {
    const user = userEvent.setup();
    renderPopup();

    await user.click(allRowsRadio());
    await user.click(exportButton());

    expect(onExport).toHaveBeenCalledWith({ scope: CsvExportRowScope.All });
  });

  test('shows one caption under all matching rows for a Builder query', () => {
    renderPopup();

    expect(screen.getByText(QueryBuilderI18nKey.ExportCsvAllRowsCaption)).toBeTruthy();
  });

  test('shows the same caption under all matching rows for a SQL statement', async () => {
    renderPopup(SQL, 100);

    expect(await screen.findByText(QueryBuilderI18nKey.ExportCsvAllRowsCaption)).toBeTruthy();
  });

  describe('all matching rows of a SQL statement', () => {
    const SQL_WITHOUT_LIMIT = 'SELECT trace_id FROM dial_usage_log';
    const sqlRequest = (sql: string): QueryRunRequest => ({ kind: QueryRequestKind.Sql, sql });

    test('is offered once the statement without its LIMIT validates', async () => {
      renderPopup(SQL, 100);

      expect(await screen.findByRole('radio', { name: QueryBuilderI18nKey.ExportCsvAllRows })).toBeTruthy();
      expect(isSqlStatementValid).toHaveBeenCalledWith(SQL_WITHOUT_LIMIT);
    });

    test('is not offered while the validation is pending', () => {
      vi.mocked(isSqlStatementValid).mockReturnValue(new Promise(() => undefined));
      renderPopup(SQL, 100);

      expect(screen.queryByRole('radio', { name: QueryBuilderI18nKey.ExportCsvAllRows })).toBeNull();
      expect(screen.getByRole('radio', { name: QueryBuilderI18nKey.ExportCsvLimitRows })).toBeChecked();
    });

    test('is not offered when the statement without its LIMIT does not validate', async () => {
      vi.mocked(isSqlStatementValid).mockResolvedValue(false);
      renderPopup(SQL, 100);
      await act(async () => {});

      expect(screen.queryByRole('radio', { name: QueryBuilderI18nKey.ExportCsvAllRows })).toBeNull();
    });

    test('is not offered when the validation cannot be read', async () => {
      vi.mocked(isSqlStatementValid).mockRejectedValue(new Error('offline'));
      renderPopup(SQL, 100);
      await act(async () => {});

      expect(screen.queryByRole('radio', { name: QueryBuilderI18nKey.ExportCsvAllRows })).toBeNull();
    });

    test.each([
      ['a UNION', 'SELECT 1 UNION ALL SELECT 2 LIMIT 5'],
      ['a CTE', 'WITH x AS (SELECT 1) SELECT * FROM x LIMIT 5'],
      ['a LIMIT that is not the last clause', 'SELECT 1 LIMIT 5 SETTINGS max_threads = 1'],
    ])('is not offered for a statement with %s, and is not validated', async (_, sql) => {
      renderPopup(sqlRequest(sql), 100);
      await act(async () => {});

      expect(screen.queryByRole('radio', { name: QueryBuilderI18nKey.ExportCsvAllRows })).toBeNull();
      expect(screen.getByRole('radio', { name: QueryBuilderI18nKey.ExportCsvLimitRows })).toBeChecked();
      expect(isSqlStatementValid).not.toHaveBeenCalled();
    });

    test.each([
      ['no LIMIT', SQL_WITHOUT_LIMIT],
      ['a LIMIT in a subquery only', 'SELECT * FROM (SELECT trace_id FROM dial_usage_log LIMIT 5) AS t'],
    ])('is offered at once for a statement with %s, and is not validated again', (_, sql) => {
      renderPopup(sqlRequest(sql), 100);

      expect(screen.getByRole('radio', { name: QueryBuilderI18nKey.ExportCsvAllRows })).toBeTruthy();
      expect(isSqlStatementValid).not.toHaveBeenCalled();
    });

    test('exports all matching rows once it is offered and chosen', async () => {
      const user = userEvent.setup();
      renderPopup(SQL, 100);

      await user.click(await screen.findByRole('radio', { name: QueryBuilderI18nKey.ExportCsvAllRows }));
      await user.click(exportButton());

      expect(onExport).toHaveBeenCalledWith({ scope: CsvExportRowScope.All });
    });
  });

  test('accepts an invalid row count once all matching rows are chosen', async () => {
    const user = userEvent.setup();
    renderPopup();

    await user.clear(screen.getByLabelText(QueryBuilderI18nKey.ExportCsvRowCount));
    await user.click(allRowsRadio());

    expect(exportButton()).toBeEnabled();
  });

  test('fills in the effective LIMIT of a SQL run', async () => {
    vi.mocked(getSqlEffectiveLimit).mockResolvedValue(500);
    renderPopup(SQL, 100);

    expect(await screen.findByDisplayValue('500')).toBeTruthy();
    expect(getSqlEffectiveLimit).toHaveBeenCalledWith(SQL_TEXT);
  });

  test('falls back to the shown row count when the SQL limit cannot be read', () => {
    vi.mocked(getSqlEffectiveLimit).mockRejectedValue(new Error('offline'));
    renderPopup(SQL, 100);

    expect(screen.getByLabelText(QueryBuilderI18nKey.ExportCsvRowCount)).toHaveValue(100);
  });

  test('blocks the export and shows an error for an empty row count', async () => {
    const user = userEvent.setup();
    renderPopup();

    await user.clear(screen.getByLabelText(QueryBuilderI18nKey.ExportCsvRowCount));

    expect(screen.getByText(QueryBuilderI18nKey.ExportCsvRowCountInvalid)).toBeTruthy();
    expect(exportButton()).toBeDisabled();
  });

  test('exports the row count the user typed', async () => {
    const user = userEvent.setup();
    renderPopup();
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveFocus());

    const field = screen.getByLabelText(QueryBuilderI18nKey.ExportCsvRowCount);
    await user.clear(field);
    await user.type(field, '20000');
    await user.click(exportButton());

    expect(onExport).toHaveBeenCalledWith({ scope: CsvExportRowScope.First, rowCount: 20000 });
  });

  test('closes without exporting on cancel', async () => {
    const user = userEvent.setup();
    renderPopup();

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onExport).not.toHaveBeenCalled();
  });
});
