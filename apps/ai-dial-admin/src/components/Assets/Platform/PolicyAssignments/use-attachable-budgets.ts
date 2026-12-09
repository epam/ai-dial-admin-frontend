import { useEffect, useState } from 'react';

import { getPolicyAssignmentBudgets } from '@/src/app/[lang]/platform-policy-assignments/actions';
import { useDebouncedValue } from '@/src/components/Analytics/Usage/use-debounced-value';
import { isPolicyPathElementValid } from '@/src/utils/policies/path';

const COST_OBJECT_DEBOUNCE_MS = 1000;

interface State {
  costObject: string;
  budgets: string[];
}

interface AttachableBudgets {
  budgets: string[];
  isLoading: boolean;
}

/**
 * The budgets of a cost object a cap can hang on, read while `isActive` and the cost object is a valid name. The read
 * follows the typing rather than each keystroke, and what was read for another cost object is never returned. Loading
 * covers the wait for the typing to settle as well as the read, so the options never look final too early. A failed
 * read shows as no budgets: Core still checks the host on create.
 */
export const useAttachableBudgets = (costObject: string, isActive: boolean): AttachableBudgets => {
  const current = costObject.trim();
  const settled = useDebouncedValue(current, COST_OBJECT_DEBOUNCE_MS);
  const isRequested = isActive && isPolicyPathElementValid(settled);
  const [state, setState] = useState<State>({ costObject: '', budgets: [] });

  useEffect(() => {
    if (!isRequested) return;

    let isCancelled = false;
    const load = async () => {
      let budgets: string[] = [];
      try {
        budgets = (await getPolicyAssignmentBudgets(settled)) ?? [];
      } catch {
        budgets = [];
      }
      if (!isCancelled) setState({ costObject: settled, budgets });
    };

    void load();
    return () => {
      isCancelled = true;
    };
  }, [isRequested, settled]);

  const isCurrent = state.costObject === current;

  return {
    budgets: isActive && isCurrent ? state.budgets : [],
    isLoading: isActive && isPolicyPathElementValid(current) && !isCurrent,
  };
};
