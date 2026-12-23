'use client';

import { FC, useCallback, useMemo, useState } from 'react';

import { Button, ButtonVariant, CaptionText, GhostButton, Input, Label, LiveRegion } from '@epam/ai-dial-ui-kit';
import { IconPlus } from '@tabler/icons-react';

import ReorderableItem from '@/src/components/Analytics/Tables/ReorderableItem';
import { nextColumnId } from '@/src/components/Analytics/Tables/utils';
import { useAnnouncement } from '@/src/components/Analytics/Tables/use-announcement';
import Drawer from '@/src/components/Common/Drawer/Drawer';
import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { AnalyticsTablesI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { getAnalyticsEnumValueError } from '@/src/utils/validation/analytics-table-error';

const ENUM_VALUE_DRAG_TYPE = 'enum-value';

interface Entry {
  id: string;
  value: string;
}

interface Props {
  values: string[];
  onApply: (values: string[]) => void;
  onClose: () => void;
}

const toEntries = (values: string[]): Entry[] =>
  (values.length > 0 ? values : ['']).map((value) => ({ id: nextColumnId(), value }));

const EnumValuesPanel: FC<Props> = ({ values, onApply, onClose }) => {
  const t = useI18n();
  const [entries, setEntries] = useState<Entry[]>(() => toEntries(values));
  const [announcement, setAnnouncement] = useAnnouncement();

  const entryErrors = useMemo(
    () =>
      entries.map((entry) => {
        if (!entry.value.trim()) return t(AnalyticsTablesI18nKey.EnumValueBlank);
        return getAnalyticsEnumValueError(entry.value, t)?.text;
      }),
    [entries, t],
  );
  const hasEntryError = entryErrors.some(Boolean);

  const findItem = useCallback((id: string) => entries.findIndex((entry) => entry.id === id), [entries]);

  const moveItem = useCallback((id: string, atIndex: number) => {
    setEntries((prev) => {
      const index = prev.findIndex((entry) => entry.id === id);
      if (index < 0) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(atIndex, 0, moved);
      return next;
    });
  }, []);

  const onKeyboardMove = (position: number) =>
    setAnnouncement(t(AnalyticsTablesI18nKey.ValueMoved, { position, count: entries.length }));

  const onChangeEntry = (id: string, value: string) =>
    setEntries((prev) => prev.map((entry) => (entry.id === id ? { ...entry, value } : entry)));

  const onRemoveEntry = (id: string) => setEntries((prev) => prev.filter((entry) => entry.id !== id));

  const onAddEntry = () => setEntries((prev) => [...prev, ...toEntries([''])]);

  const onApplyEntries = () => onApply(entries.map((entry) => entry.value));

  const title = t(AnalyticsTablesI18nKey.EnumValuesPanelTitle);

  return (
    <Drawer
      isOpen
      ariaLabel={title}
      header={title}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-3">
          <Button variant={ButtonVariant.Neutral} label={t(ButtonsI18nKey.Cancel)} onClick={onClose} />
          <Button
            variant={ButtonVariant.Primary}
            label={t(ButtonsI18nKey.Apply)}
            disabled={hasEntryError}
            onClick={onApplyEntries}
          />
        </div>
      }
    >
      <div className="flex flex-col gap-2">
        <Label label={t(AnalyticsTablesI18nKey.ValueColumn)} required />
        {entries.map((entry, index) => (
          <ReorderableItem
            key={entry.id}
            id={entry.id}
            itemType={ENUM_VALUE_DRAG_TYPE}
            count={entries.length}
            handleLabel={t(AnalyticsTablesI18nKey.ReorderValue)}
            className="flex items-start gap-2"
            handleClassName="h-10 w-6 justify-center"
            findItem={findItem}
            moveItem={moveItem}
            onKeyboardMove={onKeyboardMove}
          >
            <Input
              id={`enum-value-${entry.id}`}
              aria-label={t(AnalyticsTablesI18nKey.ValueColumn)}
              containerClassName="flex-1"
              placeholder={t(AnalyticsTablesI18nKey.EnumValuePlaceholder)}
              value={entry.value}
              error={entryErrors[index]}
              invalid={Boolean(entryErrors[index])}
              onChange={(value) => onChangeEntry(entry.id, value ?? '')}
            />
            <div className="flex h-10 items-center">
              <RemoveButton disabled={entries.length === 1} onClick={() => onRemoveEntry(entry.id)} />
            </div>
          </ReorderableItem>
        ))}
        <CaptionText text={t(AnalyticsTablesI18nKey.EnumValuesOrderHint)} />
        <div>
          <GhostButton
            label={t(AnalyticsTablesI18nKey.EnumValuesAdd)}
            iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
            onClick={onAddEntry}
          />
        </div>
        <LiveRegion visuallyHidden>{announcement}</LiveRegion>
      </div>
    </Drawer>
  );
};

export default EnumValuesPanel;
