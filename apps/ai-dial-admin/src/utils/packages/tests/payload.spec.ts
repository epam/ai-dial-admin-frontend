import { describe, expect, test } from 'vitest';

import { toPackagePayload } from '@/src/utils/packages/payload';

describe('toPackagePayload', () => {
  test('keeps only the deployments and a filled description', () => {
    expect(toPackagePayload({ deployments: ['weak', 'strong'], description: 'Engineering' })).toEqual({
      deployments: ['weak', 'strong'],
      description: 'Engineering',
    });
  });

  test('drops fields a read adds, which Core rejects on a write', () => {
    const read = {
      name: 'eng',
      status: 'valid',
      _metadata: { name: 'eng', path: 'platform/eng' },
      deployments: ['weak'],
    };

    expect(toPackagePayload(read)).toEqual({ deployments: ['weak'] });
  });

  test('omits an empty or blank description', () => {
    expect(toPackagePayload({ deployments: ['weak'], description: '' })).toEqual({ deployments: ['weak'] });
    expect(toPackagePayload({ deployments: ['weak'], description: '   ' })).toEqual({ deployments: ['weak'] });
    expect(toPackagePayload({ deployments: ['weak'] })).toEqual({ deployments: ['weak'] });
  });

  test('sends an empty list when none is set, so Core answers its own 400', () => {
    expect(toPackagePayload({})).toEqual({ deployments: [] });
  });
});
