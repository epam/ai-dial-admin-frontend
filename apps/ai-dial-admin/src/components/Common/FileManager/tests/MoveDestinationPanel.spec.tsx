import type { DialDestinationRequest, DialFile, FolderDestination } from '@epam/ai-dial-react-file-manager';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import MoveDestinationPanel from '../MoveDestinationPanel';

interface PanelStubProps {
  destination: FolderDestination;
  onDestinationChange: (destination: FolderDestination) => void;
  getDisabledReason: (destination: FolderDestination) => string | undefined;
  roots: {
    items: { name: string }[];
    expandedPaths?: Set<string>;
    onExpandedPathsChange?: (paths: Set<string>) => void;
  }[];
  action: { isDisabled?: boolean; label?: string; onClick: () => void };
  onClose: () => void;
}

const panelProps = vi.hoisted(() => ({ current: undefined as unknown }));

vi.mock('@epam/ai-dial-react-file-manager', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@epam/ai-dial-react-file-manager')>();
  return {
    ...actual,
    FolderDestinationPanel: (props: PanelStubProps) => {
      panelProps.current = props;
      return <div>panel-stub</div>;
    },
  };
});

const props = () => panelProps.current as PanelStubProps;

const file = (name: string, path: string, items?: DialFile[]) =>
  ({ name, path, nodeType: 'folder', items }) as unknown as DialFile;

const files = [
  file('public', 'public/', [file('docs', 'public/docs/', []), file('lazy', 'public/lazy/')]),
] as DialFile[];

const renderPanel = (mode = 'move') => {
  const request = {
    mode,
    items: [file('docs', 'public/docs/')],
    sourceFolder: 'public/',
    confirm: vi.fn(),
    cancel: vi.fn(),
  } as unknown as DialDestinationRequest;
  const onFetchFolder = vi.fn();
  const onClose = vi.fn();

  render(
    <MoveDestinationPanel
      request={request}
      files={files}
      hasHiddenFolders={false}
      isFetching={false}
      onFetchFolder={onFetchFolder}
      onNestingDepthExceeded={vi.fn()}
      onClose={onClose}
    />,
  );

  return { request, onFetchFolder, onClose };
};

describe('MoveDestinationPanel', () => {
  beforeEach(() => {
    panelProps.current = undefined;
  });

  test('lists the folders below the root', () => {
    renderPanel();

    expect(props().roots[0].items.map((folder) => folder.name)).toEqual(['docs', 'lazy']);
  });

  test('loads a folder the first time it is expanded', () => {
    const { onFetchFolder } = renderPanel();

    props().roots[0].onExpandedPathsChange?.(new Set(['lazy']));

    expect(onFetchFolder).toHaveBeenCalledWith('public/lazy/');
  });

  test('refuses the folder the items already are in', () => {
    renderPanel();

    expect(props().getDisabledReason({ rootKey: '', path: [] })).toBe('FileManager.MoveToSourceFolderUnavailable');
    expect(props().action.isDisabled).toBe(true);
  });

  test('refuses a moved folder and its subfolders', () => {
    renderPanel();

    expect(props().getDisabledReason({ rootKey: '', path: ['docs'] })).toBe('FileManager.MoveIntoItselfUnavailable');
    expect(props().getDisabledReason({ rootKey: '', path: ['docs', 'sub'] })).toBe(
      'FileManager.MoveIntoItselfUnavailable',
    );
    expect(props().getDisabledReason({ rootKey: '', path: ['lazy'] })).toBeUndefined();
  });

  test('confirms the chosen folder with a trailing slash and closes', async () => {
    const { request, onClose } = renderPanel();

    props().onDestinationChange({ rootKey: '', path: ['lazy'] });
    await screen.findByText('panel-stub');
    props().action.onClick();

    expect(request.confirm).toHaveBeenCalledWith('public/lazy/', undefined);
    expect(onClose).toHaveBeenCalled();
  });

  test('cancels the request when the panel is dismissed', () => {
    const { request, onClose } = renderPanel();

    props().onClose();

    expect(request.cancel).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  test('uses copy labels and refuses copying a folder into itself', () => {
    renderPanel('copy');

    expect(props().action.label).toBe('ActionMenuOperation.Copy_to');
    expect(props().getDisabledReason({ rootKey: '', path: [] })).toBe('FileManager.MoveToSourceFolderUnavailable');
    expect(props().getDisabledReason({ rootKey: '', path: ['docs', 'sub'] })).toBe(
      'FileManager.CopyIntoItselfUnavailable',
    );
  });
});
