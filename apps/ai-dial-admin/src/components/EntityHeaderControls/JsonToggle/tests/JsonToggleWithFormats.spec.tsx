import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import JsonToggleWithFormats from '@/src/components/EntityHeaderControls/JsonToggle/JsonToggleWithFormats';
import { ExportI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';

describe('JsonToggleWithFormats', () => {
  test('offers the export format select in the editor for an entity with a Core format', () => {
    render(<JsonToggleWithFormats view={ApplicationRoute.Applications} isEditorEnabled />);

    expect(screen.getByRole('combobox', { name: ExportI18nKey.ExportFormat })).toBeTruthy();
  });

  test('offers no format select for an inference package, which has only its Core record', () => {
    render(<JsonToggleWithFormats view={ApplicationRoute.PlatformInferencePackages} isEditorEnabled />);

    expect(screen.queryByRole('combobox', { name: ExportI18nKey.ExportFormat })).toBeNull();
  });
});
