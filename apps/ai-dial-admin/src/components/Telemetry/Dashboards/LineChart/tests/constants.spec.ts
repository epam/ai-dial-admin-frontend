import { describe, expect, test } from 'vitest';

import {
  lineChartDefaultOptions,
  multiSeriesLineChartOptions,
} from '@/src/components/Telemetry/Dashboards/LineChart/constants';

const HEX_COLOR = /#[0-9a-f]{3,8}\b/i;
const t = (key: string) => key;

const serializeWithoutTooltip = (options: ReturnType<typeof lineChartDefaultOptions>) => {
  const { tooltip: _tooltip, ...rest } = options;
  return JSON.stringify(rest);
};

describe('lineChartDefaultOptions', () => {
  test('carries no hex colors, so the chart takes every color from the shared theme', () => {
    expect(serializeWithoutTooltip(lineChartDefaultOptions(t))).not.toMatch(HEX_COLOR);
  });

  test('fills the area under the line with the series color at reduced opacity', () => {
    expect(lineChartDefaultOptions(t).series[0].areaStyle).toEqual({ opacity: 0.17 });
  });
});

describe('multiSeriesLineChartOptions', () => {
  test('carries no hex colors or own series palette, so series use the shared palette', () => {
    const options = multiSeriesLineChartOptions(t);

    expect(serializeWithoutTooltip(options)).not.toMatch(HEX_COLOR);
    expect(options.color).toBeUndefined();
  });
});
