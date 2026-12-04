import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('next/headers', () => ({ headers: vi.fn(), cookies: vi.fn() }));
vi.mock('@/src/utils/auth/auth-request', () => ({ getUserToken: vi.fn().mockResolvedValue('token') }));
vi.mock('@/src/utils/env/get-auth-toggle', () => ({ getIsEnableAuthToggle: vi.fn().mockReturnValue(false) }));
vi.mock('@/src/server/logger', () => ({ errorObjLog: vi.fn(), errorLog: vi.fn() }));

vi.mock('@/src/app/[lang]/platform-routers/actions', () => ({
  getRouter: vi.fn().mockResolvedValue({ etag: 'e', response: { name: 'r' } }),
  getConfigFileRouter: vi.fn().mockResolvedValue({ success: true, data: { name: 'r' } }),
}));
vi.mock('@/src/app/[lang]/platform-app-runners/actions', () => ({ getAllRunners: vi.fn().mockResolvedValue([]) }));
vi.mock('@/src/app/[lang]/platform-translators/actions', () => ({ getTranslators: vi.fn().mockResolvedValue([]) }));
vi.mock('@/src/server/catalog-schemas/read-options', () => ({
  readCatalogSchemaOptions: vi.fn().mockResolvedValue({ options: [] }),
}));
vi.mock('@/src/server/config-entities/read-plugin-options', () => ({
  readPluginOptions: vi.fn().mockResolvedValue({ options: [] }),
}));
vi.mock('@/src/server/config-entities/read-page-options', () => ({
  readConfigEntities: vi.fn().mockResolvedValue([]),
}));
vi.mock('@/src/server/config-entities/read-link-target-options', () => ({
  readLinkTargetOptions: vi.fn().mockResolvedValue({ options: {}, unavailable: [] }),
}));
vi.mock('@/src/components/Assets/Platform/Routers/View', () => ({ __esModule: true, default: () => null }));

import Page from '@/src/app/[lang]/platform-routers/[id]/page';
import { readLinkTargetOptions } from '@/src/server/config-entities/read-link-target-options';

describe('platform router detail page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const render = (searchParams: { configFile?: string } = {}) =>
    Page({ params: Promise.resolve({ id: 'r' }), searchParams: Promise.resolve(searchParams) });

  test('reads the delegated link targets for a router of the platform bucket', async () => {
    await render();

    expect(readLinkTargetOptions).toHaveBeenCalledOnce();
  });

  test('hands the read options to the view', async () => {
    const element = (await render()) as { props: { children: { props: { linkTargets?: unknown } } } };

    expect(element.props.children.props.linkTargets).toEqual({ options: {}, unavailable: [] });
  });

  test('reads no link targets for a read-only config-file router', async () => {
    await render({ configFile: 'true' });

    expect(readLinkTargetOptions).not.toHaveBeenCalled();
  });
});
