import { afterEach, describe, expect, test, vi } from 'vitest';

import { getViewerTimezone } from '../timezones';

describe('getViewerTimezone', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('returns the zone the runtime resolves', () => {
    vi.spyOn(Intl, 'DateTimeFormat').mockReturnValue({
      resolvedOptions: () => ({ timeZone: 'Europe/Kyiv' }),
    } as Intl.DateTimeFormat);

    expect(getViewerTimezone()).toBe('Europe/Kyiv');
  });

  test('falls back to UTC when the runtime gives no zone', () => {
    vi.spyOn(Intl, 'DateTimeFormat').mockReturnValue({
      resolvedOptions: () => ({ timeZone: '' }),
    } as Intl.DateTimeFormat);

    expect(getViewerTimezone()).toBe('UTC');
  });

  test('falls back to UTC when resolving throws', () => {
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(() => {
      throw new Error('unsupported');
    });

    expect(getViewerTimezone()).toBe('UTC');
  });
});
