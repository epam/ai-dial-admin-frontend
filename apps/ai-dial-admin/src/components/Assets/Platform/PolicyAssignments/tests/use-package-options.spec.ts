import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getPackageOptions } from '@/src/app/[lang]/platform-inference-packages/actions';
import { usePackageOptions } from '@/src/components/Assets/Platform/PolicyAssignments/use-package-options';

vi.mock('@/src/app/[lang]/platform-inference-packages/actions');

describe('usePackageOptions', () => {
  beforeEach(() => {
    vi.mocked(getPackageOptions).mockResolvedValue([]);
  });

  test('reads nothing while inactive', () => {
    const { result } = renderHook(() => usePackageOptions(false));

    expect(result.current).toEqual({ packages: [], isLoading: false });
    expect(getPackageOptions).not.toHaveBeenCalled();
  });

  test('returns the packages with their descriptions', async () => {
    vi.mocked(getPackageOptions).mockResolvedValue([{ name: 'engineering', description: 'Eng' }, { name: 'learning' }]);

    const { result } = renderHook(() => usePackageOptions(true));

    await waitFor(() =>
      expect(result.current).toEqual({
        packages: [{ name: 'engineering', description: 'Eng' }, { name: 'learning' }],
        isLoading: false,
      }),
    );
  });

  test('reads as no packages when Core holds none', async () => {
    const { result } = renderHook(() => usePackageOptions(true));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(getPackageOptions).toHaveBeenCalledOnce();
    expect(result.current.packages).toEqual([]);
  });

  test('reads as no packages when the read fails', async () => {
    vi.mocked(getPackageOptions).mockRejectedValue(new Error('down'));

    const { result } = renderHook(() => usePackageOptions(true));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(getPackageOptions).toHaveBeenCalledOnce();
    expect(result.current.packages).toEqual([]);
  });
});
