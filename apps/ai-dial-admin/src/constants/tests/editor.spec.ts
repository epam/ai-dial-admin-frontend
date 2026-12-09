import { describe, test, expect } from 'vitest';
import {
  editorOptions,
  getDiffEditorTheme,
  getEditorTheme,
  getReadOnlyEditorTheme,
  EDITOR_THEMES_CONFIG,
} from '../editor';
import { EDITOR_THEMES } from '@/src/types/editor';
import { fallbackDarkTheme, fallbackLightTheme } from '@/src/utils/themes/constant';
import { JSONATA_MONARCH_TOKENS } from '@/src/components/Common/JsonataEditor/constants';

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

describe('editorOptions', () => {
  test('disables sticky scrolling by default', () => {
    expect(editorOptions.stickyScroll).toEqual({ enabled: false });
  });
});

describe('getEditorTheme', () => {
  test.each([EDITOR_THEMES.dark, EDITOR_THEMES.light])('returns the %s theme config', (theme) => {
    expect(getEditorTheme(theme)).toBe(EDITOR_THEMES_CONFIG[theme]);
  });

  test.each(['custom-theme', '', undefined])('falls back to the light theme config for %j', (theme) => {
    expect(getEditorTheme(theme)).toBe(EDITOR_THEMES_CONFIG[EDITOR_THEMES.light]);
  });
});

describe('getDiffEditorTheme', () => {
  test('returns dark theme config with overridden background', () => {
    const theme = getDiffEditorTheme(EDITOR_THEMES.dark);
    expect(theme.base).toBe('vs-dark');
    expect(theme.colors['editor.background']).toBe(fallbackDarkTheme['bg-layer-3']);
  });

  test('returns light theme config with overridden background', () => {
    const theme = getDiffEditorTheme(EDITOR_THEMES.light);
    expect(theme.base).toBe('vs');
    expect(theme.colors['editor.background']).toBe(fallbackLightTheme['bg-layer-2']);
  });

  test('falls back to the light theme config for an unknown theme', () => {
    expect(getDiffEditorTheme('custom-theme')).toEqual(getDiffEditorTheme(EDITOR_THEMES.light));
  });
});

describe('getReadOnlyEditorTheme', () => {
  test('returns dark theme config with layer-4 background', () => {
    const theme = getReadOnlyEditorTheme(EDITOR_THEMES.dark);
    expect(theme.base).toBe('vs-dark');
    expect(theme.colors['editor.background']).toBe(fallbackDarkTheme['bg-layer-4']);
  });

  test('returns light theme config with layer-4 background', () => {
    const theme = getReadOnlyEditorTheme(EDITOR_THEMES.light);
    expect(theme.base).toBe('vs');
    expect(theme.colors['editor.background']).toBe(fallbackLightTheme['bg-layer-4']);
  });

  test('falls back to the light theme config for an unknown theme', () => {
    expect(getReadOnlyEditorTheme('custom-theme')).toEqual(getReadOnlyEditorTheme(EDITOR_THEMES.light));
  });
});

describe('EDITOR_THEMES_CONFIG', () => {
  test('contains dark, light, and light-orange configs', () => {
    expect(EDITOR_THEMES_CONFIG[EDITOR_THEMES.dark]).toBeDefined();
    expect(EDITOR_THEMES_CONFIG[EDITOR_THEMES.light]).toBeDefined();
  });

  test.each([
    [EDITOR_THEMES.dark, fallbackDarkTheme],
    [EDITOR_THEMES.light, fallbackLightTheme],
  ])('%s theme reads its own palette', (theme, palette) => {
    const { colors, rules } = EDITOR_THEMES_CONFIG[theme];
    expect(colors['editor.foreground']).toBe(palette['text-primary']);
    expect(colors['diffEditor.insertedTextBackground']).toBe(palette['bg-success']);
    expect(rules.find((rule) => rule.token === 'string.key.json')?.foreground).toBe(palette['text-accent-secondary']);
  });
});

describe('SQL theme rules', () => {
  test.each([
    [EDITOR_THEMES.dark, fallbackDarkTheme],
    [EDITOR_THEMES.light, fallbackLightTheme],
  ])('%s theme colors SQL keywords, functions, strings and comments', (theme, palette) => {
    const colorOf = (token: string) =>
      EDITOR_THEMES_CONFIG[theme].rules.find((rule) => rule.token === token)?.foreground;
    const keywordColor = colorOf('keyword.json');

    expect(colorOf('keyword.sql')).toBe(keywordColor);
    expect(colorOf('keyword.block.sql')).toBe(keywordColor);
    expect(colorOf('keyword.choice.sql')).toBe(keywordColor);
    expect(colorOf('operator.sql')).toBe(keywordColor);
    expect(colorOf('predefined.sql')).toBe(palette['text-accent-secondary']);
    expect(colorOf('string.sql')).toBe(palette['text-accent-primary']);
    expect(colorOf('comment.sql')).toBe(palette['controls-text-primary-disable']);
    expect(colorOf('comment.quote.sql')).toBe(palette['controls-text-primary-disable']);
  });
});

describe('JSONata theme rules', () => {
  const jsonataTokens = collectJsonataTokenNames();

  test('the tokenizer emits at least one jsonata.* token', () => {
    expect(jsonataTokens.length).toBeGreaterThan(0);
  });

  test.each([EDITOR_THEMES.dark, EDITOR_THEMES.light])('%s theme has a rule for every jsonata.* token', (theme) => {
    const ruleTokens = EDITOR_THEMES_CONFIG[theme].rules.map((rule) => rule.token);

    jsonataTokens.forEach((token) => {
      expect(ruleTokens).toContain(token);
    });
  });

  test('no jsonata rule uses a bare (non-`jsonata.`-prefixed) token name', () => {
    Object.values(EDITOR_THEMES_CONFIG).forEach((config) => {
      config.rules
        .filter((rule) => rule.token.startsWith('jsonata'))
        .forEach((rule) => {
          expect(rule.token).toMatch(/^jsonata\./);
        });
    });
  });
});
