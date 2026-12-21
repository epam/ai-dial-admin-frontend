import { ErrorI18nKey } from '@/src/constants/i18n';
import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import PageMaintenance from './PageMaintenance';

describe('PageMaintenance', () => {
  test('Should render the maintenance state as a landmark named by its heading', () => {
    render(<PageMaintenance />);
    expect(screen.getByRole('heading', { level: 1, name: ErrorI18nKey.MaintenanceInProgress })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: ErrorI18nKey.MaintenanceInProgress })).toHaveTextContent(
      `${ErrorI18nKey.SystemUnavailable} ${ErrorI18nKey.TryAgainLater}`,
    );
  });
});
