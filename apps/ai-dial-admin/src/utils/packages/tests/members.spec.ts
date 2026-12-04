import { describe, expect, test } from 'vitest';

import { getMemberLabel, isPublicAliasMember, toPublicAliasMember } from '@/src/utils/packages/members';

describe('package members', () => {
  test('a public alias is stored as its url', () => {
    expect(toPublicAliasMember('strong')).toBe('aliases/public/strong');
  });

  test('tells a public alias url from any other member', () => {
    expect(isPublicAliasMember('aliases/public/strong')).toBe(true);
    expect(isPublicAliasMember('strong')).toBe(false);
    expect(isPublicAliasMember('aliases/platform/strong')).toBe(false);
  });

  test('shows a public alias by its bare name and any other member as stored', () => {
    expect(getMemberLabel('aliases/public/strong')).toBe('strong');
    expect(getMemberLabel('gpt-4')).toBe('gpt-4');
    expect(getMemberLabel('')).toBe('');
  });

  test('the label of a stored url maps back to the same stored string', () => {
    const stored = toPublicAliasMember('hi-end');
    expect(toPublicAliasMember(getMemberLabel(stored))).toBe(stored);
  });
});
