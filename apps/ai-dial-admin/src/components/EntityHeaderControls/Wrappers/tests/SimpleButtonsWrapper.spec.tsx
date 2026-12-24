import { appContextMock } from '@/test-mocks/app-context';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import SimpleButtonsWrapper from '@/src/components/EntityHeaderControls/Wrappers/SimpleButtonsWrapper';
import { AssetsFolderContextReader } from '@/src/context/assets/AssetsFolderContext';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';

vi.mock('@/src/hooks/use-is-mobile-screen', () => ({ useIsMobileScreen: () => false }));
vi.mock('@/src/hooks/use-is-tablet-screen', () => ({
  useIsOnlyTabletScreen: () => false,
  useIsTabletScreen: () => false,
}));

// Captures the getAssetContext prop passed through by SimpleButtonsWrapper.
vi.mock('@/src/components/EntityView/Modals/Delete/Delete', () => ({
  default: ({ getAssetContext }: { getAssetContext?: () => { fetchFiles: () => void; filePath: string } }) => (
    <div>
      <span>received-getAssetContext:{String(!!getAssetContext)}</span>
      <button onClick={() => getAssetContext?.().fetchFiles()}>invoke-getAssetContext</button>
    </div>
  ),
}));

const baseProps = {
  view: ApplicationRoute.PlatformModels,
  entity: { name: 'example-from-admin' },
  isChanged: false,
  onDiscard: vi.fn(),
  onSave: vi.fn(),
  onRemove: vi.fn(),
};

const openDeleteModal = async () => {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Delete }));
  return user;
};

beforeEach(() => {
  appContextMock.set({ isReadOnlyAdmin: false });
});

describe('SimpleButtonsWrapper :: read-only role', () => {
  test('does not offer save or delete controls for a read-only role', () => {
    appContextMock.set({ isReadOnlyAdmin: true });

    const { rerender } = render(<SimpleButtonsWrapper {...baseProps} view={ApplicationRoute.PlatformRoles} />);
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Delete })).toBeNull();

    rerender(<SimpleButtonsWrapper {...baseProps} view={ApplicationRoute.PlatformRoles} isChanged />);
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Save })).toBeNull();
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Discard })).toBeNull();
  });
});

describe('SimpleButtonsWrapper :: getAssetContext forwarding', () => {
  test('forwards getAssetContext to DeleteConfirmationModal when provided', async () => {
    const fetchFiles = vi.fn();
    // The fake carries only what the wrapper forwards; the cast happens once, here.
    const assetContext = { fetchFiles, filePath: 'platform/' } as unknown as AssetsFolderContextReader;
    const getAssetContext = vi.fn<() => AssetsFolderContextReader>(() => assetContext);

    render(<SimpleButtonsWrapper {...baseProps} getAssetContext={getAssetContext} />);

    const user = await openDeleteModal();
    expect(screen.getByText('received-getAssetContext:true')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'invoke-getAssetContext' }));
    expect(fetchFiles).toHaveBeenCalled();
  });

  test('passes undefined getAssetContext when not provided', async () => {
    render(<SimpleButtonsWrapper {...baseProps} />);

    await openDeleteModal();
    expect(screen.getByText('received-getAssetContext:false')).toBeInTheDocument();
  });
});

describe('SimpleButtonsWrapper :: isSaving', () => {
  test('disables Save while isSaving is true, so a spammed click cannot fire a second save', () => {
    render(<SimpleButtonsWrapper {...baseProps} isChanged isSaving />);

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeDisabled();
  });

  test('leaves Save enabled once isSaving clears, following isValid as before', () => {
    render(<SimpleButtonsWrapper {...baseProps} isChanged isSaving={false} />);

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeEnabled();
  });

  test('leaves Save enabled when isSaving is omitted, unchanged for callers that do not guard saves', () => {
    render(<SimpleButtonsWrapper {...baseProps} isChanged />);

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeEnabled();
  });
});

describe('SimpleButtonsWrapper :: isSaveDisabled', () => {
  test('disables Save but not Discard while isSaveDisabled is true', () => {
    render(<SimpleButtonsWrapper {...baseProps} isChanged isSaveDisabled />);

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeDisabled();
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Discard })).toBeEnabled();
  });

  test('leaves Save enabled when isSaveDisabled is false or omitted', () => {
    const { rerender } = render(<SimpleButtonsWrapper {...baseProps} isChanged isSaveDisabled={false} />);
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeEnabled();

    rerender(<SimpleButtonsWrapper {...baseProps} isChanged />);
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeEnabled();
  });
});

describe('SimpleButtonsWrapper :: children', () => {
  test('renders children beside Delete and drops them once the entity has unsaved changes', () => {
    const { rerender } = render(
      <SimpleButtonsWrapper {...baseProps}>
        <a href="https://example.com">extra-link</a>
      </SimpleButtonsWrapper>,
    );
    expect(screen.getByRole('link', { name: 'extra-link' })).toBeInTheDocument();

    rerender(
      <SimpleButtonsWrapper {...baseProps} isChanged>
        <a href="https://example.com">extra-link</a>
      </SimpleButtonsWrapper>,
    );
    expect(screen.queryByRole('link', { name: 'extra-link' })).toBeNull();
  });

  test('keeps actions mounted but hidden during Try Out and preserves Save and Discard', () => {
    appContextMock.use(() => ({ sidebar: { isTryOutOpen: true } }));
    const { rerender } = render(
      <SimpleButtonsWrapper {...baseProps}>
        <button>Try out trigger</button>
      </SimpleButtonsWrapper>,
    );
    expect(screen.queryByRole('button', { name: 'Try out trigger' })).toBeNull();
    expect(screen.getByText('Try out trigger')).not.toBeVisible();
    rerender(
      <SimpleButtonsWrapper {...baseProps} isChanged>
        <button>Try out trigger</button>
      </SimpleButtonsWrapper>,
    );
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Discard })).toBeInTheDocument();
    expect(screen.getByText('Try out trigger')).not.toBeVisible();
  });
});
