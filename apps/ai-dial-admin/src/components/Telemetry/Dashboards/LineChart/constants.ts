import { EChartsOption } from 'echarts-for-react/src/types';
import { TelemetryI18nKey } from '@/src/constants/i18n';
import { CHART_TOOLTIP_STYLE } from '@/src/constants/chart-tooltip';
import { formatDateTimeToLocalString } from '@/src/utils/formatting/date';

export const lineChartDefaultOptions = (t: (key: string) => string): EChartsOption => {
  return {
    title: {
      show: false,
    },
    tooltip: {
      trigger: 'axis',
      ...CHART_TOOLTIP_STYLE,
      axisPointer: {
        type: 'line',
        lineStyle: {
          width: 1,
        },
      },
      formatter: (params: { axisValue: string; value: string; color: string }[]) => {
        const { axisValue, value, color } = params[0];

        return `
      <div>
        <!-- Title -->
        <div style="
          font-size: 12px;
          margin-bottom: 12px;
        ">
          ${formatDateTimeToLocalString(axisValue)}
        </div>

        <!-- Content -->
        <div style="
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 10px;
        ">
          <span style="
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: ${color};
          "></span>

          <span>
            ${t(TelemetryI18nKey.Requests)}:
            <b>${value}</b>
          </span>
        </div>
      </div>
    `;
      },
    },
    xAxis: {
      type: 'category',
      data: [],
      splitLine: {
        show: true,
        lineStyle: {
          width: 1,
        },
      },
      axisLine: {
        show: false,
      },
      axisTick: {
        show: false,
      },
      axisLabel: {
        formatter: (value: string | number) => formatDateTimeToLocalString(value),
      },
    },
    yAxis: {
      type: 'value',
      nameTextStyle: {
        fontSize: 12,
        fontWeight: 500,
      },
      name: t(TelemetryI18nKey.Requests),
      splitLine: {
        show: true,
        lineStyle: {
          width: 1,
        },
      },
    },
    series: [
      {
        type: 'line',
        data: [],
        smooth: true,
        areaStyle: {
          opacity: 0.17,
        },
      },
    ],
    grid: {
      left: 30,
      right: 0,
      bottom: 20,
      top: 10,
      borderColor: '',
    },
  };
};

export const multiSeriesLineChartOptions = (t: (key: string) => string): EChartsOption => {
  return {
    title: {
      show: false,
    },
    tooltip: {
      trigger: 'axis',
      ...CHART_TOOLTIP_STYLE,
      axisPointer: {
        type: 'line',
        lineStyle: {
          width: 1,
        },
      },
      formatter: (params: { axisValue: string; seriesName: string; value: string; color: string }[]) => {
        if (!params.length) return '';
        const title = formatDateTimeToLocalString(params[0].axisValue);
        const items = params
          .map(
            (p) => `
            <div style="display:flex;align-items:center;gap:6px;font-size:10px;">
              <span style="width:8px;height:8px;border-radius:50%;background:${p.color};"></span>
              <span>${p.seriesName}: <b>${p.value}</b></span>
            </div>`,
          )
          .join('');

        return `<div>
          <div style="font-size:12px;margin-bottom:12px;">${title}</div>
          ${items}
        </div>`;
      },
    },
    legend: {
      type: 'scroll',
      bottom: 0,
      pageIcons: {
        horizontal: [
          'path://M15.7,6.7 L9.7,12 L15.7,17.3 L14.3,18.7 L7,12 L14.3,5.3 Z',
          'path://M8.3,6.7 L14.3,12 L8.3,17.3 L9.7,18.7 L17,12 L9.7,5.3 Z',
        ],
      },
      pageIconSize: 10,
    },
    xAxis: {
      type: 'category',
      data: [],
      splitLine: {
        show: true,
        lineStyle: {
          width: 1,
        },
      },
      axisLine: {
        show: false,
      },
      axisTick: {
        show: false,
      },
      axisLabel: {
        formatter: (value: string | number) => formatDateTimeToLocalString(value),
      },
    },
    yAxis: {
      type: 'value',
      nameTextStyle: {
        fontSize: 12,
        fontWeight: 500,
      },
      name: t(TelemetryI18nKey.RequestsNumber),
      splitLine: {
        show: true,
        lineStyle: {
          width: 1,
        },
      },
    },
    series: [],
    grid: {
      left: 30,
      right: 0,
      bottom: 50,
      top: 10,
      borderColor: '',
    },
  };
};
