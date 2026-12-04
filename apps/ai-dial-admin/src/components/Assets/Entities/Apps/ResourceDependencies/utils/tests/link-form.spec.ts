import { describe, expect, test } from 'vitest';

import { LinkTargetType, ResourceAccess } from '@/src/models/dial/resource-dependency';
import { fromTargetKey, toLink, toLinkFormValues, toTargetKey } from '../link-form';

describe('toLink', () => {
  test('builds the persisted shape: read-only, delegate, no required', () => {
    const link = toLink({ linkId: ' hidden ', type: LinkTargetType.Router, name: 'r1', isPublic: false });

    expect(link).toEqual({
      kind: 'dial.resourceLink',
      link_id: 'hidden',
      target: { url: 'routers/platform/r1' },
      access: [ResourceAccess.Read],
      delegate: true,
    });
    expect('required' in link).toBe(false);
  });

  test('builds the public form for a stored alias', () => {
    expect(toLink({ linkId: 'a', type: LinkTargetType.Alias, name: 'team', isPublic: true }).target.url).toBe(
      'aliases/public/team',
    );
  });

  test('keeps the raw URL when no target was picked', () => {
    expect(toLink({ linkId: 'a', name: '', isPublic: false, rawUrl: 'models/other/x' }).target.url).toBe(
      'models/other/x',
    );
  });
});

describe('toLinkFormValues', () => {
  test('resolves a link of Core’s form to a type and a decoded name', () => {
    expect(
      toLinkFormValues({
        kind: 'dial.resourceLink',
        link_id: 'a',
        target: { url: 'models/platform/my%20model' },
        access: [ResourceAccess.Read],
        delegate: true,
      }),
    ).toEqual({ linkId: 'a', type: LinkTargetType.Model, name: 'my model', isPublic: false });
  });

  test('keeps the raw URL of a link that is not of Core’s form, and of one with no target', () => {
    const base = { kind: 'dial.resourceLink', link_id: 'a', access: [], delegate: true };

    expect(toLinkFormValues({ ...base, target: { url: 'models/other/x' } }).rawUrl).toBe('models/other/x');
    expect(toLinkFormValues({ ...base } as never).rawUrl).toBe('');
  });
});

describe('target keys', () => {
  test('keep a stored alias apart from a platform one of the same name', () => {
    expect(toTargetKey('x', true)).not.toBe(toTargetKey('x', false));
  });

  test('round-trip a name that contains a slash', () => {
    expect(fromTargetKey(toTargetKey('a/b', true))).toEqual({ name: 'a/b', isPublic: true });
    expect(fromTargetKey(toTargetKey('a/b', false))).toEqual({ name: 'a/b', isPublic: false });
  });
});
