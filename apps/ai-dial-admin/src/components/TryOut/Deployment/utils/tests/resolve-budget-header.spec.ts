import { describe, expect, test } from 'vitest';

import { BUDGET_HEADER } from '@/src/components/TryOut/Deployment/constants';
import { resolveBudgetHeaders } from '@/src/components/TryOut/Deployment/utils/resolve-budget-header';

describe('resolveBudgetHeaders', () => {
  test('adds the selected budget to the Advanced headers', () => {
    expect(resolveBudgetHeaders([{ key: 'X-Other', value: '1' }], 'projA/eng-alice')).toEqual([
      { key: 'X-Other', value: '1' },
      { key: BUDGET_HEADER, value: 'projA/eng-alice' },
    ]);
  });

  test('sends the selection alone when there are no Advanced headers', () => {
    expect(resolveBudgetHeaders(undefined, 'projA/eng-alice')).toEqual([
      { key: BUDGET_HEADER, value: 'projA/eng-alice' },
    ]);
  });

  test.each(['X-DIAL-BUDGET', 'x-dial-budget', 'X-Dial-Budget', '  x-dial-budget  '])(
    'lets an Advanced %s header win over the selection',
    (key) => {
      const headers = [{ key, value: 'projA/eng-bob' }];

      expect(resolveBudgetHeaders(headers, 'projA/eng-alice')).toEqual(headers);
    },
  );

  test('lets an Advanced budget header with a blank value win, as the admin entered it', () => {
    const headers = [{ key: BUDGET_HEADER, value: '' }];

    expect(resolveBudgetHeaders(headers, 'projA/eng-alice')).toEqual(headers);
  });

  test.each([undefined, null, ''])('adds nothing for the selection %s', (budgetId) => {
    expect(resolveBudgetHeaders([{ key: 'X-Other', value: '1' }], budgetId)).toEqual([{ key: 'X-Other', value: '1' }]);
  });

  test('returns an empty list for no headers and no selection', () => {
    expect(resolveBudgetHeaders()).toEqual([]);
  });

  test('does not mutate the input headers', () => {
    const headers = [{ key: 'X-Other', value: '1' }];

    const result = resolveBudgetHeaders(headers, 'projA/eng-alice');

    expect(headers).toEqual([{ key: 'X-Other', value: '1' }]);
    expect(result).not.toBe(headers);
  });
});
