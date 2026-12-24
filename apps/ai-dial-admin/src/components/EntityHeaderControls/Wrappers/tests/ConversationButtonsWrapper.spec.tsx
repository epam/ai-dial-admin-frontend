import { appContextMock } from '@/test-mocks/app-context';
import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import ConversationButtonsWrapper from '@/src/components/EntityHeaderControls/Wrappers/ConversationButtonsWrapper';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';

vi.mock('@/src/hooks/use-is-mobile-screen', () => ({ useIsMobileScreen: () => false }));
vi.mock('@/src/hooks/use-is-tablet-screen', () => ({
  useIsOnlyTabletScreen: () => false,
  useIsTabletScreen: () => false,
}));

const renderWrapper = () =>
  render(
    <ConversationButtonsWrapper view={ApplicationRoute.Conversations} entity={{ name: 'chat' }} onRemove={vi.fn()}>
      <a href="https://example.com">extra-link</a>
    </ConversationButtonsWrapper>,
  );

describe('ConversationButtonsWrapper', () => {
  test('renders Delete and its children for a caller who can write', () => {
    renderWrapper();

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Delete })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'extra-link' })).toBeTruthy();
  });

  test('renders neither Delete nor its children in read-only mode', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderWrapper();

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Delete })).toBeNull();
    expect(screen.queryByRole('link', { name: 'extra-link' })).toBeNull();
  });
});
