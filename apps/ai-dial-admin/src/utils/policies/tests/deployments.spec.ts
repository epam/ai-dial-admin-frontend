import { describe, expect, test } from 'vitest';

import { DeploymentsMode } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import {
  ALL_DEPLOYMENTS,
  deploymentsToObject,
  isDeploymentsValid,
  objectToDeployments,
} from '@/src/utils/policies/deployments';

describe('isDeploymentsValid', () => {
  test('all models is always valid, a selection needs a name', () => {
    expect(isDeploymentsValid(ALL_DEPLOYMENTS)).toBe(true);
    expect(isDeploymentsValid({ mode: DeploymentsMode.Specific, names: [] })).toBe(false);
    expect(isDeploymentsValid({ mode: DeploymentsMode.Specific, names: ['m1'] })).toBe(true);
  });
});

describe('deploymentsToObject', () => {
  test('all models is "*" and a selection is its names', () => {
    expect(deploymentsToObject(ALL_DEPLOYMENTS)).toBe('*');
    expect(deploymentsToObject({ mode: DeploymentsMode.Specific, names: ['m1', 'm2'] })).toEqual(['m1', 'm2']);
  });

  test('names left over from a selection do not leak into all models', () => {
    expect(deploymentsToObject({ mode: DeploymentsMode.All, names: ['m1'] })).toBe('*');
  });
});

describe('objectToDeployments', () => {
  test('"*" or nothing reads as all models', () => {
    expect(objectToDeployments('*')).toBe(ALL_DEPLOYMENTS);
    expect(objectToDeployments(undefined)).toBe(ALL_DEPLOYMENTS);
  });

  test('a list reads as a selection', () => {
    expect(objectToDeployments(['m1', '@pkg'])).toEqual({ mode: DeploymentsMode.Specific, names: ['m1', '@pkg'] });
  });

  test('a lone name such as a package reference reads as a one-name selection', () => {
    expect(objectToDeployments('@pkg')).toEqual({ mode: DeploymentsMode.Specific, names: ['@pkg'] });
  });
});
