import { describe, expect, test } from 'vitest';

import { isDarkColor, isHexColor, withAlpha } from '@/src/utils/themes/color';

describe('isHexColor', () => {
  test.each(['#1B212D', '#fcfcfc', '#070813CC'])('accepts the six- or eight-digit hex %s', (value) => {
    expect(isHexColor(value)).toBe(true);
  });

  test.each([undefined, '', '#FFF', '1B212D', 'rgb(27, 33, 45)', 'linear-gradient(#1B212D, #FCFCFC)', '#1B212G'])(
    'rejects %j',
    (value) => {
      expect(isHexColor(value)).toBe(false);
    },
  );
});

describe('withAlpha', () => {
  test('appends the alpha to a six-digit color', () => {
    expect(withAlpha('#5C8DEA', '2B')).toBe('#5C8DEA2B');
  });

  test('replaces the alpha of an eight-digit color', () => {
    expect(withAlpha('#5C8DEACC', '2B')).toBe('#5C8DEA2B');
  });
});

describe('isDarkColor', () => {
  test.each(['#000000', '#10151E', '#757575', '#0000FF'])('treats %s as dark', (color) => {
    expect(isDarkColor(color)).toBe(true);
  });

  test.each(['#FFFFFF', '#F5F7FA', '#777777', '#FFFF00'])('treats %s as light', (color) => {
    expect(isDarkColor(color)).toBe(false);
  });

  test('ignores the alpha channel', () => {
    expect(isDarkColor('#10151E00')).toBe(true);
  });
});
