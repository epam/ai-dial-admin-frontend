import { SubjectRule } from '@/src/models/dial/subject';

export enum WeekDay {
  Mon = 'Mon',
  Tue = 'Tue',
  Wed = 'Wed',
  Thu = 'Thu',
  Fri = 'Fri',
  Sat = 'Sat',
  Sun = 'Sun',
}

/** Deployment-wide anchor for the DAY/WEEK/MONTH rate-limit windows configured per role. */
export interface RateLimitSchedule {
  timezone: string;
  weekStartDay: WeekDay;
  resetTime: string;
}

export enum SpendingLimitMode {
  Off = 'off',
  Shadow = 'shadow',
  Enforce = 'enforce',
}

/**
 * Deployment-wide switch for spending-limit enforcement, the cost object used when a request names none, and how a
 * call that names no budget is paid. The two flags are optional because Core omits them from a blob written
 * before they existed; an absent flag means Core's default (see `DEFAULT_SPENDING_LIMITS`).
 */
export interface SpendingLimits {
  mode: SpendingLimitMode;
  defaultCostObject: string;
  /** Lets Core pick the payer by priority for a call that names no budget and has no default budget. */
  autoBudgetSelection?: boolean;
  /** Makes Core refuse a call that names no budget with `budget_indication_required`. */
  budgetMandatory?: boolean;
}

/** Core's `analytics` dynamic setting. The SDK does not model it yet, so it is declared here. */
export interface AnalyticsSettings {
  /**
   * Callers whose analytics rows leave out request and response bodies. Rules are OR-composed; an empty list
   * (the default) matches nobody, and Core rejects `null`.
   */
  securedSubject?: SubjectRule[];
}

export interface GlobalSettings {
  globalInterceptors: string[];
  /** Not editable here yet — kept only so a save round-trips it unchanged instead of dropping it. */
  retriableErrorCodes?: number[];
  /**
   * Absent means Core's defaults (UTC / Mon / 00:00). The Rate Limit Schedule tab displays those
   * defaults but materializes all three values only once a control is edited, so an absent field
   * never makes the page dirty; a save preserves whatever the read returned.
   */
  rateLimitSchedule?: RateLimitSchedule;
  /**
   * Absent means Core's defaults (off / ORG). Same convention as `rateLimitSchedule`: the tab displays
   * the defaults and writes both values only once a control is edited.
   */
  spendingLimits?: SpendingLimits;
  /**
   * Absent means the default (nobody secured). Same convention as `rateLimitSchedule`: the tab shows the
   * default and writes the field only once a control is edited. Fields of it this page does not model are
   * kept on a save.
   */
  analytics?: AnalyticsSettings;
}

export interface SystemPropertiesTabStore {
  isChanged: boolean;
  isDiscardable?: boolean;
  disableSave?: boolean;
  onSave: () => void;
  onDiscard: () => void;
}
