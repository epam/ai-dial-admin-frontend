'use client';

import { FC } from 'react';

import { CaptionText, GhostButton, Input, Label, LiveRegion } from '@epam/ai-dial-ui-kit';
import { IconPlus } from '@tabler/icons-react';

import ReorderableItem from '@/src/components/Analytics/Tables/ReorderableItem';
import { useAnnouncement } from '@/src/components/Analytics/Tables/use-announcement';
import { useEnumEntries } from '@/src/components/Analytics/Tables/use-enum-entries';
import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';

const ENUM_VALUE_DRAG_TYPE = 'enum-value';

interface Props {
  enumEntries: ReturnType<typeof useEnumEntries>;
  errors: (string | undefined)[];
}

const EnumValuesList: FC<Props> = ({ enumEntries, errors }) => {
  const t = useI18n();
  const [announcement, setAnnouncement] = useAnnouncement();
  const { entries, findItem, moveItem, changeEntry, removeEntry, addEntry } = enumEntries;

  const onKeyboardMove = (position: number) =>
    setAnnouncement(t(AnalyticsTablesI18nKey.ValueMoved, { position, count: entries.length }));

  return (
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
            error={errors[index]}
            invalid={Boolean(errors[index])}
            onChange={(value) => changeEntry(entry.id, value ?? '')}
          />
          <div className="flex h-10 items-center">
            <RemoveButton disabled={entries.length === 1} onClick={() => removeEntry(entry.id)} />
          </div>
        </ReorderableItem>
      ))}
      <CaptionText text={t(AnalyticsTablesI18nKey.EnumValuesOrderHint)} />
      <div>
        <GhostButton
          label={t(AnalyticsTablesI18nKey.EnumValuesAdd)}
          iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
          onClick={addEntry}
        />
      </div>
      <LiveRegion visuallyHidden>{announcement}</LiveRegion>
    </div>
  );
};

export default EnumValuesList;
