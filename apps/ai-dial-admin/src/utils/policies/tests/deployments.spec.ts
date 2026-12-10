import { describe, expect, test } from 'vitest';

import { DeploymentsMode } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import {
  ALL_DEPLOYMENTS,
  deploymentsToObject,
  isDeploymentsValid,
  isPackageReference,
  normalizeDeployments,
  objectToDeployments,
  toPackageReference,
} from '@/src/utils/policies/deployments';

describe('normalizeDeployments', () => {
  test('keeps only the fields of the chosen mode', () => {
    const stale = { names: ['m1'], packageName: 'eng' };

    expect(normalizeDeployments({ ...stale, mode: DeploymentsMode.All })).toEqual(ALL_DEPLOYMENTS);
    expect(normalizeDeployments({ ...stale, mode: DeploymentsMode.Specific })).toEqual({
      mode: DeploymentsMode.Specific,
      names: ['m1'],
    });
    expect(normalizeDeployments({ ...stale, mode: DeploymentsMode.Package })).toEqual({
      mode: DeploymentsMode.Package,
      names: [],
      packageName: 'eng',
    });
  });

  test('leaves an unsupported value as stored', () => {
    const unsupported = { mode: DeploymentsMode.Unsupported, names: [], rawObject: ['@a', 'b'] };

    expect(normalizeDeployments(unsupported)).toBe(unsupported);
  });
});

describe('isDeploymentsValid', () => {
  test('all models is always valid, a selection needs a name', () => {
    expect(isDeploymentsValid(ALL_DEPLOYMENTS)).toBe(true);
    expect(isDeploymentsValid({ mode: DeploymentsMode.Specific, names: [] })).toBe(false);
    expect(isDeploymentsValid({ mode: DeploymentsMode.Specific, names: ['m1'] })).toBe(true);
  });

  test('a package needs its name', () => {
    expect(isDeploymentsValid({ mode: DeploymentsMode.Package, names: [] })).toBe(false);
    expect(isDeploymentsValid({ mode: DeploymentsMode.Package, names: [], packageName: 'eng' })).toBe(true);
  });

  test('an unsupported stored object stays valid so other fields can be saved', () => {
    expect(isDeploymentsValid({ mode: DeploymentsMode.Unsupported, names: [], rawObject: ['@a', 'm'] })).toBe(true);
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

  test('a package is written as one "@name" string', () => {
    expect(deploymentsToObject({ mode: DeploymentsMode.Package, names: ['m1'], packageName: 'eng' })).toBe('@eng');
  });

  test('an unsupported object is written back as stored', () => {
    const rawObject = ['@a', 'm'];
    expect(deploymentsToObject({ mode: DeploymentsMode.Unsupported, names: [], rawObject })).toBe(rawObject);
  });

  test('an unsupported draft without a stored object falls back to all models', () => {
    expect(deploymentsToObject({ mode: DeploymentsMode.Unsupported, names: [] })).toBe('*');
  });
});

describe('objectToDeployments', () => {
  test('"*" or nothing reads as all models', () => {
    expect(objectToDeployments('*')).toBe(ALL_DEPLOYMENTS);
    expect(objectToDeployments(undefined)).toBe(ALL_DEPLOYMENTS);
  });

  test('a list of names reads as a selection', () => {
    expect(objectToDeployments(['m1', 'm2'])).toEqual({ mode: DeploymentsMode.Specific, names: ['m1', 'm2'] });
  });

  test('a lone name reads as a one-name selection', () => {
    expect(objectToDeployments('m1')).toEqual({ mode: DeploymentsMode.Specific, names: ['m1'] });
  });

  test('one "@name" reads as a package, as a string or as a one-entry list', () => {
    const expected = { mode: DeploymentsMode.Package, names: [], packageName: 'eng' };
    expect(objectToDeployments('@eng')).toEqual(expected);
    expect(objectToDeployments(['@eng'])).toEqual(expected);
  });

  test('a package mixed with names is unsupported and keeps the stored list', () => {
    const object = ['@eng', 'm1'];
    expect(objectToDeployments(object)).toEqual({ mode: DeploymentsMode.Unsupported, names: [], rawObject: object });
  });

  test('several packages are unsupported', () => {
    expect(objectToDeployments(['@a', '@b']).mode).toBe(DeploymentsMode.Unsupported);
  });

  test('a bare "@" has no package name and is unsupported', () => {
    expect(objectToDeployments('@')).toEqual({ mode: DeploymentsMode.Unsupported, names: [], rawObject: '@' });
  });

  test('every stored form survives a round trip', () => {
    ['*', '@eng', ['m1', 'm2'], ['@a', 'm'], ['@a', '@b']].forEach((object) => {
      const written = deploymentsToObject(objectToDeployments(object));
      expect(written).toEqual(object);
    });
  });
});

describe('package references', () => {
  test('tell a package from a name and build one from a name', () => {
    expect(isPackageReference('@eng')).toBe(true);
    expect(isPackageReference('eng')).toBe(false);
    expect(toPackageReference('eng')).toBe('@eng');
  });
});
