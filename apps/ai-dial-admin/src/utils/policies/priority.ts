import { DEFAULT_PRIORITY, PRIORITY_STEP } from '@/src/components/Assets/Platform/PolicyAssignments/constants';

/** A priority that ranks after every budget already in the cost object. */
export const getNextPriority = (priorities: (number | undefined)[]): number => {
  const known = priorities.filter((priority): priority is number => Number.isInteger(priority));
  return known.length ? Math.max(...known) + PRIORITY_STEP : DEFAULT_PRIORITY;
};
