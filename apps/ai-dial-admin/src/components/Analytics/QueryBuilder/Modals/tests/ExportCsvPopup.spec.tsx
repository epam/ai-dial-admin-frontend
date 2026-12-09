import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getSqlEffectiveLimit } from '@/src/app/[lang]/queries/actions';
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

  test('says all matching rows ignore the limit of a Builder query', () => {
    renderPopup();

    expect(screen.getByText(QueryBuilderI18nKey.ExportCsvAllRowsCaption)).toBeTruthy();
  });

  test('says the LIMIT of a statement still applies to all matching rows', () => {
    renderPopup(SQL, 100);

    expect(screen.getByText(QueryBuilderI18nKey.ExportCsvAllRowsSqlCaption)).toBeTruthy();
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
