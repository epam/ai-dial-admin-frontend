'use client';

import { FC, useMemo } from 'react';

import ReactECharts from 'echarts-for-react';

import DashboardCard from '@/src/components/Analytics/Usage/Card/DashboardCard';
import PackagesChartLoading from '@/src/components/Analytics/Usage/Packages/PackagesChartLoading';
import { LimitUseBand, LimitUseBucket } from '@/src/components/Analytics/Usage/Packages/models';
import { buildLimitUseOptions } from '@/src/components/Analytics/Usage/Packages/spread-chart-options';
import FieldCaveat from '@/src/components/Common/FieldCaveat/FieldCaveat';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';
import { useChartColors } from '@/src/hooks/use-chart-colors';
import { useI18n } from '@/src/locales/client';

interface Props {
  buckets: LimitUseBucket[] | null;
}

const CHART_HEIGHT = 220;

const BAND_LABEL_KEY: Record<LimitUseBand, AnalyticsPackagesI18nKey> = {
  [LimitUseBand.Under25]: AnalyticsPackagesI18nKey.BandUnder25,
  [LimitUseBand.Under50]: AnalyticsPackagesI18nKey.BandUnder50,
  [LimitUseBand.Under75]: AnalyticsPackagesI18nKey.BandUnder75,
  [LimitUseBand.Under100]: AnalyticsPackagesI18nKey.BandUnder100,
  [LimitUseBand.Over100]: AnalyticsPackagesI18nKey.BandOver100,
};

const PackagesLimitUse: FC<Props> = ({ buckets }) => {
  const t = useI18n();
  const colors = useChartColors();

  const options = useMemo(
    () =>
      buildLimitUseOptions(colors, buckets ?? [], {
        bandName: (band) => t(BAND_LABEL_KEY[band]),
        count: (count) => t(AnalyticsPackagesI18nKey.BandCount, { count }),
      }),
    [buckets, colors, t],
  );

  return (
    <DashboardCard
      title={t(AnalyticsPackagesI18nKey.LimitUseTitle)}
      subtitle={t(AnalyticsPackagesI18nKey.LimitUseSubtitle)}
      titleActions={<FieldCaveat hint={t(AnalyticsPackagesI18nKey.NoteLimitUse)} />}
      className="flex-[1_1_480px]"
    >
      {buckets == null ? (
        <PackagesChartLoading height={CHART_HEIGHT} />
      ) : (
        <div className="relative flex-1" style={{ minHeight: CHART_HEIGHT }}>
          <div className="absolute inset-0">
            <ReactECharts
              option={options}
              style={{ height: '100%', width: '100%' }}
              opts={{ renderer: 'svg' }}
              notMerge
            />
          </div>
        </div>
      )}
    </DashboardCard>
  );
};

export default PackagesLimitUse;
