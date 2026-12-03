import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';

/** Core's own form of the `object` "all deployments" value. */
export const POLICY_OBJECT_ALL = '*';

// Date, `T`, time with optional seconds/fraction, then `Z` or a numeric offset — Core rejects a bare local time.
const OFFSET_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

export const isPositiveAmount = (value: unknown): boolean => typeof value === 'number' && value > 0;

export const isOffsetDateTime = (value?: string): boolean =>
  !!value && OFFSET_DATE_TIME.test(value) && !Number.isNaN(Date.parse(value));

export const getExpiresAtError = (value?: string): PolicyAssignmentsI18nKey | undefined =>
  !value || isOffsetDateTime(value) ? undefined : PolicyAssignmentsI18nKey.ExpiresAtInvalid;
