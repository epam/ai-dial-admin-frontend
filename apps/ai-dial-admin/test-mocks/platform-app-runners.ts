import { vi } from 'vitest';
import type * as PlatformAppRunnersActions from '@/src/app/[lang]/platform-app-runners/actions';

/**
 * Keeps a component spec off Core. `resolveAppRunnerScheme` reads a platform runner through these two
 * actions, and the SDK-backed `AppRunnerSchemaApi` throws on an empty `DIAL_CORE_API_URL` where the
 * hand-written client failed quietly. A failed read makes the resolve fall back to the picked runner.
 * Every other export stays real, so a component calling one still gets a function, not `undefined`.
 */
export const platformAppRunnersModule = async (
  importOriginal: () => Promise<typeof PlatformAppRunnersActions>,
): Promise<typeof PlatformAppRunnersActions> => ({
  ...(await importOriginal()),
  getRunner: vi.fn().mockResolvedValue({ success: false }),
  getResolvedRunnerSchema: vi.fn().mockResolvedValue({ success: false }),
});
