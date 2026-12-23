import { useCallback, useMemo, useState } from 'react';

import { ColumnPanelMode, ColumnPanelState, LiveColumnEntry } from '@/src/components/Analytics/Tables/models';
import { buildLivePatch, withEditValues } from '@/src/components/Analytics/Tables/utils';
import { AnalyticsTableColumn } from '@/src/models/analytics/table';
import { ColumnEditValues, ExistingColumnNames } from '@/src/models/analytics/tables-ui';

const NO_COLUMNS: AnalyticsTableColumn[] = [];

const seedEntries = (columns: AnalyticsTableColumn[]): LiveColumnEntry[] =>
  columns.map((column) => ({ stored: column, column, isDeleted: false }));

export const useLiveColumnsForm = (storedColumns: AnalyticsTableColumn[] | undefined) => {
  const stored = storedColumns ?? NO_COLUMNS;
  const [seededFrom, setSeededFrom] = useState(stored);
  const [entries, setEntries] = useState<LiveColumnEntry[]>(() => seedEntries(stored));
  const [panel, setPanel] = useState<ColumnPanelState | null>(null);

  if (seededFrom !== stored) {
    setSeededFrom(stored);
    setEntries(seedEntries(stored));
    setPanel(null);
  }

  const columns = useMemo(() => entries.filter((entry) => !entry.isDeleted).map((entry) => entry.column), [entries]);
  const patch = useMemo(() => buildLivePatch(entries), [entries]);

  const getTakenNames = useCallback(
    (excludedId?: string): ExistingColumnNames => {
      const others = entries.filter((entry) => entry.column.source_name !== excludedId);
      return {
        sourceNames: others.map((entry) => entry.column.source_name),
        names: others.map((entry) => entry.column.name),
      };
    },
    [entries],
  );

  const openAddPanel = useCallback(() => setPanel({ mode: ColumnPanelMode.Add }), []);
  const openDetailsPanel = useCallback((id: string) => setPanel({ mode: ColumnPanelMode.Details, id }), []);
  const closePanel = useCallback(() => setPanel(null), []);

  const addColumn = useCallback((column: AnalyticsTableColumn) => {
    setEntries((prev) => [...prev, { stored: null, column, isDeleted: false }]);
    setPanel(null);
  }, []);

  const editColumn = useCallback((id: string, values: ColumnEditValues) => {
    setEntries((prev) =>
      prev.map((entry) => {
        if (entry.column.source_name !== id) return entry;
        const edited = withEditValues(entry.column, values);
        return { ...entry, column: entry.stored ? edited : { ...edited, source_name: edited.name } };
      }),
    );
    setPanel(null);
  }, []);

  const deleteColumn = useCallback((id: string) => {
    setEntries((prev) =>
      prev.flatMap((entry) => {
        if (entry.column.source_name !== id) return [entry];
        return entry.stored ? [{ ...entry, isDeleted: true }] : [];
      }),
    );
    setPanel(null);
  }, []);

  const reset = useCallback(() => {
    setEntries(seedEntries(stored));
    setPanel(null);
  }, [stored]);

  return {
    columns,
    panel,
    openAddPanel,
    openDetailsPanel,
    closePanel,
    patch,
    isChanged: patch !== null,
    getTakenNames,
    addColumn,
    editColumn,
    deleteColumn,
    reset,
  };
};
