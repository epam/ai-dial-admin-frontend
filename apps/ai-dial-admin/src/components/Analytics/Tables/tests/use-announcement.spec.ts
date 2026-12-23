import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useAnnouncement } from '@/src/components/Analytics/Tables/use-announcement';

describe('useAnnouncement', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('starts empty', () => {
    const { result } = renderHook(() => useAnnouncement());
    expect(result.current[0]).toBe('');
  });

  test('keeps a message for a moment, then empties so the next identical message is a change again', () => {
    const { result } = renderHook(() => useAnnouncement());

    act(() => result.current[1]('Column moved to position 2 of 5.'));
    expect(result.current[0]).toBe('Column moved to position 2 of 5.');

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current[0]).toBe('');

    act(() => result.current[1]('Column moved to position 2 of 5.'));
    expect(result.current[0]).toBe('Column moved to position 2 of 5.');
  });
});
