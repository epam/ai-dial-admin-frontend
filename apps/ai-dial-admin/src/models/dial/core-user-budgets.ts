/**
 * The part of DIAL Core's `GET /v1/user/budgets` answer that Try out reads. Core also sends `autoBudgetSelection`,
 * the `costObject`, `packages`, `windows` and `caps` of each budget; none of them is typed until something uses it.
 */
export interface CoreUserBudgetsResponse {
  budgetMandatory?: boolean;
  /** The caller's default budget id, or `null` when none is set. */
  defaultBudget?: string | null;
  budgets?: CoreUserBudget[];
}

export interface CoreUserBudget {
  /** The exact `X-DIAL-BUDGET` value. */
  budget: string;
  /** Not unique, so never an identifier. */
  displayName?: string;
}
