import { render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import QueryPageShell from '@/src/components/Analytics/QueryBuilder/SourcePanel/QueryPageShell';
import { MenuI18nKey } from '@/src/constants/i18n';

vi.mock('@/src/components/Analytics/QueryBuilder/SourcePanel/SourcePanel', () => ({
  default: () => <aside aria-label="source panel" />,
}));

describe('QueryPageShell', () => {
  test('heads the page with the shared Queries header', () => {
    render(<QueryPageShell>builder</QueryPageShell>);

    expect(
      within(screen.getByRole('banner')).getByRole('heading', { level: 1, name: MenuI18nKey.Queries }),
    ).toBeInTheDocument();
  });

  test('renders the source panel and the builder below the header', () => {
    render(<QueryPageShell>builder</QueryPageShell>);

    const header = screen.getByRole('banner');
    const builder = screen.getByText('builder');
    expect(screen.getByRole('complementary', { name: 'source panel' })).toBeInTheDocument();
    expect(header.compareDocumentPosition(builder) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
