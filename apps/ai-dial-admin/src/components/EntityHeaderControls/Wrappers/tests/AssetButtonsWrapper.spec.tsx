import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import AssetButtonsWrapper from '@/src/components/EntityHeaderControls/Wrappers/AssetButtonsWrapper';
import { AssetWithVersion } from '@/src/models/dial/deployment-asset';
import { ApplicationRoute } from '@/src/types/routes';
import { appContextMock } from '@/test-mocks/app-context';
import { ButtonsI18nKey } from '@/src/constants/i18n';

vi.mock('@/src/hooks/use-is-mobile-screen', () => ({ useIsMobileScreen: () => false }));
vi.mock('@/src/hooks/use-is-tablet-screen', () => ({
  useIsOnlyTabletScreen: () => false,
  useIsTabletScreen: () => false,
}));

const baseProps = {
  view: ApplicationRoute.AssetsApplications,
  entity: { name: 'an-app' } as AssetWithVersion,
  isChanged: false,
  onDiscard: vi.fn(),
  onSave: vi.fn(),
  onRemove: vi.fn(),
};

const renderWrapper = (props?: Partial<typeof baseProps>) =>
  render(
    <AssetButtonsWrapper {...baseProps} {...props}>
      <a href="https://example.com">extra-link</a>
    </AssetButtonsWrapper>,
  );

describe('AssetButtonsWrapper :: children', () => {
  test('renders children beside Delete in the normal state', () => {
    renderWrapper();

    expect(screen.getByRole('link', { name: 'extra-link' })).toBeInTheDocument();
  });

  test('drops the children once the entity has unsaved changes', () => {
    renderWrapper({ isChanged: true });

    expect(screen.queryByRole('link', { name: 'extra-link' })).toBeNull();
  });

  test('hides actions without unmounting them and keeps edit controls available during Try Out', () => {
    appContextMock.use(() => ({ sidebar: { isTryOutOpen: true } }));
    const { rerender } = renderWrapper();
    expect(screen.getByText('extra-link')).not.toBeVisible();
    rerender(
      <AssetButtonsWrapper {...baseProps} isChanged>
        <a href="https://example.com">extra-link</a>
      </AssetButtonsWrapper>,
    );
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Discard })).toBeInTheDocument();
    expect(screen.getByText('extra-link')).not.toBeVisible();
  });
});
