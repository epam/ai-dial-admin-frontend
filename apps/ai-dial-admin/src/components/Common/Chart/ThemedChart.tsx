'use client';

import { ComponentPropsWithRef, FC } from 'react';

import ReactECharts from 'echarts-for-react';

import { useChartTheme } from '@/src/hooks/use-chart-theme';

type Props = ComponentPropsWithRef<typeof ReactECharts>;

const ThemedChart: FC<Props> = (props) => {
  const theme = useChartTheme();
  return <ReactECharts {...props} theme={theme} />;
};

export default ThemedChart;
