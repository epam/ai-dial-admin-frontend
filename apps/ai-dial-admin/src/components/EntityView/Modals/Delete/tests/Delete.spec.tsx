import { notificationMock } from '@/test-mocks/notification';
import userEvent from '@testing-library/user-event';
import { fireEvent, render, screen } from '@testing-library/react';
import { useRouter } from 'next/navigation';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getPoliciesReferencingPackages } from '@/src/app/[lang]/platform-inference-packages/actions';
import { ApplicationRoute } from '@/src/types/routes';
import DeleteConfirmationModal from '@/src/components/EntityView/Modals/Delete/Delete';

const { showNotification } = notificationMock;

// The global `t()` mock returns the key as-is and drops interpolation params — override it here so
// the notification description embeds `entityId`, the only way to assert which key was passed.
vi.mock('@/src/locales/client', () => ({
  useI18n: () => (key: string, options?: Record<string, string>) => (options ? `${key}:${options.entityId}` : key),
  useCurrentLocale: () => 'en',
}));

vi.mock('@/src/app/[lang]/platform-inference-packages/actions', () => ({
  getPoliciesReferencingPackages: vi.fn(),
}));

describe('DeleteConfirmationModal :: platform-bucket notification', () => {
  beforeEach(() => {
    showNotification.mockClear();
  });

  const confirmDelete = () => fireEvent.click(screen.getByRole('button', { name: 'Buttons.Delete' }));

  test.each([ApplicationRoute.AssetsApplications, ApplicationRoute.AssetsToolsets])(
    'shows the plain name, not the full platform/ path, when a platform-bucket %s entity is removed',
    async (view) => {
      vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), refresh: vi.fn() } as unknown as ReturnType<
        typeof useRouter
      >);
      const onRemoveEntity = vi.fn().mockResolvedValue({ success: true });

      render(
        <DeleteConfirmationModal
          view={view}
          entity={{ name: 'pl_Ts', folderId: 'platform/', path: 'platform/pl_Ts' } as never}
          onRemoveEntity={onRemoveEntity}
          onCloseModal={vi.fn()}
        />,
      );

      confirmDelete();

      await vi.waitFor(() => expect(onRemoveEntity).toHaveBeenCalledWith('platform/pl_Ts', undefined));
      await vi.waitFor(() => expect(showNotification).toHaveBeenCalled());
      const notification = showNotification.mock.calls[0][0];
      expect(notification.description).not.toContain('platform/pl_Ts');
      expect(notification.description).toContain('pl_Ts');
    },
  );

  test.each([
    ['platform/assistant-v1', 'assistant-v1', 'platform/'],
    ['public/search-v1', 'search-v1', 'public/'],
  ])('deletes the alias at %s and shows its plain name, never the bucket path', async (path, name, folderId) => {
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), refresh: vi.fn() } as unknown as ReturnType<
      typeof useRouter
    >);
    const onRemoveEntity = vi.fn().mockResolvedValue({ success: true });

    render(
      <DeleteConfirmationModal
        view={ApplicationRoute.AssetsAliases}
        entity={{ name, _metadata: { name, path, folderId } } as never}
        onRemoveEntity={onRemoveEntity}
        onCloseModal={vi.fn()}
      />,
    );

    confirmDelete();

    // Like every flat entity here, the etag is dropped: the modal reads `''` from a name with no `__` as a version
    // that differs from the entity's own (none).
    await vi.waitFor(() => expect(onRemoveEntity).toHaveBeenCalledExactlyOnceWith(path, undefined));
    await vi.waitFor(() => expect(showNotification).toHaveBeenCalled());
    const notification = showNotification.mock.calls[0][0];
    expect(notification.description).toContain(name);
    expect(notification.description).not.toContain(path);
  });

  test.each([ApplicationRoute.AssetsApplications, ApplicationRoute.AssetsToolsets])(
    'deletes only the opened metadata path with its etag for %s',
    async (view) => {
      vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), refresh: vi.fn() } as unknown as ReturnType<
        typeof useRouter
      >);
      const onRemoveEntity = vi.fn().mockResolvedValue({ success: true });
      render(
        <DeleteConfirmationModal
          view={view}
          entity={
            {
              name: 'assistant',
              _metadata: {
                name: 'assistant',
                path: 'public/team/assistant__stable',
                folderId: 'public/team/',
                version: 'stable',
              },
            } as never
          }
          existingVersions={['stable', 'preview']}
          etag="current-etag"
          onRemoveEntity={onRemoveEntity}
          onCloseModal={vi.fn()}
        />,
      );
      expect(screen.getByText('stable')).toBeInTheDocument();
      expect(screen.queryByRole('combobox')).toBeNull();
      await userEvent.setup().click(screen.getByRole('button', { name: 'Buttons.Delete' }));
      await vi.waitFor(() =>
        expect(onRemoveEntity).toHaveBeenCalledExactlyOnceWith('public/team/assistant__stable', 'current-etag'),
      );
    },
  );

  test('shows the full versioned path, unchanged, for a public-bucket application entity', async () => {
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn() } as unknown as ReturnType<typeof useRouter>);
    const onRemoveEntity = vi.fn().mockResolvedValue({ success: true });

    render(
      <DeleteConfirmationModal
        view={ApplicationRoute.AssetsApplications}
        entity={{ name: 'MyApp', folderId: 'public/', path: 'public/MyApp__1.0', version: '1.0' } as never}
        onRemoveEntity={onRemoveEntity}
        onCloseModal={vi.fn()}
      />,
    );

    confirmDelete();

    await vi.waitFor(() => expect(showNotification).toHaveBeenCalled());
    const notification = showNotification.mock.calls[0][0];
    expect(notification.description).toContain('public/MyApp__1.0');
  });
});

describe('DeleteConfirmationModal :: in-flight confirm', () => {
  beforeEach(() => {
    showNotification.mockClear();
  });

  test('ignores a second Delete click while the first remove is in flight', async () => {
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), refresh: vi.fn() } as unknown as ReturnType<
      typeof useRouter
    >);

    let resolveRemove: (value: { success: boolean }) => void = () => {};
    const onRemoveEntity = vi.fn(
      () =>
        new Promise((resolve: (value: { success: boolean }) => void) => {
          resolveRemove = resolve;
        }),
    );
    const onCloseModal = vi.fn();

    render(
      <DeleteConfirmationModal
        view={ApplicationRoute.Runs}
        entity={{ id: 'run-1' } as never}
        onRemoveEntity={onRemoveEntity}
        onCloseModal={onCloseModal}
      />,
    );

    const deleteButton = screen.getByRole('button', { name: 'Buttons.Delete' });
    fireEvent.click(deleteButton);
    fireEvent.click(deleteButton);

    expect(onRemoveEntity).toHaveBeenCalledTimes(1);

    resolveRemove({ success: true });

    await vi.waitFor(() => expect(onCloseModal).toHaveBeenCalledTimes(1));
    expect(onRemoveEntity).toHaveBeenCalledTimes(1);
  });
});

describe('DeleteConfirmationModal :: inference package', () => {
  beforeEach(() => {
    showNotification.mockClear();
    vi.mocked(useRouter).mockReturnValue({ push: vi.fn(), refresh: vi.fn() } as unknown as ReturnType<
      typeof useRouter
    >);
    vi.mocked(getPoliciesReferencingPackages).mockResolvedValue([]);
  });

  const renderModal = (onRemoveEntity = vi.fn().mockResolvedValue({ success: true })) => {
    const onCloseModal = vi.fn();
    render(
      <DeleteConfirmationModal
        view={ApplicationRoute.PlatformInferencePackages}
        entity={{ name: 'eng' }}
        onRemoveEntity={onRemoveEntity}
        onCloseModal={onCloseModal}
      />,
    );
    return { onRemoveEntity, onCloseModal };
  };

  test('lists the policies that name the package before the user confirms', async () => {
    vi.mocked(getPoliciesReferencingPackages).mockResolvedValue([{ name: 'team/budget' }]);

    renderModal();

    expect(await screen.findByText('DeleteEntity.NoRelatedArtefacts.PackageWarning')).toBeTruthy();
    expect(getPoliciesReferencingPackages).toHaveBeenCalledWith(['eng']);
  });

  test('shows the plain confirmation when no policy names the package', async () => {
    renderModal();

    await vi.waitFor(() => expect(getPoliciesReferencingPackages).toHaveBeenCalledOnce());
    expect(screen.queryByText('DeleteEntity.NoRelatedArtefacts.PackageWarning')).toBeNull();
    expect(screen.getByRole('button', { name: 'Buttons.Delete' })).toBeEnabled();
  });

  test("shows Core's 409 as one error and keeps the popup open", async () => {
    const { onCloseModal } = renderModal(
      vi.fn().mockResolvedValue({ success: false, errorHeader: 'Conflict', status: 409 }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Buttons.Delete' }));

    await vi.waitFor(() => expect(showNotification).toHaveBeenCalledOnce());
    expect(onCloseModal).not.toHaveBeenCalled();
  });
});
