import { PolicyJsonI18nKey } from '@/src/constants/i18n';
import { PolicyJsonError } from '@/src/models/dial/policy-json';

/** `NotJson` has no entry: the editor marks malformed JSON itself. */
export const POLICY_JSON_ERROR_KEYS: Partial<Record<PolicyJsonError, PolicyJsonI18nKey>> = {
  [PolicyJsonError.NotObject]: PolicyJsonI18nKey.NotObject,
  [PolicyJsonError.MissingPolicy]: PolicyJsonI18nKey.MissingPolicy,
  [PolicyJsonError.MissingBudget]: PolicyJsonI18nKey.MissingBudget,
  [PolicyJsonError.BudgetNotAddable]: PolicyJsonI18nKey.BudgetNotAddable,
  [PolicyJsonError.InvalidAssignment]: PolicyJsonI18nKey.InvalidAssignment,
  [PolicyJsonError.InvalidBudget]: PolicyJsonI18nKey.InvalidBudget,
  [PolicyJsonError.InvalidSubject]: PolicyJsonI18nKey.InvalidSubject,
  [PolicyJsonError.InvalidPriority]: PolicyJsonI18nKey.InvalidPriority,
  [PolicyJsonError.InvalidCost]: PolicyJsonI18nKey.InvalidCost,
  [PolicyJsonError.InvalidObject]: PolicyJsonI18nKey.InvalidObject,
  [PolicyJsonError.InvalidPer]: PolicyJsonI18nKey.InvalidPer,
};
