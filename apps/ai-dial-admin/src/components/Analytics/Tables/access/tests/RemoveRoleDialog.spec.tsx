import { notificationMock } from '@/test-mocks/notification';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { AccessChangeOutcome, PrivilegeMark, RoleRow } from '@/src/components/Analytics/Tables/access/models';
import RemoveRoleDialog from '@/src/components/Analytics/Tables/access/RemoveRoleDialog';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { QueryExprType, QueryOperator, QueryValueType } from '@/src/models/analytics/query';
import { ColumnSelector } from '@/src/models/analytics/table';

const { showNotification } = notificationMock;

const row = (over: Partial<RoleRow> = {}): RoleRow => ({
  role: 'team-x',
  marks: {
    get: PrivilegeMark.None,
    read: PrivilegeMark.Granted,
    write: PrivilegeMark.None,
    modify: PrivilegeMark.None,
  },
  isReader: true,
  columns: null,
  warnings: [],
  ...over,
});

const policyFilter = {
  op: QueryOperator.Eq,
  args: [
    { type: QueryExprType.Field as const, name: 'project_id' },
    { type: QueryExprType.Value as const, value_type: QueryValueType.String, value: 'X-PRJ-1' },
  ],
};

const renderDialog = (props: Partial<React.ComponentProps<typeof RemoveRoleDialog>> = {}) =>
  render(
    <RemoveRoleDialog
      tableName="project_costs_daily"
      row={row()}
      fields={[]}
      onRemove={vi.fn().mockResolvedValue(AccessChangeOutcome.Done)}
      onClose={vi.fn()}
      {...props}
    />,
  );

beforeEach(() => vi.clearAllMocks());

describe('RemoveRoleDialog', () => {
  test('names the role and the table and warns that the users may then see every row', () => {
    renderDialog();

    expect(screen.getByText(AnalyticsTableAccessI18nKey.RemoveTitle)).toBeInTheDocument();
    expect(screen.getByText('project_costs_daily')).toBeInTheDocument();
    expect(screen.getByText(AnalyticsTableAccessI18nKey.RemoveWarning)).toBeInTheDocument();
  });

  test('lists every privilege a role with more than read holds', () => {
    renderDialog({
      row: row({
        marks: {
          get: PrivilegeMark.Included,
          read: PrivilegeMark.Granted,
          write: PrivilegeMark.None,
          modify: PrivilegeMark.Granted,
        },
      }),
    });

    expect(screen.getByText(/ColGet.*ColModify.*ColRead/)).toBeInTheDocument();
  });

  test('lists the row limit when the role has one', () => {
    renderDialog({ row: row({ filter: policyFilter }) });

    expect(screen.getByText(AnalyticsTableAccessI18nKey.RemoveRowLimit)).toBeInTheDocument();
    expect(screen.getByText("project_id querybuilder.operatoreq 'X-PRJ-1'")).toBeInTheDocument();
  });

  test('lists the row limit a role keeps without Read, because removing the role deletes it', () => {
    renderDialog({ row: row({ filter: policyFilter }) });

    expect(screen.getByText(AnalyticsTableAccessI18nKey.RemoveRowLimit)).toBeInTheDocument();
  });

  test('lists no row limit for a role without one', () => {
    renderDialog();

    expect(screen.queryByText(AnalyticsTableAccessI18nKey.RemoveRowLimit)).toBeNull();
  });

  test('lists the column limit when the role has one', () => {
    renderDialog({ row: row({ columns: ['project_id', 'region'] }) });

    expect(screen.getByText(AnalyticsTableAccessI18nKey.ColumnAccess)).toBeInTheDocument();
    expect(screen.getByText('project_id, region')).toBeInTheDocument();
  });

  test('lists non-sensitive column access, and not All columns, which limits nothing', () => {
    const { unmount } = renderDialog({ row: row({ columns: { selector: ColumnSelector.NonSensitive } }) });

    expect(screen.getByText(AnalyticsTableAccessI18nKey.NonSensitiveColumns)).toBeInTheDocument();
    unmount();

    renderDialog({ row: row({ columns: { selector: ColumnSelector.All } }) });

    expect(screen.queryByText(AnalyticsTableAccessI18nKey.ColumnAccess)).toBeNull();
  });

  test('lists no column limit for a role without one', () => {
    renderDialog();

    expect(screen.queryByText(AnalyticsTableAccessI18nKey.ColumnAccess)).toBeNull();
  });

  test('lists no access for a role that has only a row policy', () => {
    renderDialog({
      row: row({
        marks: {
          get: PrivilegeMark.None,
          read: PrivilegeMark.None,
          write: PrivilegeMark.None,
          modify: PrivilegeMark.None,
        },
        filter: policyFilter,
      }),
    });

    expect(screen.queryByText(AnalyticsTableAccessI18nKey.RemoveAccess)).toBeNull();
  });

  test('removes the role, shows a success notification and closes when confirmed', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn().mockResolvedValue(AccessChangeOutcome.Done);
    const onClose = vi.fn();
    renderDialog({ onRemove, onClose });

    await user.click(screen.getByRole('button', { name: AnalyticsTableAccessI18nKey.RemoveRole }));

    expect(onRemove).toHaveBeenCalledExactlyOnceWith('team-x');
    expect(showNotification).toHaveBeenCalledWith(
      expect.objectContaining({ title: AnalyticsTableAccessI18nKey.RoleRemoved }),
    );
    expect(onClose).toHaveBeenCalledOnce();
  });

  test('closes without a success notification when the role was changed by someone else', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderDialog({ onRemove: vi.fn().mockResolvedValue(AccessChangeOutcome.Conflict), onClose });

    await user.click(screen.getByRole('button', { name: AnalyticsTableAccessI18nKey.RemoveRole }));

    await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(showNotification).not.toHaveBeenCalled();
  });

  test('stays open without a success notification when the removal fails', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onRemove = vi.fn().mockResolvedValue(AccessChangeOutcome.Failed);
    renderDialog({ onRemove, onClose });

    await user.click(screen.getByRole('button', { name: AnalyticsTableAccessI18nKey.RemoveRole }));

    expect(await screen.findByRole('button', { name: AnalyticsTableAccessI18nKey.RemoveRole })).toBeEnabled();
    expect(onRemove).toHaveBeenCalledOnce();
    expect(showNotification).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  test('changes nothing when cancelled', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    const onClose = vi.fn();
    renderDialog({ onRemove, onClose });

    await user.click(screen.getByRole('button', { name: /cancel/i }));

    expect(onRemove).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
});
