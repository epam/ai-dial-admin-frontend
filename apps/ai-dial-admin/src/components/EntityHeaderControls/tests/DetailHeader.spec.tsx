import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test } from 'vitest';

import DetailHeader from '@/src/components/EntityHeaderControls/DetailHeader';
import { EntityFieldsI18nKey, HeaderI18nKey, ReadOnlyI18nKey } from '@/src/constants/i18n';
import { HelpTopicProvider } from '@/src/context/HelpTopicContext';
import { appContextMock } from '@/test-mocks/app-context';
import { navigationMock } from '@/test-mocks/navigation';

describe('DetailHeader', () => {
  beforeEach(() => {
    navigationMock.setPathname('/models/model-1');
  });

  test('places copy, badges, read-only status, actions and Help in order', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    render(
      <HelpTopicProvider docLink="https://example.com">
        <DetailHeader statusBadges={<span>Valid</span>}>
          <button>Action</button>
        </DetailHeader>
      </HelpTopicProvider>,
    );

    const copy = screen.getByRole('button', { name: `copy ${EntityFieldsI18nKey.id}` });
    expect(copy.parentElement).toHaveClass('shrink-0');
    const badge = screen.getByText('Valid');
    const readOnly = screen.getByText(ReadOnlyI18nKey.BadgeLabel);
    const action = screen.getByRole('button', { name: 'Action' });
    const help = screen.getByRole('button', { name: HeaderI18nKey.Help });
    expect(copy.compareDocumentPosition(badge) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(badge.compareDocumentPosition(readOnly) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(action.compareDocumentPosition(help) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(readOnly.closest('.hidden')).toHaveClass('lg:flex');
    expect(help.closest('.hidden')).toHaveClass('lg:flex');
    expect(action.closest('header')).toHaveClass('h-16', 'px-6', 'items-center');
    expect(action.parentElement).toHaveClass('min-w-0', 'lg:shrink-0');
  });

  test('omits the read-only status and Help when they do not apply', () => {
    render(<DetailHeader />);

    expect(screen.queryByText(ReadOnlyI18nKey.BadgeLabel)).toBeNull();
    expect(screen.queryByRole('button', { name: HeaderI18nKey.Help })).toBeNull();
  });

  test('hides page Help during Try Out and restores it afterwards', () => {
    let isTryOutOpen = true;
    appContextMock.use(() => ({ sidebar: { isTryOutOpen } }));
    const { rerender } = render(
      <HelpTopicProvider docLink="https://example.com">
        <DetailHeader />
      </HelpTopicProvider>,
    );
    expect(screen.queryByRole('button', { name: HeaderI18nKey.Help })).toBeNull();
    isTryOutOpen = false;
    rerender(
      <HelpTopicProvider docLink="https://example.com">
        <DetailHeader />
      </HelpTopicProvider>,
    );
    expect(screen.getByRole('button', { name: HeaderI18nKey.Help })).toBeInTheDocument();
  });
});
