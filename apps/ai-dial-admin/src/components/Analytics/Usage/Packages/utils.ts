import { BudgetMonth, DailySpend } from '@/src/components/Analytics/Usage/Packages/models';
import { RateLimitSchedule } from '@/src/models/system-properties';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const MIN_FORECAST_DAYS = 1;

interface ZonedMonth {
  year: number;
  month: number;
}

const toMinutes = (resetTime: string): number => {
  const [hours, minutes] = resetTime.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
};

const getZoneOffsetMs = (ms: number, timeZone: string): number => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(ms);
  const part = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((entry) => entry.type === type)?.value ?? 0);
  const wallMs = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'), part('second'));
  return wallMs - Math.floor(ms / 1000) * 1000;
};

const getZonedInstant = (year: number, month: number, day: number, minutes: number, timeZone: string): number => {
  const wallMs = Date.UTC(year, month, day, 0, minutes);
  const firstGuess = wallMs - getZoneOffsetMs(wallMs, timeZone);
  return wallMs - getZoneOffsetMs(firstGuess, timeZone);
};

const getZonedMonth = (ms: number, timeZone: string): ZonedMonth => {
  const wall = new Date(ms + getZoneOffsetMs(ms, timeZone));
  return { year: wall.getUTCFullYear(), month: wall.getUTCMonth() };
};

export const getMonthStart = (nowMs: number, monthsBack: number, schedule: RateLimitSchedule): number => {
  const { timezone, resetTime } = schedule;
  const resetMinutes = toMinutes(resetTime);
  const { year, month } = getZonedMonth(nowMs, timezone);
  const hasCurrentStarted = getZonedInstant(year, month, 1, resetMinutes, timezone) <= nowMs;
  const shownMonth = month - monthsBack - (hasCurrentStarted ? 0 : 1);
  return getZonedInstant(year, shownMonth, 1, resetMinutes, timezone);
};

export const getMonth = (startMs: number, nowMs: number, schedule: RateLimitSchedule): BudgetMonth => {
  const { timezone, resetTime } = schedule;
  const resetMinutes = toMinutes(resetTime);
  const { year, month } = getZonedMonth(startMs + DAY_MS / 2, timezone);
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const dayStarts = Array.from({ length: daysInMonth + 1 }, (_, index) =>
    getZonedInstant(year, month, index + 1, resetMinutes, timezone),
  );
  const endMs = dayStarts[daysInMonth];
  const isCurrent = nowMs >= startMs && nowMs < endMs;
  const elapsedDays = isCurrent ? dayStarts.findIndex((dayStart) => dayStart > nowMs) : daysInMonth;
  const dayShiftMinutes = Math.round((getZoneOffsetMs(startMs, timezone) - resetMinutes * MINUTE_MS) / MINUTE_MS);

  return { startMs, endMs, daysInMonth, elapsedDays, isCurrent, dayStarts, timezone, dayShiftMinutes };
};

export const getDayPosition = (month: BudgetMonth, ms: number): number => {
  const { dayStarts, daysInMonth } = month;
  if (ms <= dayStarts[0]) {
    return 0;
  }
  if (ms >= dayStarts[daysInMonth]) {
    return daysInMonth;
  }
  const day = dayStarts.findIndex((dayStart) => dayStart > ms) - 1;
  return day + (ms - dayStarts[day]) / (dayStarts[day + 1] - dayStarts[day]);
};

export const toDayStartMs = (month: BudgetMonth, bucketMs: number): number =>
  bucketMs - month.dayShiftMinutes * MINUTE_MS;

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
    const isInMonth = dayMs >= month.dayStarts[0] - DAY_MS / 2 && dayMs < month.endMs;
    const day = Math.floor(getDayPosition(month, dayMs + DAY_MS / 2));
    if (isInMonth && day < month.elapsedDays) {
      perDay[day] += spend;
    }
  });

  return accumulate(perDay);
};

export const getForecast = (cumulative: number[], month: BudgetMonth, nowMs = Date.now()): number | null => {
  if (!month.isCurrent || cumulative.length === 0) {
    return null;
  }

  const elapsedDays = Math.max(getDayPosition(month, nowMs), MIN_FORECAST_DAYS);
  return (cumulative[cumulative.length - 1] / elapsedDays) * month.daysInMonth;
};

export const formatMonthLabel = (startMs: number, timeZone: string): string =>
  new Date(startMs + DAY_MS / 2).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone });

export const formatMonthDay = (month: BudgetMonth, day: number): string => {
  const monthName = new Date(month.startMs + DAY_MS / 2).toLocaleString('en-US', {
    month: 'short',
    timeZone: month.timezone,
  });
  return `${monthName} ${Math.floor(day) + 1}`;
};
