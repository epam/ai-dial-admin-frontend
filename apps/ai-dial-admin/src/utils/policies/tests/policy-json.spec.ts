import { describe, expect, test } from 'vitest';

import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyKind } from '@/src/models/dial/policy';
import { PolicyJsonError } from '@/src/models/dial/policy-json';
import { fromPolicyText, isPlainObject, policyFromWire, policyToWire } from '@/src/utils/policies/policy-json';

const DRAFT: PolicyDraft = {
  costObject: 'team-a',
  priority: 30,
  limits: [{ window: LimitWindow.Month, amount: 200 }],
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};

describe('isPlainObject', () => {
  test.each([
    [{}, true],
    [[], false],
    [null, false],
    ['text', false],
    [undefined, false],
  ])('tells %j apart as %s', (value, expected) => {
    expect(isPlainObject(value)).toBe(expected);
  });
});

describe('policyToWire', () => {
  test('shows the policy as Core stores it, with its priority', () => {
    expect(policyToWire(DRAFT)).toEqual({
      kind: 'budget',
      quantity: 'cost',
      priority: 30,
      object: '*',
      per: ['subject'],
      cost: { month: 200 },
    });
  });

  test('shows the default priority for a policy that was never read', () => {
    expect(policyToWire({ ...DRAFT, priority: undefined }).priority).toBe(10);
  });
});

describe('policyFromWire', () => {
  test('reads back what policyToWire shows', () => {
    expect(policyFromWire(policyToWire(DRAFT), DRAFT)).toEqual({ value: DRAFT, errors: [] });
  });

  test('reads an edited limit, model list and sharing', () => {
    const { value } = policyFromWire(
      { priority: 30, cost: { day: 5, month: 50 }, object: ['m1', 'm2'], per: ['subject', 'object'] },
      DRAFT,
    );

    expect(value).toEqual({
      ...DRAFT,
      limits: [
        { window: LimitWindow.Month, amount: 50 },
        { window: LimitWindow.Day, amount: 5 },
      ],
      deployments: { mode: DeploymentsMode.Specific, names: ['m1', 'm2'] },
      sharing: { isPerSubject: true, isPerObject: true },
    });
  });

  test('takes an edited priority', () => {
    expect(policyFromWire({ ...policyToWire(DRAFT), priority: 20 }, DRAFT).value?.priority).toBe(20);
  });

  test('keeps the current priority when the document has none', () => {
    expect(policyFromWire({ cost: { month: 1 } }, DRAFT).value?.priority).toBe(30);
  });

  test('maps the default it showed back to an unset priority', () => {
    const unread = { ...DRAFT, priority: undefined };

    expect(policyFromWire(policyToWire(unread), unread).value?.priority).toBeUndefined();
  });

  test('ignores an edited kind and quantity', () => {
    const { value } = policyFromWire({ ...policyToWire(DRAFT), kind: 'other', quantity: 'tokens' }, DRAFT);

    expect(value?.kind).toBeUndefined();
    expect(value?.quantity).toBeUndefined();
  });

  test('keeps an object and a per the form cannot express', () => {
    const wire = { ...policyToWire(DRAFT), object: ['@eng', 'm1'], per: ['subject', 'key'] };
    const { value } = policyFromWire(wire, DRAFT);

    expect(value?.deployments).toEqual({ mode: DeploymentsMode.Unsupported, names: [], rawObject: ['@eng', 'm1'] });
    expect(value?.sharing.rawPer).toEqual(['subject', 'key']);
    expect(policyToWire(value as PolicyDraft)).toEqual(
      expect.objectContaining({ object: ['@eng', 'm1'], per: ['subject', 'key'] }),
    );
  });

  test.each([[undefined], [null], ['text'], [[]]])('reports a policy that is %j as missing', (wire) => {
    expect(policyFromWire(wire, DRAFT)).toEqual({ errors: [PolicyJsonError.MissingPolicy] });
  });

  test.each([
    [{ priority: 'high' }, PolicyJsonError.InvalidPriority],
    [{ priority: null, cost: [] }, PolicyJsonError.InvalidCost],
    [{ cost: 'much' }, PolicyJsonError.InvalidCost],
    [{ object: 5 }, PolicyJsonError.InvalidObject],
    [{ object: [1] }, PolicyJsonError.InvalidObject],
    [{ per: 'subject' }, PolicyJsonError.InvalidPer],
  ])('rejects %j with %s', (wire, error) => {
    expect(policyFromWire(wire, DRAFT)).toEqual({ errors: [error] });
  });

  test('reports every malformed part at once', () => {
    expect(policyFromWire({ priority: 'x', cost: 1, per: 2 }, DRAFT).errors).toEqual([
      PolicyJsonError.InvalidCost,
      PolicyJsonError.InvalidPer,
      PolicyJsonError.InvalidPriority,
    ]);
  });
});

describe('policyFromWire — caps', () => {
  const CAP: PolicyDraft = { ...DRAFT, kind: PolicyKind.CAP, priority: undefined };

  test('shows a cap without a priority', () => {
    expect(policyToWire(CAP)).not.toHaveProperty('priority');
  });

  test('does not read a priority typed into a cap, nor reject a bad one', () => {
    expect(policyFromWire({ ...policyToWire(CAP), priority: 20 }, CAP).value?.priority).toBeUndefined();
    expect(policyFromWire({ ...policyToWire(CAP), priority: 'x' }, CAP).errors).toEqual([]);
  });
});

describe('fromPolicyText', () => {
  test('reads the text of the policy editor', () => {
    expect(fromPolicyText(JSON.stringify(policyToWire(DRAFT)), DRAFT)).toEqual({ value: DRAFT, errors: [] });
  });

  test('reports text that is not JSON', () => {
    expect(fromPolicyText('{', DRAFT)).toEqual({ errors: [PolicyJsonError.NotJson] });
    expect(fromPolicyText('', DRAFT)).toEqual({ errors: [PolicyJsonError.NotJson] });
  });

  test.each([['null'], ['[]'], ['"text"']])('treats %s as a policy that was removed', (text) => {
    expect(fromPolicyText(text, DRAFT)).toEqual({ errors: [PolicyJsonError.MissingPolicy] });
  });
});
