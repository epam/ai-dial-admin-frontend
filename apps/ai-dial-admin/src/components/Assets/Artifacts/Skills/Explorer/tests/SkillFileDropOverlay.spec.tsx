import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import SkillFileDropOverlay from '../SkillFileDropOverlay';

describe('SkillFileDropOverlay', () => {
  test('shows the upload message while a file is dragged over', () => {
    render(<SkillFileDropOverlay isVisible />);

    expect(screen.getAllByText(SkillExplorerI18nKey.DropOverlayTitle).length).toBeGreaterThan(0);
    expect(screen.getAllByText(new RegExp(SkillExplorerI18nKey.DropOverlaySubtitle)).length).toBeGreaterThan(0);
  });

  test('shows nothing otherwise', () => {
    render(<SkillFileDropOverlay isVisible={false} />);

    expect(screen.queryByText(SkillExplorerI18nKey.DropOverlayTitle)).toBeNull();
    expect(screen.queryByText(SkillExplorerI18nKey.DropOverlaySubtitle)).toBeNull();
  });
});
