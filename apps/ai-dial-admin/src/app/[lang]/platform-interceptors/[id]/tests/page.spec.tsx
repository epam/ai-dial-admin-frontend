import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('next/headers', () => ({ headers: vi.fn(), cookies: vi.fn() }));
vi.mock('@/src/utils/auth/auth-request', () => ({ getUserToken: vi.fn().mockResolvedValue('token') }));
vi.mock('@/src/utils/env/get-auth-toggle', () => ({ getIsEnableAuthToggle: vi.fn().mockReturnValue(false) }));
vi.mock('@/src/server/logger', () => ({ errorObjLog: vi.fn() }));
vi.mock('@/src/app/[lang]/platform-interceptors/actions', () => ({
  getInterceptor: vi.fn().mockResolvedValue({ etag: 'etag', response: { name: 'guard' } }),
  getConfigFileInterceptor: vi.fn(),
}));
vi.mock('@/src/app/[lang]/platform-translators/actions', () => ({ getTranslators: vi.fn() }));
vi.mock('@/src/server/catalog-schemas/read-options', () => ({
  readCatalogSchemaOptions: vi.fn().mockResolvedValue({ options: [] }),
}));
vi.mock('@/src/server/config-entities/read-plugin-options', () => ({ readPluginOptions: vi.fn() }));
vi.mock('@/src/components/Assets/Platform/Interceptors/View', () => ({ default: () => null }));

import Page from '@/src/app/[lang]/platform-interceptors/[id]/page';
import { getTranslators } from '@/src/app/[lang]/platform-translators/actions';
import { EntitiesI18nKey } from '@/src/constants/i18n';
import { readPluginOptions } from '@/src/server/config-entities/read-plugin-options';

describe('platform interceptor detail page', () => {
  beforeEach(() => {
    vi.mocked(getTranslators).mockResolvedValue([]);
    vi.mocked(readPluginOptions).mockResolvedValue({ options: ['guard'] });
  });

  const loadPage = async () => {
    const element = await Page({ params: Promise.resolve({ id: 'guard' }), searchParams: Promise.resolve({}) });
    return element.props.children.props;
  };

  test('passes plugin and translator options to the view', async () => {
    const props = await loadPage();

    expect(props.plugins).toEqual({ options: ['guard'] });
    expect(props.translators).toEqual([]);
  });

  test('renders the interceptor and plugin options when translators are unavailable', async () => {
    vi.mocked(getTranslators).mockRejectedValueOnce(new Error('unavailable'));

    const props = await loadPage();

    expect(props.originalInterceptor.name).toBe('guard');
    expect(props.plugins.options).toEqual(['guard']);
    expect(props.translators).toEqual([]);
  });

  test('renders the interceptor and translator options when plugins are unavailable', async () => {
    vi.mocked(readPluginOptions).mockRejectedValueOnce(new Error('unavailable'));

    const props = await loadPage();

    expect(props.originalInterceptor.name).toBe('guard');
    expect(props.translators).toEqual([]);
    expect(props.plugins.error).toBe(EntitiesI18nKey.OptionListUnavailable);
  });
});
