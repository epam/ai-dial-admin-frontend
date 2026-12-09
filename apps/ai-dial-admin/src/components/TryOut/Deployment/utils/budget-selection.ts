import { SelectOption } from '@epam/ai-dial-ui-kit';

import { NO_BUDGET_OPTION_VALUE } from '@/src/components/TryOut/Deployment/constants';
import { TryOutBudget, TryOutBudgets } from '@/src/components/TryOut/Deployment/models';

/**
 * The budget id to send: the admin's pick while it is still listed, else what the panel starts from. A mandatory
 * budget starts from the default, then the first listed. An optional one starts from none, because an explicit default
 * on another cost object is refused where Core would have skipped it. `pick` is `undefined` until the admin chooses.
 */
export const resolveSelectedBudget = (budgets: TryOutBudgets | null, pick?: string): string | null => {
  if (budgets == null) {
    return null;
  }
  const { budgets: listed, isMandatory, defaultId } = budgets;
  const isListed = (id?: string) => id != null && listed.some((budget) => budget.id === id);

  if (isListed(pick)) {
    return pick as string;
  }
  if (!isMandatory) {
    return null;
  }

  return isListed(defaultId) ? (defaultId as string) : (listed[0]?.id ?? null);
};

/** Display names are not unique, so the id stays in the label; a name that is the id is not repeated. */
export const getBudgetLabel = ({ id, displayName }: TryOutBudget): string =>
  displayName && displayName !== id ? `${displayName} (${id})` : id;

/** The select's options: one per budget, with a leading "no budget" only where a budget is not mandatory. */
export const getBudgetOptions = (budgets: TryOutBudgets, noBudgetLabel: string): SelectOption[] => {
  const options = budgets.budgets.map((budget) => ({ value: budget.id, label: getBudgetLabel(budget) }));

  return budgets.isMandatory ? options : [{ value: NO_BUDGET_OPTION_VALUE, label: noBudgetLabel }, ...options];
};
