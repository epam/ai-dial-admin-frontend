import { describe, expect, test } from 'vitest';

import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { getExpiresAtError, isOffsetDateTime, isPositiveAmount } from '@/src/utils/policies/validation';

describe('isPositiveAmount', () => {
  test('accepts numbers above zero only', () => {
    expect(isPositiveAmount(0.01)).toBe(true);
    expect(isPositiveAmount(0)).toBe(false);
    expect(isPositiveAmount(-1)).toBe(false);
    expect(isPositiveAmount('1')).toBe(false);
    expect(isPositiveAmount(undefined)).toBe(false);
  });
});

describe('expiresAt', () => {
  test.each(['2027-01-01T00:00:00Z', '2027-01-01T00:00:00+02:00', '2027-01-01T00:00Z', '2027-01-01T00:00:00.5-05:30'])(
    'accepts %s',
    (value) => {
      expect(isOffsetDateTime(value)).toBe(true);
    },
  );

  test.each(['2027-01-01T00:00:00', '2027-01-01', 'tomorrow', '2027-13-45T00:00:00Z', ''])('rejects %s', (value) => {
    expect(isOffsetDateTime(value)).toBe(false);
  });

  test('getExpiresAtError allows an empty value and flags a bad one', () => {
    expect(getExpiresAtError(undefined)).toBeUndefined();
    expect(getExpiresAtError('')).toBeUndefined();
    expect(getExpiresAtError('2027-01-01T00:00:00Z')).toBeUndefined();
    expect(getExpiresAtError('2027-01-01T00:00:00')).toBe(PolicyAssignmentsI18nKey.ExpiresAtInvalid);
  });
});
