import { BUDGET_HEADER } from '@/src/components/TryOut/Deployment/constants';
import { TestSuiteRequestTemplateParam } from '@/src/models/evaluation/test-suite';

/** Whether Advanced mode names a budget itself, whatever the header's letter case. */
export const hasBudgetHeader = (headers: TestSuiteRequestTemplateParam[] = []): boolean =>
  headers.some(({ key }) => key.trim().toLowerCase() === BUDGET_HEADER.toLowerCase());

/**
 * The headers to send: those of Advanced mode, plus the budget picked in Simple mode unless Advanced mode names one
 * itself. Returns a new list; the input is left as it was.
 */
export const resolveBudgetHeaders = (
  headers: TestSuiteRequestTemplateParam[] = [],
  budgetId?: string | null,
): TestSuiteRequestTemplateParam[] =>
  budgetId && !hasBudgetHeader(headers) ? [...headers, { key: BUDGET_HEADER, value: budgetId }] : [...headers];
