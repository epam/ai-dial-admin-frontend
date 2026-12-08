import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { getPolicyAssignmentBudgets } from '@/src/app/[lang]/platform-policy-assignments/actions';
import { useAttachableBudgets } from '@/src/components/Assets/Platform/PolicyAssignments/use-attachable-budgets';

vi.mock('@/src/app/[lang]/platform-policy-assignments/actions');

const DEBOUNCE_MS = 1000;

interface HookProps {
  costObject: string;
  isActive: boolean;
}

const renderBudgets = (props: HookProps) =>
  renderHook(({ costObject, isActive }: HookProps) => useAttachableBudgets(costObject, isActive), {
    initialProps: props,
  });

const flush = () => act(async () => {});
const settle = () => act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS));

describe('useAttachableBudgets', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(getPolicyAssignmentBudgets).mockResolvedValue(['grant-1', 'grant-2']);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('reads the budgets of a valid cost object while active', async () => {
    const { result } = renderBudgets({ costObject: 'team-a', isActive: true });
    await flush();

    expect(getPolicyAssignmentBudgets).toHaveBeenCalledWith('team-a');
    expect(result.current).toEqual({ budgets: ['grant-1', 'grant-2'], isLoading: false });
  });

  test('reads nothing while inactive', async () => {
    const { result } = renderBudgets({ costObject: 'team-a', isActive: false });
    await flush();

    expect(getPolicyAssignmentBudgets).not.toHaveBeenCalled();
    expect(result.current.budgets).toEqual([]);
  });

  test.each([[''], ['  '], ['team/a'], ['bad name']])('reads nothing for the cost object "%s"', async (costObject) => {
    renderBudgets({ costObject, isActive: true });
    await settle();

    expect(getPolicyAssignmentBudgets).not.toHaveBeenCalled();
  });

  test('follows the typing: one read for the cost object the user stopped on', async () => {
    const { rerender } = renderBudgets({ costObject: '', isActive: true });
    await flush();

    rerender({ costObject: 't', isActive: true });
    rerender({ costObject: 'te', isActive: true });
    rerender({ costObject: 'team-a', isActive: true });
    expect(getPolicyAssignmentBudgets).not.toHaveBeenCalled();
    await settle();

    expect(getPolicyAssignmentBudgets).toHaveBeenCalledOnce();
    expect(getPolicyAssignmentBudgets).toHaveBeenCalledWith('team-a');
  });

  test('never returns what was read for another cost object', async () => {
    const { result, rerender } = renderBudgets({ costObject: 'team-a', isActive: true });
    await flush();
    expect(result.current.budgets).toEqual(['grant-1', 'grant-2']);

    rerender({ costObject: 'team-b', isActive: true });

    expect(result.current.budgets).toEqual([]);
  });

  test('reports loading while the read is pending', async () => {
    let finish: (names: string[]) => void = () => {};
    vi.mocked(getPolicyAssignmentBudgets).mockReturnValue(new Promise((resolve) => (finish = resolve)));

    const { result } = renderBudgets({ costObject: 'team-a', isActive: true });
    await flush();
    expect(result.current.isLoading).toBe(true);

    await act(async () => finish(['grant-1']));

    expect(result.current).toEqual({ budgets: ['grant-1'], isLoading: false });
  });

  test('is loading from the first keystroke of a new cost object until its budgets arrive', async () => {
    const { result, rerender } = renderBudgets({ costObject: 'team-a', isActive: true });
    await flush();
    expect(result.current.isLoading).toBe(false);

    rerender({ costObject: 'team-b', isActive: true });
    expect(result.current.isLoading).toBe(true);

    await act(() => vi.advanceTimersByTimeAsync(DEBOUNCE_MS - 1));
    expect(getPolicyAssignmentBudgets).toHaveBeenCalledTimes(1);
    expect(result.current.isLoading).toBe(true);

    await settle();
    expect(getPolicyAssignmentBudgets).toHaveBeenLastCalledWith('team-b');
    expect(result.current.isLoading).toBe(false);
  });

  test('is not loading while inactive or while the cost object is not a valid name', async () => {
    expect(renderBudgets({ costObject: 'team-a', isActive: false }).result.current.isLoading).toBe(false);
    expect(renderBudgets({ costObject: 'team/a', isActive: true }).result.current.isLoading).toBe(false);
    expect(renderBudgets({ costObject: '', isActive: true }).result.current.isLoading).toBe(false);
  });

  test('stops loading when the read fails', async () => {
    vi.mocked(getPolicyAssignmentBudgets).mockRejectedValue(new Error('down'));

    const { result } = renderBudgets({ costObject: 'team-a', isActive: true });
    await flush();

    expect(result.current.isLoading).toBe(false);
  });

  test('shows no budgets when the read fails or returns nothing', async () => {
    vi.mocked(getPolicyAssignmentBudgets).mockRejectedValue(new Error('down'));
    const failed = renderBudgets({ costObject: 'team-a', isActive: true });
    await flush();
    expect(failed.result.current).toEqual({ budgets: [], isLoading: false });

    vi.mocked(getPolicyAssignmentBudgets).mockResolvedValue(undefined as never);
    const empty = renderBudgets({ costObject: 'team-b', isActive: true });
    await flush();
    expect(empty.result.current).toEqual({ budgets: [], isLoading: false });
  });
});
