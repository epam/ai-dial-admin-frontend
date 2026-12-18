import { act, renderHook } from '@testing-library/react';
import { MouseEvent } from 'react';
import { describe, expect, test, vi } from 'vitest';

import { TRY_OUT_SIDEBAR_CLASS_NAME } from '@/src/components/TryOut/constants';
import { useCloseTryOutSidebar, useOpenTryOutSidebar } from '@/src/components/TryOut/hooks/use-try-out-sidebar';
import { appContextMock } from '@/test-mocks/app-context';

describe('Try Out sidebar hooks', () => {
  test('closes the active Try Out without toggling navigation', () => {
    const { result } = renderHook(() => useCloseTryOutSidebar());
    act(() => result.current());
    expect(appContextMock.sidebar.closeTryOutSidebar).toHaveBeenCalledOnce();
    expect(appContextMock.toggleSidebar).not.toHaveBeenCalled();
  });

  test('opens content with an owner and closes only that owner on unmount', () => {
    const content = <div>content</div>;
    const event = { stopPropagation: vi.fn() } as unknown as MouseEvent<HTMLButtonElement>;
    const { result, unmount } = renderHook(() => useOpenTryOutSidebar(content));
    act(() => result.current(event));
    expect(event.stopPropagation).toHaveBeenCalledOnce();
    expect(appContextMock.sidebar.showTryOutSidebar).toHaveBeenCalledWith(
      content,
      TRY_OUT_SIDEBAR_CLASS_NAME,
      expect.any(Symbol),
    );
    const owner = appContextMock.sidebar.showTryOutSidebar.mock.calls[0][2];
    unmount();
    expect(appContextMock.sidebar.closeTryOutSidebar).toHaveBeenCalledWith(owner);
    expect(appContextMock.toggleSidebar).not.toHaveBeenCalled();
  });
});
