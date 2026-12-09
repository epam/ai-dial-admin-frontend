import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getPoliciesReferencingPackages } from '@/src/app/[lang]/platform-inference-packages/actions';
import { ButtonsI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';
import DeletePlatformAssetsModal from '../DeletePlatformAssetsModal';
import { getDeleteModalDescription, getDeleteModalTitle } from '../utils';

vi.mock('@/src/app/[lang]/platform-inference-packages/actions', () => ({
  getPoliciesReferencingPackages: vi.fn(),
}));

vi.mock('@/src/components/Grid/GridView/GridView', () => ({
  default: ({ rowData, columnDefs }: { rowData: { name: string; path: string }[]; columnDefs: any[] }) => {
    const costObject = columnDefs.find((column) => column.colId === 'costObject');
    return (
      <ul aria-label="rows-to-delete">
        {rowData.map((row) => (
          <li key={row.path}>
            {row.name}
            {costObject && ` (${costObject.valueGetter({ data: row }) || 'global'})`}
          </li>
        ))}
      </ul>
    );
  },
}));

const VIEW = ApplicationRoute.PlatformModels;
const t = (key: string) => key;
const ITEMS = [
  { name: 'gpt', path: 'platform/gpt' },
  { name: 'claude', path: 'platform/claude' },
] as never;

const renderModal = () => {
  const onRemove = vi.fn();
  const onClose = vi.fn();
  render(<DeletePlatformAssetsModal view={VIEW} isOpen itemsToDelete={ITEMS} onRemove={onRemove} onClose={onClose} />);

  return { onRemove, onClose };
};

describe('DeletePlatformAssetsModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('titles and describes the delete for the selected platform rows', () => {
    renderModal();

    expect(screen.getByText(getDeleteModalTitle(VIEW, t as never, 2, false) as string)).toBeInTheDocument();
    expect(screen.getByText(getDeleteModalDescription(VIEW, t as never, 2, false) as string)).toBeInTheDocument();
  });

  test('lists only the selected rows, with no folder tree', () => {
    renderModal();

    expect(screen.getByRole('list', { name: 'rows-to-delete' })).toBeInTheDocument();
    expect(screen.getByText('gpt')).toBeInTheDocument();
    expect(screen.getByText('claude')).toBeInTheDocument();
    expect(screen.queryByRole('tree')).not.toBeInTheDocument();
  });

  test.each([ApplicationRoute.PlatformPolicyAssignments])(
    'distinguishes selected records with the same name in different cost objects for %s',
    (view) => {
      const items = [
        { name: 'cap', path: 'platform/team-a/cap' },
        { name: 'cap', path: 'platform/team-b/cap' },
      ] as never;
      render(
        <DeletePlatformAssetsModal view={view} isOpen itemsToDelete={items} onRemove={vi.fn()} onClose={vi.fn()} />,
      );

      expect(screen.getByText('cap (team-a)')).toBeInTheDocument();
      expect(screen.getByText('cap (team-b)')).toBeInTheDocument();
    },
  );

  test('confirms the delete', async () => {
    const { onRemove, onClose } = renderModal();

    await userEvent.click(screen.getByRole('button', { name: ButtonsI18nKey.Delete }));

    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  test('cancels without deleting', async () => {
    const { onRemove, onClose } = renderModal();

    await userEvent.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(onClose).toHaveBeenCalled();
    expect(onRemove).not.toHaveBeenCalled();
  });

  describe('inference packages', () => {
    const PACKAGES = [
      { name: 'eng', path: 'platform/eng' },
      { name: 'ops', path: 'platform/ops' },
    ] as never;

    const renderPackages = () =>
      render(
        <DeletePlatformAssetsModal
          view={ApplicationRoute.PlatformInferencePackages}
          isOpen
          itemsToDelete={PACKAGES}
          onRemove={vi.fn()}
          onClose={vi.fn()}
        />,
      );

    test('looks up the policies naming any selected package and lists them', async () => {
      vi.mocked(getPoliciesReferencingPackages).mockResolvedValue([{ name: 'team/budget' }]);

      renderPackages();

      expect(await screen.findByText('team/budget')).toBeInTheDocument();
      expect(getPoliciesReferencingPackages).toHaveBeenCalledWith(['eng', 'ops']);
    });

    test('shows the plain confirmation when no policy names a selected package', async () => {
      vi.mocked(getPoliciesReferencingPackages).mockResolvedValue([]);

      renderPackages();

      await vi.waitFor(() => expect(getPoliciesReferencingPackages).toHaveBeenCalledOnce());
      expect(screen.queryByText('DeleteEntity.NoRelatedArtefacts.PackageWarning')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.Delete })).toBeEnabled();
    });

    test('shows the plain confirmation when the lookup fails', async () => {
      vi.mocked(getPoliciesReferencingPackages).mockRejectedValue(new Error('down'));

      renderPackages();

      await vi.waitFor(() => expect(getPoliciesReferencingPackages).toHaveBeenCalledOnce());
      expect(screen.queryByText('DeleteEntity.NoRelatedArtefacts.PackageWarning')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: ButtonsI18nKey.Delete })).toBeEnabled();
    });

    test('does not look anything up for other views', async () => {
      renderModal();

      expect(getPoliciesReferencingPackages).not.toHaveBeenCalled();
    });
  });
});
