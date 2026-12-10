import { ThemePalette } from '@/src/models/theme';
import { JSONEditorThemeConfig } from '@/src/types/editor';
import { withAlpha } from '@/src/utils/themes/color';
import { isDarkPalette } from '@/src/utils/themes/get-theme-palette';

const TRANSPARENT = '#00000000';

export const buildEditorTheme = (palette: ThemePalette): JSONEditorThemeConfig => {
  const isDark = isDarkPalette(palette);
  const key = palette['text-accent-secondary'];
  const value = palette['text-accent-primary'];
  const bracket = palette['text-accent-tertiary'];
  const number = palette['text-visual-brown-2'];
  const keyword = palette['text-warning'];
  const text = palette['text-primary'];
  const muted = palette['controls-text-primary-disable'];
  const slider = palette['stroke-primary'];

  return {
    base: isDark ? 'vs-dark' : 'vs',
    inherit: false,
    rules: [
      { token: 'string.key.json', foreground: key },
      { token: 'string.value.json', foreground: value },
      { token: 'number', foreground: number },
      { token: 'keyword.json', foreground: keyword },
      { token: 'delimiter', foreground: text },
      { token: 'delimiter.bracket.json', foreground: bracket },
      { token: 'delimiter.parenthesis', foreground: bracket },
      { token: 'jsonata.string', foreground: value },
      { token: 'jsonata.string.escape', foreground: value },
      { token: 'jsonata.number', foreground: number },
      { token: 'jsonata.keyword', foreground: keyword },
      { token: 'jsonata.variable', foreground: key },
      { token: 'jsonata.variable.template', foreground: bracket },
      { token: 'jsonata.operator', foreground: text },
      { token: 'jsonata.bracket', foreground: bracket },
      { token: 'jsonata.comment', foreground: muted },
      // Monaco's SQL tokenizer; `number` and `delimiter` above already cover its numbers and punctuation.
      // Word operators (AND, IN, LIKE) come out as `operator`, so they take the keyword color.
      { token: 'keyword.sql', foreground: keyword },
      { token: 'keyword.block.sql', foreground: keyword },
      { token: 'keyword.choice.sql', foreground: keyword },
      { token: 'operator.sql', foreground: keyword },
      { token: 'predefined.sql', foreground: key },
      { token: 'string.sql', foreground: value },
      { token: 'identifier.quote.sql', foreground: bracket },
      { token: 'comment.sql', foreground: muted },
      { token: 'comment.quote.sql', foreground: muted },
    ],
    colors: {
      focusBorder: TRANSPARENT,
      'editor.foreground': text,
      'editor.background': palette[isDark ? 'bg-layer-2' : 'bg-layer-3'],
      'editorCursor.foreground': text,
      'editor.selectionBackground': withAlpha(palette['bg-accent-primary'], '2B'),
      'editor.lineHighlightBorder': TRANSPARENT,
      'editorLineNumber.foreground': muted,
      'editorBracketHighlight.foreground1': bracket,
      'editorBracketHighlight.foreground2': bracket,
      'editorBracketHighlight.foreground3': bracket,
      'editorBracketHighlight.foreground4': bracket,
      'editorBracketHighlight.foreground5': bracket,
      'editorBracketHighlight.foreground6': bracket,
      'editorBracketHighlight.unexpectedBracket.foreground': palette['text-error'],
      'scrollbarSlider.background': withAlpha(slider, '66'),
      'scrollbarSlider.hoverBackground': withAlpha(slider, '99'),
      'scrollbarSlider.activeBackground': withAlpha(slider, 'CC'),
      'minimapSlider.background': withAlpha(text, '1A'),
      'minimapSlider.hoverBackground': withAlpha(text, '33'),
      'minimapSlider.activeBackground': withAlpha(slider, 'CC'),
      'diffEditor.insertedTextBackground': palette['bg-success'],
      'diffEditor.removedTextBackground': palette['bg-error'],
      'diffEditor.insertedTextBorder': palette['text-success'],
      'diffEditor.removedTextBorder': palette['stroke-error'],
      'diffEditor.insertedLineBackground': TRANSPARENT,
      'diffEditor.removedLineBackground': TRANSPARENT,
    },
  };
};
