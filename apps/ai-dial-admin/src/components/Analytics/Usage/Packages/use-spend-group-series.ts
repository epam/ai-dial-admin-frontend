'use client';

import { useMemo } from 'react';

import {
  CONSUMER_LABEL_KEY,
  COST_GROUP,
  HARNESS_LABEL_KEY,
  REST_GROUP,
} from '@/src/components/Analytics/Usage/Packages/constants';
import {
  ConsumerKind,
  Harness,
  SpendGroup,
  SpendGroupSeries,
  SpendSplit,
} from '@/src/components/Analytics/Usage/Packages/models';
import { getSliceColor } from '@/src/components/Analytics/Usage/utils/chart-options';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';
import { useChartColors } from '@/src/hooks/use-chart-colors';
import { useI18n } from '@/src/locales/client';

const isConsumerKind = (value: string): value is ConsumerKind => Object.values<string>(ConsumerKind).includes(value);
const isHarness = (value: string): value is Harness => Object.values<string>(Harness).includes(value);

const getLabelKey = (split: SpendSplit, id: string): AnalyticsPackagesI18nKey | null => {
  if (id === REST_GROUP) {
    return AnalyticsPackagesI18nKey.SplitRest;
  }
  if (split === SpendSplit.Cost && id === COST_GROUP) {
    return AnalyticsPackagesI18nKey.SplitCost;
  }
  if (split === SpendSplit.Kind && isConsumerKind(id)) {
    return CONSUMER_LABEL_KEY[id];
  }
  if (split === SpendSplit.Harness && isHarness(id)) {
    return HARNESS_LABEL_KEY[id];
  }
  return null;
};

export const useSpendGroupSeries = (groups: SpendGroup[] | null, split: SpendSplit): SpendGroupSeries[] | null => {
  const t = useI18n();
  const colors = useChartColors();

  return useMemo(
    () =>
      groups?.map((group, index) => {
        const labelKey = getLabelKey(split, group.id);
        return {
          ...group,
          label: labelKey == null ? group.id : t(labelKey),
          color: split === SpendSplit.Cost ? colors.accent : getSliceColor(colors, index + 1, false),
        };
      }) ?? null,
    [colors, groups, split, t],
  );
};
