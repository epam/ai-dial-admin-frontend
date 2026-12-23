'use client';

import { FC, useCallback } from 'react';

import ColumnPanel from '@/src/components/Analytics/Tables/ColumnPanel';
import { ColumnPanelMode, KeyedEnrichments } from '@/src/components/Analytics/Tables/models';
import { useLiveColumnsForm } from '@/src/components/Analytics/Tables/use-live-columns-form';
import {
  isDropRestrictedColumn,
  isRenameRestricted,
  isScanMetadataColumn,
} from '@/src/components/Analytics/Tables/utils';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useNotification } from '@/src/context/NotificationContext';
import { useI18n } from '@/src/locales/client';
import { AnalyticsTable, AnalyticsTableColumn, TableStatus } from '@/src/models/analytics/table';
import { getSuccessNotification } from '@/src/utils/notification';

interface Props {
  table: AnalyticsTable;
  live: ReturnType<typeof useLiveColumnsForm>;
  keyedEnrichments: KeyedEnrichments;
  canModify: boolean;
  canChangeSensitive: boolean;
}

const TableColumnPanel: FC<Props> = ({ table, live, keyedEnrichments, canModify, canChangeSensitive }) => {
  const t = useI18n();
  const { showNotification } = useNotification();
  const { panel, columns } = live;

  const selectedId = panel?.mode === ColumnPanelMode.Details ? panel.id : null;
  const selectedColumn = selectedId ? columns.find((column) => column.source_name === selectedId) : undefined;

  const onAddColumn = useCallback(
    (column: AnalyticsTableColumn) => {
      live.addColumn(column);
      showNotification(
        getSuccessNotification(t(AnalyticsTablesI18nKey.ColumnAdded), t(AnalyticsTablesI18nKey.ColumnAddedDescription)),
      );
    },
    [live, showNotification, t],
  );

  const isPanelOpen =
    canModify &&
    table.status === TableStatus.Active &&
    (panel?.mode === ColumnPanelMode.Add || Boolean(selectedColumn));
  if (!isPanelOpen) return null;

  return (
    <ColumnPanel
      key={panel?.mode === ColumnPanelMode.Details ? panel.id : ColumnPanelMode.Add}
      mode={panel?.mode ?? ColumnPanelMode.Add}
      column={selectedColumn}
      existing={live.getTakenNames(selectedId ?? undefined)}
      isNameLocked={selectedColumn ? isRenameRestricted(table, selectedColumn, keyedEnrichments) : false}
      keyedByEnrichment={selectedColumn ? keyedEnrichments[selectedColumn.source_name] : undefined}
      isSensitiveDisabled={selectedColumn ? isScanMetadataColumn(table, selectedColumn) : false}
      isSensitiveLocked={!canChangeSensitive}
      canDelete={selectedColumn ? !isDropRestrictedColumn(table, selectedColumn, keyedEnrichments) : false}
      onAdd={onAddColumn}
      onApply={(values) => selectedId && live.editColumn(selectedId, values)}
      onDelete={() => selectedId && live.deleteColumn(selectedId)}
      onClose={live.closePanel}
    />
  );
};

export default TableColumnPanel;
