import { describe, expect, test } from 'vitest';

import { LinkTargetType } from '../../models';
import { parseLinkUrl, toLinkUrl } from '../link-url';

describe('toLinkUrl', () => {
  test.each([
    [LinkTargetType.Model, 'models/platform/m'],
    [LinkTargetType.Application, 'applications/platform/m'],
    [LinkTargetType.Router, 'routers/platform/m'],
    [LinkTargetType.Alias, 'aliases/platform/m'],
  ])('builds the platform form for %s', (type, url) => {
    expect(toLinkUrl(type, 'm')).toBe(url);
  });

  test('builds the public form for a stored alias', () => {
    expect(toLinkUrl(LinkTargetType.Alias, 'team', true)).toBe('aliases/public/team');
  });

  test('ignores the public flag on any other type', () => {
    expect(toLinkUrl(LinkTargetType.Model, 'm', true)).toBe('models/platform/m');
  });

  test('percent-encodes the name', () => {
    expect(toLinkUrl(LinkTargetType.Model, 'my model/1')).toBe('models/platform/my%20model%2F1');
  });
});

describe('parseLinkUrl', () => {
  test('round-trips every form', () => {
    expect(parseLinkUrl('routers/platform/r1')).toEqual({ type: LinkTargetType.Router, name: 'r1', isPublic: false });
    expect(parseLinkUrl('aliases/public/team')).toEqual({ type: LinkTargetType.Alias, name: 'team', isPublic: true });
  });

  test('decodes the name', () => {
    expect(parseLinkUrl('models/platform/my%20model%2F1')?.name).toBe('my model/1');
  });

  test('keeps an undecodable name as it is', () => {
    expect(parseLinkUrl('models/platform/100%')?.name).toBe('100%');
  });

  test.each([
    undefined,
    '',
    'models/platform',
    'models/platform/',
    'models/platform/a/b',
    'models/public/m',
    'files/platform/m',
    'toolsets/platform/m',
    'models/other/m',
  ])('returns undefined for %s', (url) => {
    expect(parseLinkUrl(url)).toBeUndefined();
  });
});
