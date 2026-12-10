import { afterEach, describe, expect, test, vi } from 'vitest';

import { getIsCsvStreamingEnabled } from '@/src/utils/env/get-csv-streaming-toggle';

const stubFlags = (analytics?: string, streaming?: string) => {
  vi.stubEnv('ANALYTICS_ENABLED', analytics);
  vi.stubEnv('ANALYTICS_CSV_STREAMING_ENABLED', streaming);
};

describe('getIsCsvStreamingEnabled', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('reads streaming as enabled while analytics is on', () => {
    stubFlags('true', 'true');
    expect(getIsCsvStreamingEnabled()).toBe(true);
  });

  test('reads an unset flag as disabled', () => {
    stubFlags('true', undefined);
    expect(getIsCsvStreamingEnabled()).toBe(false);
  });

  test('reads the flag as disabled when analytics is off', () => {
    stubFlags('false', 'true');
    expect(getIsCsvStreamingEnabled()).toBe(false);
  });
});
