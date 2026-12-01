import { DEFAULT_TIMEZONE } from '@/src/components/TestSuites/Schedules/constants';

/**
 * The viewer's IANA zone, which new schedules use because the time the user types is the time on their clock.
 * Falls back to `UTC` where the runtime cannot name it.
 */
export const getViewerTimezone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TIMEZONE;
  } catch {
    return DEFAULT_TIMEZONE;
  }
};
