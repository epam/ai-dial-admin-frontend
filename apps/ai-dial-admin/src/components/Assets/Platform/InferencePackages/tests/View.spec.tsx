import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { updatePackage } from '@/src/app/[lang]/platform-inference-packages/actions';
import InferencePackageView from '@/src/components/Assets/Platform/InferencePackages/View';
import { DialPackageResource } from '@/src/models/dial/resource';
import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';
import { saveValidationMock } from '@/test-mocks/save-validation';

vi.mock('@/src/app/[lang]/platform-inference-packages/actions');
vi.mock('@/src/context/assets/PackagesFolderContext', () => ({
  usePackagesFolder: () => ({ fetchFiles: vi.fn(), filePath: 'platform/' }),
}));
vi.mock('@/src/components/EntityHeaderControls/SimpleHeader', () => ({
  default: ({
    entity,
    isChanged,
    onSave,
    onDiscard,
    jsonConfiguration,
  }: {
    entity: { name: string };
    isChanged: boolean;
    onSave: () => void;
    onDiscard: () => void;
    jsonConfiguration?: { onToggleEditor: () => void };
  }) => (
    <div>
      <h1>{entity.name}</h1>
      <button type="button" onClick={jsonConfiguration?.onToggleEditor}>
        toggle-json
      </button>
      <button type="button" disabled={!isChanged} onClick={onSave}>
        save
      </button>
      <button type="button" onClick={onDiscard}>
        discard
      </button>
    </div>
  ),
}));
vi.mock('@/src/components/EntityTabs/JsonEditor/JsonEditor', () => ({
  default: ({
    entity,
    ignoredFields,
    setSelectedEntity,
  }: {
    entity: DialPackageResource;
    ignoredFields?: string[];
    setSelectedEntity: (entity: DialPackageResource) => void;
  }) => (
    <div>
      <span>json:{entity.description}</span>
      <span>ignored:{ignoredFields?.join(',')}</span>
      <button type="button" onClick={() => setSelectedEntity({ ...entity, description: 'from-json' })}>
        edit-json
      </button>
    </div>
  ),
}));
vi.mock('@/src/components/Assets/Platform/InferencePackages/TabsContent', () => ({
  default: ({ entity, onChange }: { entity: DialPackageResource; onChange: (entity: DialPackageResource) => void }) => (
    <div>
      <span>{entity.description}</span>
      <button type="button" onClick={() => onChange({ ...entity, description: 'changed' })}>
        edit
      </button>
      <button type="button" onClick={() => onChange({ ...entity, deployments: [] })}>
        empty
      </button>
    </div>
  ),
}));

const entity: DialPackageResource = {
  name: 'engineering',
  description: 'original',
  deployments: ['gpt'],
  _metadata: { name: 'engineering' },
} as DialPackageResource;

const renderView = () => render(<InferencePackageView etag="etag-1" originalEntity={entity} />);

describe('InferencePackageView', () => {
  beforeEach(() => {
    vi.mocked(updatePackage).mockResolvedValue({ success: true });
  });

  test('shows the name in the header and keeps Save off until something changes', () => {
    renderView();

    expect(screen.getByRole('heading', { name: 'engineering' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'save' })).toBeDisabled();
  });

  test('saves the edited package with the loaded ETag, notifies and refreshes', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('button', { name: 'edit' }));

    await user.click(screen.getByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(navigationMock.router.refresh).toHaveBeenCalledOnce());
    expect(updatePackage).toHaveBeenCalledWith(expect.objectContaining({ description: 'changed' }), 'etag-1');
    expect(notificationMock.showNotification).toHaveBeenCalledOnce();
  });

  test('discard restores the loaded values', async () => {
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('button', { name: 'edit' }));
    expect(screen.getByText('changed')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'discard' }));

    expect(screen.getByText('original')).toBeTruthy();
  });

  test('reports the package invalid once its last deployment is removed', async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole('button', { name: 'empty' }));

    expect(saveValidationMock.dispatch).toHaveBeenLastCalledWith(expect.objectContaining({ isValid: false }));
  });

  test('shows one error notification and does not refresh when saving fails', async () => {
    vi.mocked(updatePackage).mockResolvedValue({ success: false, errorHeader: 'Failed' });
    const user = userEvent.setup();
    renderView();
    await user.click(screen.getByRole('button', { name: 'edit' }));

    await user.click(screen.getByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(notificationMock.showNotification).toHaveBeenCalledOnce());
    expect(navigationMock.router.refresh).not.toHaveBeenCalled();
  });

  describe('JSON editor', () => {
    test('toggles from the form to the JSON editor and back', async () => {
      const user = userEvent.setup();
      renderView();
      expect(screen.getByRole('button', { name: 'edit' })).toBeTruthy();

      await user.click(screen.getByRole('button', { name: 'toggle-json' }));
      expect(screen.getByText('json:original')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'edit' })).toBeNull();

      await user.click(screen.getByRole('button', { name: 'toggle-json' }));
      expect(screen.getByRole('button', { name: 'edit' })).toBeTruthy();
    });

    test('locks the name and the metadata against JSON edits', async () => {
      const user = userEvent.setup();
      renderView();

      await user.click(screen.getByRole('button', { name: 'toggle-json' }));

      expect(screen.getByText('ignored:name,_metadata')).toBeTruthy();
    });

    test('saves what was edited as JSON', async () => {
      const user = userEvent.setup();
      renderView();
      await user.click(screen.getByRole('button', { name: 'toggle-json' }));
      await user.click(screen.getByRole('button', { name: 'edit-json' }));

      await user.click(screen.getByRole('button', { name: 'save' }));

      await vi.waitFor(() => expect(updatePackage).toHaveBeenCalledOnce());
      expect(updatePackage).toHaveBeenCalledWith(expect.objectContaining({ description: 'from-json' }), 'etag-1');
    });
  });
});
