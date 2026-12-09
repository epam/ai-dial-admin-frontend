import { SystemPropertiesI18nKey } from '@/src/constants/i18n';
import { SessionsRole } from '@/src/models/analytics/sessions-source';
import { RateLimitSchedule, SpendingLimitMode, SpendingLimits, WeekDay } from '@/src/models/system-properties';

/** Core's implicit values when `rateLimitSchedule` is omitted from the settings blob. */
export const DEFAULT_RATE_LIMIT_SCHEDULE: RateLimitSchedule = {
  timezone: 'UTC',
  weekStartDay: WeekDay.Mon,
  resetTime: '00:00',
};

/** Mirrors Core's `resetTime` pattern so an invalid schedule cannot be sent (see design D3). */
export const RESET_TIME_PATTERN = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

export const WEEK_DAY_I18N_KEYS: Record<WeekDay, SystemPropertiesI18nKey> = {
  [WeekDay.Mon]: SystemPropertiesI18nKey.WeekdayMonday,
  [WeekDay.Tue]: SystemPropertiesI18nKey.WeekdayTuesday,
  [WeekDay.Wed]: SystemPropertiesI18nKey.WeekdayWednesday,
  [WeekDay.Thu]: SystemPropertiesI18nKey.WeekdayThursday,
  [WeekDay.Fri]: SystemPropertiesI18nKey.WeekdayFriday,
  [WeekDay.Sat]: SystemPropertiesI18nKey.WeekdaySaturday,
  [WeekDay.Sun]: SystemPropertiesI18nKey.WeekdaySunday,
};

/** Core's implicit values when `spendingLimits` is omitted from the settings blob. */
export const DEFAULT_SPENDING_LIMITS: Required<SpendingLimits> = {
  mode: SpendingLimitMode.Off,
  defaultCostObject: 'ORG',
  autoBudgetSelection: true,
  budgetMandatory: false,
};

export const SPENDING_LIMIT_MODE_I18N_KEYS: Record<
  SpendingLimitMode,
  { label: SystemPropertiesI18nKey; hint: SystemPropertiesI18nKey }
> = {
  [SpendingLimitMode.Off]: {
    label: SystemPropertiesI18nKey.SpendingLimitModeOff,
    hint: SystemPropertiesI18nKey.SpendingLimitModeOffHint,
  },
  [SpendingLimitMode.Shadow]: {
    label: SystemPropertiesI18nKey.SpendingLimitModeShadow,
    hint: SystemPropertiesI18nKey.SpendingLimitModeShadowHint,
  },
  [SpendingLimitMode.Enforce]: {
    label: SystemPropertiesI18nKey.SpendingLimitModeEnforce,
    hint: SystemPropertiesI18nKey.SpendingLimitModeEnforceHint,
  },
};

export const SESSIONS_ROLE_I18N_KEYS: Record<SessionsRole, SystemPropertiesI18nKey> = {
  [SessionsRole.SessionId]: SystemPropertiesI18nKey.SessionsSourceRoleSessionId,
  [SessionsRole.Time]: SystemPropertiesI18nKey.SessionsSourceRoleTime,
  [SessionsRole.Project]: SystemPropertiesI18nKey.SessionsSourceRoleProject,
  [SessionsRole.Title]: SystemPropertiesI18nKey.SessionsSourceRoleTitle,
  [SessionsRole.Cost]: SystemPropertiesI18nKey.SessionsSourceRoleCost,
  [SessionsRole.Turns]: SystemPropertiesI18nKey.SessionsSourceRoleTurns,
};
