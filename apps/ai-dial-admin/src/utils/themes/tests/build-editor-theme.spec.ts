import { describe, expect, test } from 'vitest';

import { JSONATA_MONARCH_TOKENS } from '@/src/components/Common/JsonataEditor/constants';
import { ThemePalette } from '@/src/models/theme';
import { buildEditorTheme } from '@/src/utils/themes/build-editor-theme';
import { fallbackDarkTheme, fallbackLightTheme } from '@/src/utils/themes/constant';

const PALETTES: [string, ThemePalette][] = [
  ['dark', fallbackDarkTheme],
  ['light', fallbackLightTheme],
];

const colorOf = (palette: ThemePalette, token: string) =>
  buildEditorTheme(palette).rules.find((rule) => rule.token === token)?.foreground;

const collectJsonataTokenNames = (): string[] => {
  const names = new Set<string>();
  Object.values(JSONATA_MONARCH_TOKENS.tokenizer).forEach((rules) => {
    rules.forEach((rule) => {
      const action = Array.isArray(rule) ? rule[1] : undefined;
      if (typeof action === 'string' && action.startsWith('jsonata')) {
        names.add(action);
      } else if (action && typeof action === 'object' && 'cases' in action) {
        Object.values((action as { cases: Record<string, string> }).cases).forEach((token) => {
          if (typeof token === 'string' && token.startsWith('jsonata')) {
            names.add(token);
          }
        });
      }
    });
  });
  return [...names];
};

describe('buildEditorTheme', () => {
  test('uses the dark Monaco base and the raised surface for a dark palette', () => {
    const theme = buildEditorTheme(fallbackDarkTheme);

    expect(theme.base).toBe('vs-dark');
    expect(theme.colors['editor.background']).toBe(fallbackDarkTheme['bg-layer-2']);
  });

  test('uses the light Monaco base and the sunken surface for a light palette', () => {
    const theme = buildEditorTheme(fallbackLightTheme);

    expect(theme.base).toBe('vs');
    expect(theme.colors['editor.background']).toBe(fallbackLightTheme['bg-layer-3']);
  });

  test('decides the base by the palette’s surface, whatever theme it came from', () => {
    const palette: ThemePalette = { ...fallbackLightTheme, 'bg-layer-1': '#0A0A0A', 'bg-layer-2': '#141414' };

    const theme = buildEditorTheme(palette);

    expect(theme.base).toBe('vs-dark');
    expect(theme.colors['editor.background']).toBe('#141414');
  });

  test.each(PALETTES)('reads every surface and diff color of the %s palette', (_name, palette) => {
    const { colors } = buildEditorTheme(palette);

    expect(colors['editor.foreground']).toBe(palette['text-primary']);
    expect(colors['editorLineNumber.foreground']).toBe(palette['controls-text-primary-disable']);
    expect(colors['editor.selectionBackground']).toBe(`${palette['bg-accent-primary']}2B`);
    expect(colors['scrollbarSlider.background']).toBe(`${palette['stroke-primary']}66`);
    expect(colors['diffEditor.insertedTextBackground']).toBe(palette['bg-success']);
    expect(colors['diffEditor.removedTextBackground']).toBe(palette['bg-error']);
  });

  test('replaces the alpha of a served color that already carries one', () => {
    const palette: ThemePalette = { ...fallbackDarkTheme, 'bg-accent-primary': '#5C8DEACC' };

    expect(buildEditorTheme(palette).colors['editor.selectionBackground']).toBe('#5C8DEA2B');
  });

  test.each(PALETTES)('colors every JSON syntax role from a token of the %s palette', (_name, palette) => {
    expect(colorOf(palette, 'string.key.json')).toBe(palette['text-accent-secondary']);
    expect(colorOf(palette, 'string.value.json')).toBe(palette['text-accent-primary']);
    expect(colorOf(palette, 'delimiter.bracket.json')).toBe(palette['text-accent-tertiary']);
    expect(colorOf(palette, 'number')).toBe(palette['text-visual-brown-2']);
    expect(colorOf(palette, 'keyword.json')).toBe(palette['text-warning']);
    expect(colorOf(palette, 'delimiter')).toBe(palette['text-primary']);
  });

  test.each(PALETTES)('colors bracket pairs of every depth from the %s palette', (_name, palette) => {
    const { colors } = buildEditorTheme(palette);

    [1, 2, 3, 4, 5, 6].forEach((depth) => {
      expect(colors[`editorBracketHighlight.foreground${depth}`]).toBe(palette['text-accent-tertiary']);
    });
    expect(colors['editorBracketHighlight.unexpectedBracket.foreground']).toBe(palette['text-error']);
  });

  test.each(PALETTES)('colors SQL keywords, functions, strings and comments in the %s palette', (_name, palette) => {
    const keywordColor = colorOf(palette, 'keyword.json');

    expect(colorOf(palette, 'keyword.sql')).toBe(keywordColor);
    expect(colorOf(palette, 'keyword.block.sql')).toBe(keywordColor);
    expect(colorOf(palette, 'keyword.choice.sql')).toBe(keywordColor);
    expect(colorOf(palette, 'operator.sql')).toBe(keywordColor);
    expect(colorOf(palette, 'predefined.sql')).toBe(palette['text-accent-secondary']);
    expect(colorOf(palette, 'string.sql')).toBe(palette['text-accent-primary']);
    expect(colorOf(palette, 'comment.sql')).toBe(palette['controls-text-primary-disable']);
    expect(colorOf(palette, 'comment.quote.sql')).toBe(palette['controls-text-primary-disable']);
  });
});

describe('buildEditorTheme — JSONata rules', () => {
  const jsonataTokens = collectJsonataTokenNames();
  const ruleTokens = buildEditorTheme(fallbackDarkTheme).rules.map((rule) => rule.token);

  test('the tokenizer emits at least one jsonata.* token', () => {
    expect(jsonataTokens.length).toBeGreaterThan(0);
  });

  test('has a rule for every jsonata.* token the tokenizer emits', () => {
    jsonataTokens.forEach((token) => {
      expect(ruleTokens).toContain(token);
    });
  });

  test('prefixes every jsonata rule with `jsonata.`', () => {
    ruleTokens
      .filter((token) => token.startsWith('jsonata'))
      .forEach((token) => {
        expect(token).toMatch(/^jsonata\./);
      });
  });
});
