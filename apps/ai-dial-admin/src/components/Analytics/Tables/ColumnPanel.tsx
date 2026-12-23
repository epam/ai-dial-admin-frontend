'use client';

import { FC, useMemo, useRef, useEffect, useState } from 'react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

import { Button, ButtonAppearance, ButtonVariant, CloseButton } from '@epam/ai-dial-ui-kit';

import ColumnPanelForm from '@/src/components/Analytics/Tables/ColumnPanelForm';
import { ColumnPanelMode } from '@/src/components/Analytics/Tables/models';
import { useEnumEntries } from '@/src/components/Analytics/Tables/use-enum-entries';
import {
  buildColumnEditPatch,
  columnToRow,
  createColumnRow,
  getColumnEditErrors,
  getColumnRowErrors,
  getEnumEntryErrors,
  hasColumnRowErrors,
  isNullableLockedType,
  toTableColumns,
} from '@/src/components/Analytics/Tables/utils';
import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { AnalyticsTablesI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { AnalyticsTableColumn } from '@/src/models/analytics/table';
import { ColumnEditValues, ColumnRow, ExistingColumnNames } from '@/src/models/analytics/tables-ui';

interface Props {
  mode: ColumnPanelMode;
  column?: AnalyticsTableColumn;
  existing: ExistingColumnNames;
  isNameLocked?: boolean;
  keyedByEnrichment?: string;
  isSensitiveDisabled?: boolean;
  isSensitiveLocked?: boolean;
  canDelete?: boolean;
  onAdd: (column: AnalyticsTableColumn) => void;
  onApply: (values: ColumnEditValues) => void;
  onDelete: () => void;
  onClose: () => void;
}

const ColumnPanel: FC<Props> = ({
  mode,
  column,
  existing,
  isNameLocked = false,
  keyedByEnrichment,
  isSensitiveDisabled = false,
  isSensitiveLocked = false,
  canDelete = false,
  onAdd,
  onApply,
  onDelete,
  onClose,
}) => {
  const t = useI18n();
  const isAdd = mode === ColumnPanelMode.Add;
  const [row, setRow] = useState<ColumnRow>(() => (column && !isAdd ? columnToRow(column) : createColumnRow()));
  const enumEntries = useEnumEntries(isAdd ? [''] : []);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    panelRef.current?.querySelector<HTMLElement>('input, textarea')?.focus();
  }, []);

  const isEnum = row.type === AnalyticsFieldType.Enum;
  const draftRow = useMemo<ColumnRow>(
    () => (isAdd && isEnum ? { ...row, enum_values: enumEntries.values } : row),
    [isAdd, isEnum, row, enumEntries.values],
  );
  const enumErrors = useMemo(
    () => (isAdd && isEnum ? getEnumEntryErrors(enumEntries.values, t) : []),
    [isAdd, isEnum, enumEntries.values, t],
  );

  const rowErrors = useMemo(() => {
    if (isAdd) return getColumnRowErrors([draftRow], existing, t)[0];
    return column ? getColumnEditErrors(draftRow, column, existing.names, t) : {};
  }, [isAdd, draftRow, existing, column, t]);

  const hasErrors = hasColumnRowErrors([rowErrors]) || enumErrors.some(Boolean);

  const addedColumn = useMemo(
    () => (isAdd && row.name.trim() && !hasErrors ? (toTableColumns([draftRow])[0] ?? null) : null),
    [isAdd, row.name, hasErrors, draftRow],
  );

  const editValues: ColumnEditValues = {
    name: row.name,
    display_name: row.display_name,
    tag: row.tag,
    description: row.description,
    sensitive: row.sensitive,
  };
  const isEdited =
    !isAdd && column && !hasErrors && row.name.trim() && buildColumnEditPatch(column, editValues) !== null;
  const canSubmit = isAdd ? addedColumn !== null : Boolean(isEdited);

  const onChange = (patch: Partial<ColumnRow>) => setRow((prev) => ({ ...prev, ...patch }));

  const onTypeChange = (type: AnalyticsFieldType) => {
    if (type === AnalyticsFieldType.Enum) enumEntries.reset(['']);
    onChange({
      type,
      ...(isNullableLockedType(type) ? { nullable: false } : {}),
      ...(type !== AnalyticsFieldType.Array ? { element_type: '' } : {}),
      ...(type !== AnalyticsFieldType.Enum ? { enum_values: [] } : {}),
    });
  };

  const onSubmit = () => {
    if (isAdd && addedColumn) onAdd(addedColumn);
    else if (!isAdd && isEdited) onApply(editValues);
  };

  const title = t(isAdd ? AnalyticsTablesI18nKey.AddColumnTitle : AnalyticsTablesI18nKey.ColumnDetailsTitle);

  return (
    <div
      ref={panelRef}
      role="region"
      aria-label={title}
      className="flex min-h-0 shrink-0 flex-col rounded-tl-xl bg-layer-raised-subtle p-6 shadow-md lg:w-[480px]"
    >
      <div className="mb-6 flex items-center justify-between">
        <h2 className="dial-h3-text text-primary">{title}</h2>
        <CloseButton onClose={onClose} />
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <DndProvider backend={HTML5Backend}>
          <ColumnPanelForm
            mode={mode}
            row={row}
            errors={rowErrors}
            enumEntries={enumEntries}
            enumErrors={enumErrors}
            isNameLocked={isNameLocked}
            keyedByEnrichment={keyedByEnrichment}
            isSensitiveDisabled={isSensitiveDisabled}
            isSensitiveLocked={isSensitiveLocked}
            onChange={onChange}
            onTypeChange={onTypeChange}
          />
        </DndProvider>
      </div>
      <div className="mt-6 flex items-center justify-between gap-3">
        <div>
          {!isAdd && canDelete && (
            <RemoveButton label={t(ButtonsI18nKey.Delete)} appearance={ButtonAppearance.Ghost} onClick={onDelete} />
          )}
        </div>
        <div className="flex gap-3">
          <Button
            variant={ButtonVariant.Primary}
            appearance={ButtonAppearance.Ghost}
            label={t(ButtonsI18nKey.Cancel)}
            onClick={onClose}
          />
          <Button
            variant={ButtonVariant.Primary}
            label={t(isAdd ? ButtonsI18nKey.Add : ButtonsI18nKey.Apply)}
            disabled={!canSubmit}
            onClick={onSubmit}
          />
        </div>
      </div>
    </div>
  );
};

export default ColumnPanel;
