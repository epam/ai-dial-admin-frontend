import { ErrorI18nKey } from '@/src/constants/i18n';
import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import Page403 from './Page403';

describe('Page403', () => {
  test('Should render the forbidden state as a landmark named by its heading', () => {
    render(<Page403 />);
    expect(screen.getByRole('heading', { level: 1, name: ErrorI18nKey.AccessForbidden })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: ErrorI18nKey.AccessForbidden })).toHaveTextContent(
      `${ErrorI18nKey.NoPermission} ${ErrorI18nKey.ContactAdmin}`,
    );
  });
});
