import { describe, expect, test } from 'vitest';

import { DEFAULT_PRIORITY, PRIORITY_STEP } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { getNextPriority } from '@/src/utils/policies/priority';

describe('getNextPriority', () => {
  test('starts at the default when the cost object has no budget', () => {
    expect(getNextPriority([])).toBe(DEFAULT_PRIORITY);
  });

  test('ranks after the highest existing priority', () => {
    expect(getNextPriority([10, 30, 20])).toBe(30 + PRIORITY_STEP);
  });

  test('ignores values that are not integers', () => {
    expect(getNextPriority([undefined, 5.5, 40])).toBe(40 + PRIORITY_STEP);
    expect(getNextPriority([undefined])).toBe(DEFAULT_PRIORITY);
  });
});
