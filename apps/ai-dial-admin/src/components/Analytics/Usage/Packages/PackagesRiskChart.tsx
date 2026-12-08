'use client';

import { FC, useMemo } from 'react';

import ReactECharts from 'echarts-for-react';

import { BudgetMonth, HolderPoint, RiskLevel } from '@/src/components/Analytics/Usage/Packages/models';
import DashboardCard from '@/src/components/Analytics/Usage/Card/DashboardCard';
import PackagesChartLoading from '@/src/components/Analytics/Usage/Packages/PackagesChartLoading';
import ChartLegend from '@/src/components/Analytics/Usage/Charts/ChartLegend';
import {
  buildRiskChartOptions,
  getNextPoint,
  getRiskColor,
  getShortPoints,
  RISK_CHART_HEIGHT,
} from '@/src/components/Analytics/Usage/Packages/risk-chart-options';
import { formatMonthDay } from '@/src/components/Analytics/Usage/Packages/utils';
import { usePackageName } from '@/src/components/Analytics/Usage/Packages/use-package-name';
import FieldCaveat from '@/src/components/Common/FieldCaveat/FieldCaveat';
import { AnalyticsPackagesI18nKey } from '@/src/constants/i18n';
import { useChartColors } from '@/src/hooks/use-chart-colors';
import { useI18n } from '@/src/locales/client';

interface Props {
  points: HolderPoint[] | null;
  month: BudgetMonth;
  todayDay: number | null;
}

const SHORT_RISKS = [RiskLevel.Out, RiskLevel.Ahead];

const RISK_LABEL_KEY: Record<RiskLevel, AnalyticsPackagesI18nKey> = {
  [RiskLevel.Out]: AnalyticsPackagesI18nKey.RiskOut,
  [RiskLevel.Ahead]: AnalyticsPackagesI18nKey.RiskAhead,
  [RiskLevel.Room]: AnalyticsPackagesI18nKey.RiskRoom,
};

const NO_POINTS: HolderPoint[] = [];

const PackagesRiskChart: FC<Props> = ({ points, month, todayDay }) => {
  const t = useI18n();
  const colors = useChartColors();
  const nameOf = usePackageName();

  const shown = points ?? NO_POINTS;
  const shortCount = useMemo(() => getShortPoints(shown).length, [shown]);
  const nextPoint = useMemo(() => getNextPoint(shown), [shown]);

  const options = useMemo(
    () =>
      buildRiskChartOptions(colors, shown, month, todayDay, {
        axis: t(AnalyticsPackagesI18nKey.RiskAxisDay),
        today: t(AnalyticsPackagesI18nKey.RiskToday),
        budget: t(AnalyticsPackagesI18nKey.PointBudget),
        limit: t(AnalyticsPackagesI18nKey.PointLimit),
        spent: t(AnalyticsPackagesI18nKey.PointSpent),
        forecast: t(AnalyticsPackagesI18nKey.PointForecast),
        ranOut: t(AnalyticsPackagesI18nKey.RiskOut),
        runsOut: t(AnalyticsPackagesI18nKey.PointRunsOut),
        filterShare: t(AnalyticsPackagesI18nKey.PointFilterShare),
        packageName: nameOf,
      }),
    [colors, month, nameOf, shown, t, todayDay],
  );

  const legend = SHORT_RISKS.map((risk) => ({
    id: risk,
    label: t(RISK_LABEL_KEY[risk]),
    value: String(shown.filter((point) => point.risk === risk).length),
    color: getRiskColor(colors, risk),
  }));

  return (
    <DashboardCard
      title={t(AnalyticsPackagesI18nKey.RiskTitle)}
      subtitle={t(AnalyticsPackagesI18nKey.RiskSubtitle)}
      titleActions={<FieldCaveat hint={t(AnalyticsPackagesI18nKey.NoteRisk)} />}
      className="flex-[1_1_480px]"
    >
      {points == null && <PackagesChartLoading height={RISK_CHART_HEIGHT} />}
      {points != null && shortCount === 0 && (
        <span className="dial-small-text text-secondary">{t(AnalyticsPackagesI18nKey.RiskNone)}</span>
      )}
      {nextPoint && (
        <span className="dial-small-text text-secondary">
          {t(AnalyticsPackagesI18nKey.RiskNext, {
            name: nextPoint.name,
            date: formatMonthDay(month, nextPoint.runOutDay ?? 0),
          })}
        </span>
      )}
      {shortCount > 0 && (
        <>
          <div className="relative mt-3 flex-1" style={{ minHeight: RISK_CHART_HEIGHT }}>
            <div className="absolute inset-0">
              <ReactECharts
                option={options}
                style={{ height: '100%', width: '100%' }}
                opts={{ renderer: 'svg' }}
                notMerge
              />
            </div>
          </div>
          <ChartLegend entries={legend} className="mt-3" />
        </>
      )}
    </DashboardCard>
  );
};

export default PackagesRiskChart;
