import { appContextMock } from '@/test-mocks/app-context';
import type { FolderDestination, FolderDestinationRoot } from '@epam/ai-dial-react-file-manager';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import FilePath from '../FilePath';
import { AssetsFolderContextReader } from '@/src/context/assets/AssetsFolderContext';
import { Asset } from '@/src/models/dial/deployment-asset';

interface PanelStubProps {
  isOpen: boolean;
  roots: FolderDestinationRoot[];
  destination: FolderDestination;
  onDestinationChange: (destination: FolderDestination) => void;
}

vi.mock('@epam/ai-dial-react-file-manager', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@epam/ai-dial-react-file-manager')>();
  return {
    ...actual,
    FolderDestinationPanel: ({ isOpen, roots, destination, onDestinationChange }: PanelStubProps) =>
      isOpen && (
        <div>
          <span>root:{roots[0].label}</span>
          <span>folders:{roots[0].items.map((folder) => folder.name).join(',')}</span>
          <span>selected:{destination.path.join('/')}</span>
          <button onClick={() => onDestinationChange({ rootKey: roots[0].key, path: ['docs', 'sub'] })}>pick</button>
        </div>
      ),
  };
});

const folder = (name: string, path: string) => ({ name, path, nodeType: 'folder', items: [] });
const publicRoot = {
  name: 'public',
  path: 'public/',
  nodeType: 'folder',
  items: [folder('docs', 'public/docs/'), { name: 'assistant', path: 'public/assistant', nodeType: 'item' }],
} as unknown as Asset;

beforeEach(() => {
  appContextMock.use(() => ({ isUnitMode: false }));
});

const renderFilePath = (files: Asset[], value = '') => {
  const fetchFiles = vi.fn();
  const onChange = vi.fn();
  const context = () => ({ files, fetchFiles }) as unknown as AssetsFolderContextReader;

  render(
    <FilePath
      label="label"
      placeholder="placeholder"
      modalTitle="modalTitle"
      value={value}
      onChange={onChange}
      context={context}
    />,
  );

  return { fetchFiles, onChange };
};

const openPicker = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: 'ActionMenuOperation.Move_to' }));

describe('FilePath', () => {
  test('offers the public root and only its folders as a destination', async () => {
    const user = userEvent.setup();
    renderFilePath([publicRoot]);

    await openPicker(user);

    expect(screen.getByText('root:public')).toBeInTheDocument();
    expect(screen.getByText('folders:docs')).toBeInTheDocument();
  });

  test('reports the picked folder as a slash-terminated path', async () => {
    const user = userEvent.setup();
    const { onChange } = renderFilePath([publicRoot]);

    await openPicker(user);
    await user.click(screen.getByRole('button', { name: 'pick' }));

    expect(onChange).toHaveBeenCalledWith('public/docs/sub/');
  });

  test('selects the folder the current value points at', async () => {
    const user = userEvent.setup();
    renderFilePath([publicRoot], 'public/docs/');

    await openPicker(user);

    expect(screen.getByText('selected:docs')).toBeInTheDocument();
  });

  test('fetches only the public root', () => {
    const { fetchFiles } = renderFilePath([]);

    expect(fetchFiles).toHaveBeenCalledOnce();
    expect(fetchFiles).toHaveBeenCalledWith('public/');
  });
});
