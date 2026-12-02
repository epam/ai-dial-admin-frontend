import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getConfigFileModels, getModels } from '@/src/app/[lang]/platform-models/actions';
import { useModelNames } from '@/src/components/Assets/Platform/PolicyAssignments/use-model-names';

vi.mock('@/src/app/[lang]/platform-models/actions');

const row = (name?: string) => ({ name }) as never;

describe('useModelNames', () => {
  beforeEach(() => {
    vi.mocked(getModels).mockResolvedValue([]);
    vi.mocked(getConfigFileModels).mockResolvedValue({ success: true, data: [] });
  });

  test('reads nothing while inactive', () => {
    const { result } = renderHook(() => useModelNames(false));

    expect(result.current).toEqual({ names: [], isLoading: false });
    expect(getModels).not.toHaveBeenCalled();
  });

  test('merges stored and config-file models, without duplicates, sorted', async () => {
    vi.mocked(getModels).mockResolvedValue([row('m2'), row(undefined), row('m1')]);
    vi.mocked(getConfigFileModels).mockResolvedValue({ success: true, data: ['m3', 'm1'] });

    const { result } = renderHook(() => useModelNames(true));

    await waitFor(() => expect(result.current.names).toEqual(['m1', 'm2', 'm3']));
    expect(result.current.isLoading).toBe(false);
    expect(getModels).toHaveBeenCalledWith('platform/');
  });

  test('still lists the stored models when the config file cannot be read', async () => {
    vi.mocked(getModels).mockResolvedValue([row('m1')]);
    vi.mocked(getConfigFileModels).mockResolvedValue({ success: false, failure: 'unavailable' as never });

    const { result } = renderHook(() => useModelNames(true));

    await waitFor(() => expect(result.current.names).toEqual(['m1']));
  });

  test('still lists the config-file models when the stored ones fail to load', async () => {
    vi.mocked(getModels).mockRejectedValue(new Error('down'));
    vi.mocked(getConfigFileModels).mockResolvedValue({ success: true, data: ['m2'] });

    const { result } = renderHook(() => useModelNames(true));

    await waitFor(() => expect(result.current.names).toEqual(['m2']));
  });

  test('ends with no names when both sources fail', async () => {
    vi.mocked(getModels).mockRejectedValue(new Error('down'));
    vi.mocked(getConfigFileModels).mockRejectedValue(new Error('down'));

    const { result } = renderHook(() => useModelNames(true));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.names).toEqual([]);
  });
});
