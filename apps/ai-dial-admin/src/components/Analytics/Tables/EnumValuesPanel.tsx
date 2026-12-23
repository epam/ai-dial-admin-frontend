'use client';

import { FC, useMemo } from 'react';

import { Button, ButtonVariant } from '@epam/ai-dial-ui-kit';

import EnumValuesList from '@/src/components/Analytics/Tables/EnumValuesList';
import { useEnumEntries } from '@/src/components/Analytics/Tables/use-enum-entries';
import { getEnumEntryErrors } from '@/src/components/Analytics/Tables/utils';
import Drawer from '@/src/components/Common/Drawer/Drawer';
import { AnalyticsTablesI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  values: string[];
  onApply: (values: string[]) => void;
  onClose: () => void;
}

const EnumValuesPanel: FC<Props> = ({ values, onApply, onClose }) => {
  const t = useI18n();
  const enumEntries = useEnumEntries(values);

  const entryErrors = useMemo(() => getEnumEntryErrors(enumEntries.values, t), [enumEntries.values, t]);
  const hasEntryError = entryErrors.some(Boolean);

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
            onClick={() => onApply(enumEntries.values)}
          />
        </div>
      }
    >
      <EnumValuesList enumEntries={enumEntries} errors={entryErrors} />
    </Drawer>
  );
};

export default EnumValuesPanel;
