'use client';

import { FC, useMemo } from 'react';

import ReactECharts from 'echarts-for-react';

import { BudgetMonth } from '@/src/components/Analytics/Usage/Packages/models';
import DashboardCard from '@/src/components/Analytics/Usage/Card/DashboardCard';
import PackagesChartLoading from '@/src/components/Analytics/Usage/Packages/PackagesChartLoading';
import { buildHitsChartOptions, HITS_CHART_HEIGHT } from '@/src/components/Analytics/Usage/Packages/hits-chart-options';
import { formatGroupedNumber } from '@/src/components/Analytics/Usage/utils/format';
import FieldCaveat from '@/src/components/Common/FieldCaveat/FieldCaveat';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';
import { useChartColors } from '@/src/hooks/use-chart-colors';
import { useI18n } from '@/src/locales/client';

interface Props {
  hits: number[] | null;
  month: BudgetMonth;
}

const PackagesLimitHits: FC<Props> = ({ hits, month }) => {
  const t = useI18n();
  const colors = useChartColors();
  const total = useMemo(() => (hits ?? []).reduce((sum, count) => sum + count, 0), [hits]);

  const options = useMemo(
    () =>
      buildHitsChartOptions(colors, hits ?? [], month, {
        count: (count) => t(AnalyticsPackagesI18nKey.HitsCount, { count }),
      }),
    [colors, hits, month, t],
  );

  return (
    <DashboardCard
      title={t(AnalyticsPackagesI18nKey.HitsTitle)}
      subtitle={t(AnalyticsPackagesI18nKey.HitsSubtitle)}
      titleActions={<FieldCaveat hint={t(AnalyticsPackagesI18nKey.NoteHits)} />}
      className="flex-[1_1_480px]"
    >
      {hits == null && <PackagesChartLoading height={HITS_CHART_HEIGHT} />}
      {hits != null && total === 0 && (
        <span className="dial-small-text text-secondary">{t(AnalyticsPackagesI18nKey.HitsNone)}</span>
      )}
      {total > 0 && (
        <>
          <span className="dial-small-text text-secondary">
            {t(AnalyticsPackagesI18nKey.HitsTotal, { count: formatGroupedNumber(total) })}
          </span>
          <div className="relative mt-3 flex-1" style={{ minHeight: HITS_CHART_HEIGHT }}>
            <div className="absolute inset-0">
              <ReactECharts
                option={options}
                style={{ height: '100%', width: '100%' }}
                opts={{ renderer: 'svg' }}
                notMerge
              />
            </div>
          </div>
        </>
      )}
    </DashboardCard>
  );
};

export default PackagesLimitHits;
