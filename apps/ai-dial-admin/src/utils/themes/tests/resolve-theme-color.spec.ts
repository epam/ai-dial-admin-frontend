import { describe, expect, test } from 'vitest';

import { resolveThemeColor } from '@/src/utils/themes/resolve-theme-color';

describe('resolveThemeColor', () => {
  test('returns the value of the token a legacy key points at', () => {
    const colors = { 'bg-layer-2': '#111111', 'bg-layer-raised': '#222222' };

    expect(resolveThemeColor(colors, 'bg-layer-2')).toBe('#222222');
  });

  test('returns the legacy key’s own value when its token is not served', () => {
    expect(resolveThemeColor({ 'bg-layer-2': '#111111' }, 'bg-layer-2')).toBe('#111111');
  });

  test('returns the value under a key that has no newer token', () => {
    expect(resolveThemeColor({ 'text-primary': '#333333' }, 'text-primary')).toBe('#333333');
  });

  test('returns undefined when neither the key nor its token is served', () => {
    expect(resolveThemeColor({}, 'bg-layer-2')).toBeUndefined();
  });
});
