'use client';

import { FC, useCallback, useState } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

import { GhostButton, LiveRegion } from '@epam/ai-dial-ui-kit';

import DraftColumnRow from '@/src/components/Analytics/Tables/DraftColumnRow';
import DraftColumnsHeader from '@/src/components/Analytics/Tables/DraftColumnsHeader';
import EnumValuesPanel from '@/src/components/Analytics/Tables/EnumValuesPanel';
import { createColumnRow } from '@/src/components/Analytics/Tables/utils';
import { useAnnouncement } from '@/src/components/Analytics/Tables/use-announcement';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { ColumnRow, ColumnRowError } from '@/src/models/analytics/tables-ui';

interface Props {
  rows: ColumnRow[];
  onChange: (rows: ColumnRow[]) => void;
  errors?: ColumnRowError[];
}

const DraftColumnRowsEditor: FC<Props> = ({ rows, onChange, errors }) => {
  const t = useI18n();
  const [valuesRowId, setValuesRowId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useAnnouncement();

  const valuesRow = rows.find((row) => row.id === valuesRowId);

  const update = (id: string, patch: Partial<ColumnRow>) =>
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));

  const findItem = useCallback((id: string) => rows.findIndex((row) => row.id === id), [rows]);

  const moveItem = useCallback(
    (id: string, atIndex: number) => {
      const index = rows.findIndex((row) => row.id === id);
      if (index < 0) return;
      const next = [...rows];
      const [moved] = next.splice(index, 1);
      next.splice(atIndex, 0, moved);
      onChange(next);
    },
    [onChange, rows],
  );

  const onKeyboardMove = (position: number) =>
    setAnnouncement(t(AnalyticsTablesI18nKey.ColumnMoved, { position, count: rows.length }));

  const onApplyValues = (values: string[]) => {
    if (valuesRow) update(valuesRow.id, { enum_values: values });
    setValuesRowId(null);
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="flex flex-col gap-2">
        <DraftColumnsHeader />
        {rows.map((row, index) => (
          <DraftColumnRow
            key={row.id}
            row={row}
            count={rows.length}
            error={errors?.[index]}
            isRemovable={rows.length > 1}
            findItem={findItem}
            moveItem={moveItem}
            onKeyboardMove={onKeyboardMove}
            onChange={(patch) => update(row.id, patch)}
            onRemove={() => onChange(rows.filter((r) => r.id !== row.id))}
            onOpenValues={() => setValuesRowId(row.id)}
          />
        ))}
        <div>
          <GhostButton
            label={t(AnalyticsTablesI18nKey.AddColumn)}
            onClick={() => onChange([...rows, createColumnRow()])}
          />
        </div>
        <LiveRegion visuallyHidden>{announcement}</LiveRegion>
      </div>
      {valuesRow && (
        <EnumValuesPanel values={valuesRow.enum_values} onApply={onApplyValues} onClose={() => setValuesRowId(null)} />
      )}
    </DndProvider>
  );
};

export default DraftColumnRowsEditor;
