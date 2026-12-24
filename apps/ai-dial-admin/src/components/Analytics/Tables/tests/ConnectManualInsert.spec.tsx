import { notificationMock } from '@/test-mocks/notification';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { addRows } from '@/src/app/[lang]/tables/actions';
import ConnectManualInsert from '@/src/components/Analytics/Tables/ConnectPanel/ConnectManualInsert';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { AnalyticsTable, AnalyticsTableType } from '@/src/models/analytics/table';
import { ServerActionResponse } from '@/src/models/server-action';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';

vi.mock('@/src/app/[lang]/tables/actions');

const { showNotification } = notificationMock;

const table: AnalyticsTable = {
  name: 'widget_metrics',
  type: AnalyticsTableType.Source,
  columns: [
    { source_name: 'name', name: 'name', type: AnalyticsFieldType.String },
    { source_name: 'total', name: 'total', type: AnalyticsFieldType.Long },
    { source_name: 'tags', name: 'tags', type: AnalyticsFieldType.Array },
    { source_name: '_ingested_at', name: '_ingested_at', type: AnalyticsFieldType.Timestamp },
  ],
};

const EMPTY_ROW = { name: '', total: 0, tags: [] };

const getField = () =>
  screen.getByRole<HTMLTextAreaElement>('textbox', { name: AnalyticsTablesI18nKey.ConnectManualInsertField });
const getInsertButton = () => screen.getByRole('button', { name: AnalyticsTablesI18nKey.InsertRows });

beforeEach(() => {
  vi.mocked(addRows).mockResolvedValue({ success: true });
});

describe('ConnectManualInsert', () => {
  test('starts from one empty row of the declared columns, without platform ones', () => {
    render(<ConnectManualInsert table={table} />);

    expect(JSON.parse(getField().value)).toEqual([EMPTY_ROW]);
    expect(getInsertButton()).toBeEnabled();
  });

  test.each(['{', '{"name":"a"}', '[]', '[1]'])('blocks the insert and shows the error for the text %s', (text) => {
    render(<ConnectManualInsert table={table} />);

    fireEvent.change(getField(), { target: { value: text } });

    expect(getInsertButton()).toBeDisabled();
    expect(getField()).toBeInvalid();
    expect(getField()).toHaveAccessibleDescription(AnalyticsTablesI18nKey.InvalidRowsJson);
  });

  test('sends the edited rows in one request, confirms, and keeps the text', async () => {
    const user = userEvent.setup();
    render(<ConnectManualInsert table={table} />);
    fireEvent.change(getField(), { target: { value: '[{"name":"a"},{"name":"b"}]' } });

    await user.click(getInsertButton());

    expect(addRows).toHaveBeenCalledOnce();
    expect(addRows).toHaveBeenCalledWith('widget_metrics', { rows: [{ name: 'a' }, { name: 'b' }] });
    expect(showNotification).toHaveBeenCalledWith(getSuccessNotification(AnalyticsTablesI18nKey.RowsInserted));
    expect(getField()).toHaveValue('[{"name":"a"},{"name":"b"}]');
  });

  test('shows the message of the service when it refuses the rows, and keeps the text', async () => {
    const user = userEvent.setup();
    vi.mocked(addRows).mockResolvedValue({ success: false, errorMessage: 'unknown column', requestId: 'req-1' });
    render(<ConnectManualInsert table={table} />);

    await user.click(getInsertButton());

    expect(showNotification).toHaveBeenCalledWith(
      getErrorNotification(AnalyticsTablesI18nKey.ActionFailed, 'unknown column', 'req-1'),
    );
    expect(JSON.parse(getField().value)).toEqual([EMPTY_ROW]);
  });

  test('reports a request that never reached the service and allows another attempt', async () => {
    const user = userEvent.setup();
    vi.mocked(addRows).mockRejectedValue(new Error('network'));
    render(<ConnectManualInsert table={table} />);

    await user.click(getInsertButton());
    expect(showNotification).toHaveBeenCalledWith(getErrorNotification(AnalyticsTablesI18nKey.ActionFailed));

    await user.click(getInsertButton());
    expect(addRows).toHaveBeenCalledTimes(2);
  });

  test('sends nothing more while an insert is in progress', async () => {
    const user = userEvent.setup();
    vi.mocked(addRows).mockReturnValue(new Promise<ServerActionResponse>(() => undefined));
    render(<ConnectManualInsert table={table} />);

    await user.click(getInsertButton());
    expect(getInsertButton()).toHaveAttribute('aria-busy', 'true');
    await user.click(getInsertButton());

    expect(addRows).toHaveBeenCalledOnce();
  });
});
