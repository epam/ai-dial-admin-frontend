import { describe, expect, test, vi } from 'vitest';

import { getIsBoardBuilderEnabled } from '@/src/utils/env/get-board-builder-toggle';
import { getIsCustomDashboardsEnabled } from '@/src/utils/env/get-custom-dashboards-toggle';

vi.mock('@/src/utils/env/get-custom-dashboards-toggle');

describe('getIsBoardBuilderEnabled', () => {
  test('is on only with custom dashboards and a configured builder deployment', () => {
    vi.mocked(getIsCustomDashboardsEnabled).mockReturnValue(true);
    vi.stubEnv('DIAL_BOARD_BUILDER_DEPLOYMENT', 'applications/builder');
    expect(getIsBoardBuilderEnabled()).toBe(true);

    vi.stubEnv('DIAL_BOARD_BUILDER_DEPLOYMENT', undefined);
    expect(getIsBoardBuilderEnabled()).toBe(false);

    vi.stubEnv('DIAL_BOARD_BUILDER_DEPLOYMENT', 'applications/builder');
    vi.mocked(getIsCustomDashboardsEnabled).mockReturnValue(false);
    expect(getIsBoardBuilderEnabled()).toBe(false);
  });
});
