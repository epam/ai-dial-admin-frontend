'use client';

import { FC, useCallback, useMemo } from 'react';

import { SPEND_SPLITS, SPLIT_LABEL_KEY } from '@/src/components/Analytics/Usage/Packages/constants';
import { SpendSplit } from '@/src/components/Analytics/Usage/Packages/models';
import TabSelector from '@/src/components/Common/TabSelector/TabSelector';
import { useI18n } from '@/src/locales/client';

interface Props {
  split: SpendSplit;
  onChange: (split: SpendSplit) => void;
}

const isSpendSplit = (value: string): value is SpendSplit => Object.values<string>(SpendSplit).includes(value);

const PackagesSplitSwitcher: FC<Props> = ({ split, onChange }) => {
  const t = useI18n();
  const tabs = useMemo(() => SPEND_SPLITS.map((id) => ({ id, label: t(SPLIT_LABEL_KEY[id]) })), [t]);

  const onTabChange = useCallback(
    (next: string) => {
      if (isSpendSplit(next)) {
        onChange(next);
      }
    },
    [onChange],
  );

  return <TabSelector tabs={tabs} activeTab={split} onChange={onTabChange} />;
};

export default PackagesSplitSwitcher;
