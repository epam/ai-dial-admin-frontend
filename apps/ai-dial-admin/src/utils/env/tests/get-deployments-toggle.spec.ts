import { afterEach, describe, expect, test, vi } from 'vitest';

import { getIsDeploymentsEnabled } from '@/src/utils/env/get-deployments-toggle';

describe('getIsDeploymentsEnabled', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('reads a truthy DEPLOYMENTS_ENABLED as enabled', () => {
    vi.stubEnv('DEPLOYMENTS_ENABLED', 'true');
    expect(getIsDeploymentsEnabled()).toBe(true);
  });

  test.each([undefined, '', 'false'])('reads DEPLOYMENTS_ENABLED=%s as disabled', (value) => {
    vi.stubEnv('DEPLOYMENTS_ENABLED', value);
    expect(getIsDeploymentsEnabled()).toBe(false);
  });
});
