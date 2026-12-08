'use client';

import { FC, useMemo } from 'react';

import KpiCard from '@/src/components/Analytics/Usage/Kpi/KpiCard';
import { useKpiCardBasis } from '@/src/components/Analytics/Usage/Kpi/use-kpi-card-basis';
import { KpiCardModel } from '@/src/components/Analytics/Usage/models';
import { PackagesView, PartsLoading } from '@/src/components/Analytics/Usage/Packages/models';
import PackagesLoadingShimmer from '@/src/components/Analytics/Usage/Packages/PackagesLoadingShimmer';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';
import { formatMoney } from '@/src/components/Analytics/Usage/utils/format';
import { getChangeRatio } from '@/src/components/Analytics/Usage/Packages/utils';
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

const toCard = (
  titleKey: string,
  money: number | null,
  sparkline: number[] = [],
  deltaRatio: number | null = null,
  footnote?: string,
): KpiCardModel => ({
  titleKey,
  ...(money == null ? { value: null } : formatMoney(money)),
  footnote: deltaRatio == null ? undefined : footnote,
  sparkline,
  isRiseGood: false,
  deltaRatio,
  isNew: false,
});

const change = (current: number | null | undefined, previous: number | undefined): number | null =>
  current == null || previous == null ? null : getChangeRatio(current, previous);

const PackagesKpis: FC<Props> = ({ view, loading }) => {
  const t = useI18n();
  const { spend, yearSpend, previousMonth, previousYear, month, year } = view;

  const cards = useMemo((): LoadableCard[] => {
    const hasForecast = month.isCurrent && (spend == null || spend.forecast != null);
    const hasYearForecast = year.isCurrent && (yearSpend == null || yearSpend.forecast != null);

    return [
      {
        card: toCard(
          month.isCurrent ? AnalyticsPackagesI18nKey.Spent : AnalyticsPackagesI18nKey.MonthTotal,
          spend?.spent ?? null,
          spend?.dailySpend,
          change(spend?.spent, month.isCurrent ? previousMonth?.toDate : previousMonth?.total),
          t(month.isCurrent ? AnalyticsPackagesI18nKey.VsMonthToDate : AnalyticsPackagesI18nKey.VsMonth),
        ),
        hasValue: spend != null,
        isLoading: loading.isSpendLoading,
      },
      ...(hasForecast
        ? [
            {
              card: toCard(
                AnalyticsPackagesI18nKey.Forecast,
                spend?.forecast ?? null,
                spend?.cumulative,
                change(spend?.forecast, previousMonth?.total),
                t(AnalyticsPackagesI18nKey.VsMonth),
              ),
              hasValue: spend != null,
              isLoading: loading.isSpendLoading,
            },
          ]
        : []),
      {
        card: {
          ...toCard(
            AnalyticsPackagesI18nKey.YearSpent,
            yearSpend?.spent ?? null,
            yearSpend?.monthlySpend,
            change(yearSpend?.spent, year.isCurrent ? previousYear?.toDate : previousYear?.total),
            t(year.isCurrent ? AnalyticsPackagesI18nKey.VsYearToDate : AnalyticsPackagesI18nKey.VsYear),
          ),
          title: t(AnalyticsPackagesI18nKey.YearSpent, { year: year.label }),
        },
        hasValue: yearSpend != null,
        isLoading: loading.isYearLoading,
      },
      ...(hasYearForecast
        ? [
            {
              card: {
                ...toCard(
                  AnalyticsPackagesI18nKey.YearForecast,
                  yearSpend?.forecast ?? null,
                  yearSpend?.cumulative,
                  change(yearSpend?.forecast, previousYear?.total),
                  t(AnalyticsPackagesI18nKey.VsYear),
                ),
                title: t(AnalyticsPackagesI18nKey.YearForecast, { year: year.label }),
                hint: t(AnalyticsPackagesI18nKey.NoteYearForecast),
              },
              hasValue: yearSpend != null,
              isLoading: loading.isYearLoading,
            },
          ]
        : []),
    ];
  }, [loading, month.isCurrent, previousMonth, previousYear, spend, t, year, yearSpend]);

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
