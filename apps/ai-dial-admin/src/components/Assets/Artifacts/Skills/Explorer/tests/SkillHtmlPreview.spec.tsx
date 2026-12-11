import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import SkillHtmlPreview from '../SkillHtmlPreview';

describe('SkillHtmlPreview', () => {
  test('draws the page from its source in a titled frame', () => {
    render(<SkillHtmlPreview html="<h1>msh html</h1>" />);

    expect(screen.getByTitle(SkillExplorerI18nKey.HtmlPreviewTitle).getAttribute('srcdoc')).toBe('<h1>msh html</h1>');
  });

  test('grants the frame no sandbox permission, so no script runs and the origin is opaque', () => {
    render(<SkillHtmlPreview html="<script>document.body.append('SCRIPT RAN')</script>" />);

    const frame = screen.getByTitle(SkillExplorerI18nKey.HtmlPreviewTitle);
    expect(frame.hasAttribute('sandbox')).toBe(true);
    expect(frame.getAttribute('sandbox')).toBe('');
  });
});
