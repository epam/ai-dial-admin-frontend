import { BudgetMonth, DailySpend } from '@/src/components/Analytics/Usage/Packages/models';

const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_FORECAST_DAYS = 1;

export const getMonth = (startMs: number, nowMs: number): BudgetMonth => {
  const start = new Date(startMs);
  const endMs = Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1);
  const daysInMonth = Math.round((endMs - startMs) / DAY_MS);
  const isCurrent = nowMs >= startMs && nowMs < endMs;
  const elapsedDays = isCurrent ? Math.floor((nowMs - startMs) / DAY_MS) + 1 : daysInMonth;

  return { startMs, endMs, daysInMonth, elapsedDays, isCurrent };
};

export const getMonthStart = (nowMs: number, monthsBack: number): number => {
  const now = new Date(nowMs);

  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsBack, 1);
};

const getDayOfMonth = (dayMs: number, monthStartMs: number): number => Math.floor((dayMs - monthStartMs) / DAY_MS) + 1;

const accumulate = (perDay: number[]): number[] => {
  let sum = 0;

  return perDay.map((spend) => {
    sum += spend;
    return sum;
  });
};

export const buildCumulative = (days: DailySpend[], month: BudgetMonth): number[] => {
  const perDay = new Array<number>(month.elapsedDays).fill(0);

  days.forEach(({ dayMs, spend }) => {
    const day = getDayOfMonth(dayMs, month.startMs);
    if (day >= 1 && day <= month.elapsedDays) {
      perDay[day - 1] += spend;
    }
  });

  return accumulate(perDay);
};

export const getForecast = (cumulative: number[], month: BudgetMonth, nowMs = Date.now()): number | null => {
  if (!month.isCurrent || cumulative.length === 0) {
    return null;
  }

  const elapsedDays = Math.max((nowMs - month.startMs) / DAY_MS, MIN_FORECAST_DAYS);
  return (cumulative[cumulative.length - 1] / elapsedDays) * month.daysInMonth;
};

export const formatMonthLabel = (startMs: number): string =>
  new Date(startMs).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
