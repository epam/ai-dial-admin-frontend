import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';

import * as pluginActions from '@/src/app/[lang]/platform-plugins/actions';
import { usePluginProviders } from '@/src/components/Assets/Platform/Plugins/use-plugin-providers';

describe('usePluginProviders', () => {
  afterEach(() => vi.restoreAllMocks());

  test('loads provider metadata without modifying it', async () => {
    const providers = [{ id: 'forward', targets: ['model'] }];
    vi.spyOn(pluginActions, 'getPluginProviders').mockResolvedValue({ success: true, response: providers });

    const { result } = renderHook(() => usePluginProviders());
    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.providers).toEqual(providers);
    expect(result.current.hasError).toBe(false);
    expect(providers).toEqual([{ id: 'forward', targets: ['model'] }]);
  });

  test('distinguishes a successful empty list from an error', async () => {
    vi.spyOn(pluginActions, 'getPluginProviders').mockResolvedValue({ success: true, response: [] });
    const { result } = renderHook(() => usePluginProviders());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.providers).toEqual([]);
    expect(result.current.hasError).toBe(false);
  });

  test('reports a provider request failure', async () => {
    vi.spyOn(pluginActions, 'getPluginProviders').mockResolvedValue({ success: false, status: 403 });
    const { result } = renderHook(() => usePluginProviders());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.providers).toEqual([]);
    expect(result.current.hasError).toBe(true);
  });
});
