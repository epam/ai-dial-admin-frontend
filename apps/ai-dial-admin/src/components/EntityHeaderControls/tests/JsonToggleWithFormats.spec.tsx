import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import { ExportI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';

import JsonToggleWithFormats from '../JsonToggle/JsonToggleWithFormats';

describe('JsonToggleWithFormats', () => {
  const queryFormatSelect = () => screen.queryByLabelText(ExportI18nKey.ExportFormat);

  test('offers the Core and Admin formats while the editor is on', () => {
    render(<JsonToggleWithFormats view={ApplicationRoute.Applications} isEditorEnabled />);

    expect(queryFormatSelect()).toBeTruthy();
  });

  test.each([ApplicationRoute.PlatformPolicyAssignments, ApplicationRoute.PlatformKeys])(
    'offers no format for %s, which has one JSON shape',
    (view) => {
      render(<JsonToggleWithFormats view={view} isEditorEnabled />);

      expect(queryFormatSelect()).toBeNull();
    },
  );
});
