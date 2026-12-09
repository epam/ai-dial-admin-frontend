/** Why edited JSON text cannot become the state of a view; each maps to one message under the editor. */
export enum PolicyJsonError {
  NotJson = 'not-json',
  NotObject = 'not-object',
  MissingPolicy = 'missing-policy',
  MissingBudget = 'missing-budget',
  BudgetNotAddable = 'budget-not-addable',
  InvalidAssignment = 'invalid-assignment',
  InvalidBudget = 'invalid-budget',
  InvalidSubject = 'invalid-subject',
  InvalidPriority = 'invalid-priority',
  InvalidCost = 'invalid-cost',
  InvalidObject = 'invalid-object',
  InvalidPer = 'invalid-per',
}

/** What parsing an edited document gives: the state it stands for, or the reasons it cannot. */
export interface PolicyJsonResult<T> {
  value?: T;
  errors: PolicyJsonError[];
}
