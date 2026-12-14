import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import SystemRollback from '@/src/components/ActivityAudit/Rollback/SystemRollback';
import { RollbackI18nKey } from '@/src/constants/i18n';
import { appContextMock } from '@/test-mocks/app-context';
import { navigationMock } from '@/test-mocks/navigation';

vi.mock('@/src/hooks/use-protected-request', () => ({ useProtectedRequest: () => async () => ({ success: false }) }));
vi.mock('@/src/components/ActivityAudit/EntityGrid/EntityGrid', () => ({ default: () => <div>Audit grid</div> }));

describe('SystemRollback', () => {
  beforeEach(() => navigationMock.setPathname('/activity-audit/system-rollback'));

  test('renders the breadcrumb and rollback action in the detail header', () => {
    render(<SystemRollback />);

    const rollback = screen.getByRole('button', { name: RollbackI18nKey.Rollback });
    expect(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByText(RollbackI18nKey.Rollback),
    ).toBeTruthy();
    expect(rollback.parentElement).toHaveClass('max-lg:fixed', 'max-lg:bottom-0');
  });

  test('does not offer rollback to a read-only administrator', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    render(<SystemRollback />);

    expect(screen.queryByRole('button', { name: RollbackI18nKey.Rollback })).toBeNull();
  });
});
