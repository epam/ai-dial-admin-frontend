import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import TableStatusBadge from '@/src/components/Analytics/Tables/TableStatusBadge';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { TableStatus } from '@/src/models/analytics/table';

describe('TableStatusBadge', () => {
  test.each([
    [TableStatus.Pending, AnalyticsTablesI18nKey.StatusPending, 'text-warning'],
    [TableStatus.Active, AnalyticsTablesI18nKey.StatusActive, 'text-success'],
    [TableStatus.Failed, AnalyticsTablesI18nKey.StatusFailed, 'text-error'],
  ])('renders a %s table with its label in its tone', (status, label, tone) => {
    render(<TableStatusBadge status={status} />);

    expect(screen.getByText(label).className).toContain(tone);
  });

  test('renders nothing for a table without a status', () => {
    const { container } = render(<TableStatusBadge />);

    expect(container).toBeEmptyDOMElement();
  });
});
