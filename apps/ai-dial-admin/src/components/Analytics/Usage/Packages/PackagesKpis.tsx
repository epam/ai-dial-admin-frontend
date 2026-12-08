'use client';

import { FC, useMemo } from 'react';

import KpiCard from '@/src/components/Analytics/Usage/Kpi/KpiCard';
import { useKpiCardBasis } from '@/src/components/Analytics/Usage/Kpi/use-kpi-card-basis';
import { KpiCardModel } from '@/src/components/Analytics/Usage/models';
import { PackagesView, PartsLoading } from '@/src/components/Analytics/Usage/Packages/models';
import PackagesLoadingShimmer from '@/src/components/Analytics/Usage/Packages/PackagesLoadingShimmer';
import { SpendingLimitMode } from '@/src/models/system-properties';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';
import {
  formatGroupedMoney,
  formatGroupedNumber,
  formatMoney,
  formatPercent,
} from '@/src/components/Analytics/Usage/utils/format';
import { useI18n } from '@/src/locales/client';

interface Props {
  view: PackagesView;
  loading: PartsLoading;
}

interface LoadableCard {
  card: KpiCardModel;
  hasValue: boolean;
  isLoading: boolean;
}

const PLACEHOLDER_VALUE = '\u00a0';

const MODE_KEY: Record<SpendingLimitMode, AnalyticsPackagesI18nKey> = {
  [SpendingLimitMode.Enforce]: AnalyticsPackagesI18nKey.ModeEnforce,
  [SpendingLimitMode.Shadow]: AnalyticsPackagesI18nKey.ModeShadow,
  [SpendingLimitMode.Off]: AnalyticsPackagesI18nKey.ModeOff,
};

const toCard = (titleKey: string, money: number | null, footnote?: string, sparkline: number[] = []): KpiCardModel => ({
  titleKey,
  ...(money == null ? { value: null } : formatMoney(money)),
  footnote,
  sparkline,
  isRiseGood: false,
  deltaRatio: null,
  isNew: false,
});

const PackagesKpis: FC<Props> = ({ view, loading }) => {
  const t = useI18n();
  const { allocation, spend, refusal, limitMode, month } = view;

  const cards = useMemo((): LoadableCard[] => {
    const allocatedNote = allocation
      ? [
          ...(allocation.activeAllocated > 0
            ? [t(AnalyticsPackagesI18nKey.AllocatedActive, { value: formatGroupedMoney(allocation.activeAllocated) })]
            : []),
          ...(allocation.hasUnknownAllocation ? [t(AnalyticsPackagesI18nKey.AllocatedPartial)] : []),
        ].join('. ') || undefined
      : undefined;
    const refusalsNote =
      refusal && refusal.refusals > 0
        ? [
            t(AnalyticsPackagesI18nKey.RefusalsWho, {
              people: refusal.refusedPeople,
              apps: refusal.refusedApps,
              costObjects: refusal.refusedCostObjects,
              count: formatGroupedNumber(refusal.refusals),
            }),
            ...(refusal.trialRefusals > 0
              ? [t(AnalyticsPackagesI18nKey.RefusalsTrial, { count: formatGroupedNumber(refusal.trialRefusals) })]
              : []),
          ].join('. ')
        : undefined;
    const forecastNote =
      spend?.forecast != null && allocation && allocation.allocated > 0
        ? t(AnalyticsPackagesI18nKey.ForecastShare, { share: formatPercent(spend.forecast / allocation.allocated, 0) })
        : undefined;
    const hasForecast = month.isCurrent && (spend == null || spend.forecast != null);

    return [
      {
        card: {
          ...toCard(AnalyticsPackagesI18nKey.Allocated, allocation?.allocated ?? null, allocatedNote),
          hint: t(AnalyticsPackagesI18nKey.NoteAllocation),
        },
        hasValue: allocation != null,
        isLoading: loading.isAllocationLoading,
      },
      {
        card: toCard(
          month.isCurrent ? AnalyticsPackagesI18nKey.Spent : AnalyticsPackagesI18nKey.MonthTotal,
          spend?.spent ?? null,
          undefined,
          spend?.dailySpend,
        ),
        hasValue: spend != null,
        isLoading: loading.isSpendLoading,
      },
      ...(hasForecast
        ? [
            {
              card: toCard(AnalyticsPackagesI18nKey.Forecast, spend?.forecast ?? null, forecastNote, spend?.cumulative),
              hasValue: spend != null,
              isLoading: loading.isSpendLoading,
            },
          ]
        : []),
      {
        card: {
          ...toCard(AnalyticsPackagesI18nKey.Refusals, null, refusalsNote),
          value: refusal ? formatGroupedNumber(refusal.refusedPeople + refusal.refusedApps) : null,
          hint: [t(AnalyticsPackagesI18nKey.NoteRefusals), ...(limitMode ? [t(MODE_KEY[limitMode])] : [])].join(' '),
        },
        hasValue: refusal != null,
        isLoading: loading.isRefusalLoading,
      },
    ];
  }, [allocation, limitMode, loading, month.isCurrent, refusal, spend, t]);

  const { rowRef, cardBasis } = useKpiCardBasis(cards.length);

  return (
    <div ref={rowRef} className="flex shrink-0 flex-wrap gap-3">
      {cards.map(({ card, hasValue, isLoading }) => (
        <PackagesLoadingShimmer key={card.titleKey} isLoading={isLoading}>
          <KpiCard
            card={hasValue || !isLoading ? card : { ...card, value: PLACEHOLDER_VALUE, footnote: undefined }}
            className="min-w-[196px] grow"
            style={{ flexBasis: cardBasis }}
            isLoading={false}
            hasFailed={!hasValue && !isLoading}
          />
        </PackagesLoadingShimmer>
      ))}
    </div>
  );
};

export default PackagesKpis;
