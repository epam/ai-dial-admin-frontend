import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createRef } from 'react';
import { render } from '@testing-library/react';
import ReactECharts from 'echarts-for-react';

import ThemedChart from '@/src/components/Common/Chart/ThemedChart';
import { useChartTheme } from '@/src/hooks/use-chart-theme';
import { ChartTheme } from '@/src/models/theme';

vi.mock('@/src/hooks/use-chart-theme');

const THEME = { color: ['#111111'] } as ChartTheme;

describe('ThemedChart', () => {
  beforeEach(() => {
    vi.mocked(useChartTheme).mockReturnValue(THEME);
  });

  afterEach(() => {
    vi.mocked(useChartTheme).mockReset();
  });

  test('passes every caller prop and the ref through to the chart unchanged', () => {
    const ref = createRef<ReactECharts>();
    const option = { series: [] };
    const onEvents = { click: vi.fn() };

    render(
      <ThemedChart
        ref={ref}
        option={option}
        opts={{ renderer: 'svg' }}
        notMerge
        lazyUpdate
        style={{ height: 120 }}
        className="chart"
        onEvents={onEvents}
      />,
    );

    expect(ReactECharts).toHaveBeenLastCalledWith(
      expect.objectContaining({
        ref,
        option,
        opts: { renderer: 'svg' },
        notMerge: true,
        lazyUpdate: true,
        style: { height: 120 },
        className: 'chart',
        onEvents,
      }),
      undefined,
    );
  });

  test('always uses the shared chart theme, even when a caller passes its own', () => {
    render(<ThemedChart option={{}} theme="dark" />);

    expect(ReactECharts).toHaveBeenLastCalledWith(expect.objectContaining({ theme: THEME }), undefined);
  });
});
