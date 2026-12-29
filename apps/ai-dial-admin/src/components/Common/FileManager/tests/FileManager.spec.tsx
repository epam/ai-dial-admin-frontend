import { appContextMock } from '@/test-mocks/app-context';
import { notificationMock } from '@/test-mocks/notification';
import {
  DestinationFolderMode,
  type DialDestinationRequest,
  type DialFileManager,
} from '@epam/ai-dial-react-file-manager';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ColDef } from 'ag-grid-community';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { GRID_COLUMNS_KEY } from '@/src/components/Grid/constants';
import * as folderActions from '@/src/app/[lang]/folders-storage/actions';
import { ButtonsI18nKey, FileManagerI18nKey, FoldersI18nKey } from '@/src/constants/i18n';
import { useOrgUnits } from '@/src/context/OrgUnitsContext';
import { AssetsFolderContextReader } from '@/src/context/assets/AssetsFolderContext';
import { BucketType } from '@/src/models/dial/asset-list-item';
import { DialFileNodeType } from '@/src/models/dial/file';
import { UnitNamespace } from '@/src/models/user-access';
import { ApplicationRoute } from '@/src/types/routes';
import { ResourceType } from '@/src/types/resource-type';
import FileManager from '../FileManager';
import { SHOW_HIDDEN_FILES_STORAGE_KEY_PREFIX } from '../constants';

const { dialFileManagerPropsSpy } = vi.hoisted(() => ({ dialFileManagerPropsSpy: vi.fn() }));

vi.mock('@epam/ai-dial-react-file-manager', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@epam/ai-dial-react-file-manager')>();
  return {
    ...actual,
    DialFileManager: (props: unknown) => {
      dialFileManagerPropsSpy(props);
      return <div>file-manager-stub</div>;
    },
  };
});

const { unitContext } = vi.hoisted(() => ({ unitContext: { isUnitMode: false, canWriteAt: vi.fn(() => true) } }));

beforeEach(() => {
  appContextMock.use(() => ({ isReadOnlyAdmin: false, ...unitContext }));
});

const renderFileManager = (
  view: ApplicationRoute = ApplicationRoute.AssetsApplications,
  onExport?: (files: unknown[]) => Promise<void>,
  isListing = false,
  filePath?: string,
) => {
  const fetchFiles = vi.fn();
  // A stable context object: `files` is what the root-fetch effect keys on, so a fresh literal
  // per render would re-trigger the effect every render and repeat the fetch.
  const files: never[] = [];
  const context = { files, fetchFiles, filePath } as unknown as AssetsFolderContextReader;

  const ui = () => (
    <FileManager view={view} label="label" columnDefs={[]} getContext={() => context} isListing={isListing} />
  );
  const { rerender } = render(ui());

  return Object.assign(fetchFiles, { rerender: () => rerender(ui()) });
};

describe('FileManager', () => {
  beforeEach(() => {
    dialFileManagerPropsSpy.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('allows existing punctuation in Files and prepares new upload names', () => {
    renderFileManager(ApplicationRoute.Files);
    const props = dialFileManagerPropsSpy.mock.lastCall?.[0] as ComponentProps<typeof DialFileManager>;

    expect(props.forbiddenSymbolsRegExp?.test('a;b%20.txt')).toBe(false);
    expect(props.prepareUploadFileName?.('a;b.txt')).toBe('a_b.txt');
    expect(props.onCreateFolderValidate?.('a;b', {} as never)).toBe(FileManagerI18nKey.CreateFolderValidate);
    expect(props.onCreateFolderValidate?.('.hidden', {} as never)).toBeNull();
  });

  test('leaves the file-manager default naming policy for other views', () => {
    renderFileManager(ApplicationRoute.AssetsApplications);
    const props = dialFileManagerPropsSpy.mock.lastCall?.[0] as ComponentProps<typeof DialFileManager>;
    expect(props.forbiddenSymbolsRegExp).toBeUndefined();
    expect(props.prepareUploadFileName).toBeUndefined();
  });

  test('passes the prepared drag-and-drop name to the Files import action', () => {
    const customUploadFileAction = vi.fn();
    const context = { files: [], fetchFiles: vi.fn() } as unknown as AssetsFolderContextReader;
    render(
      <FileManager
        view={ApplicationRoute.Files}
        label="label"
        columnDefs={[]}
        getContext={() => context}
        customUploadFileAction={customUploadFileAction}
      />,
    );
    const props = dialFileManagerPropsSpy.mock.lastCall?.[0] as ComponentProps<typeof DialFileManager>;
    const file = new File(['contents'], 'a;b.txt', { type: 'text/plain' });

    act(() => props.onUploadFiles?.([{ name: 'a_b.txt', fileContent: file }], 'public/'));

    const uploaded = customUploadFileAction.mock.calls[0][2][0] as File;
    expect(uploaded.name).toBe('a_b.txt');
    expect(uploaded.size).toBe(file.size);
    expect(uploaded.type).toBe(file.type);
  });

  test('fetches only the public root on mount, for the Applications view too', () => {
    const fetchFiles = renderFileManager();

    expect(fetchFiles).toHaveBeenCalledOnce();
    expect(fetchFiles).toHaveBeenCalledWith('public/');
  });

  test('hides the public root folder icon', () => {
    renderFileManager();

    const props = dialFileManagerPropsSpy.mock.lastCall?.[0] as ComponentProps<typeof DialFileManager>;
    expect(props.treeOptions?.hideRootsIcon).toBe(true);
  });

  test('joins the listing panes with a separator and uses 56px grid rows', () => {
    renderFileManager(ApplicationRoute.AssetsApplications, undefined, true);

    const props = dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as ComponentProps<typeof DialFileManager>;
    expect(props.gridClassName).toBe('gap-0');
    expect(props.treeOptions?.containerClassName).toContain('w-[360px]');
    expect(props.treeOptions?.containerClassName).toContain('border-r border-tertiary bg-transparent shadow-none');
    expect(props.contentClassName).not.toContain('shadow-md');
    expect(props.gridOptions?.additionalGridOptions?.rowHeight).toBe(56);
    expect(props.gridOptions?.containerClassName).toContain('file-manager-grid-listing');
    expect(props.gridOptions?.className).toContain('listing-page-grid');
  });

  test('leaves the default file-manager styling unchanged outside a listing', () => {
    renderFileManager();

    const props = dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as ComponentProps<typeof DialFileManager>;
    expect(props.gridClassName).toBeUndefined();
    expect(props.treeOptions?.containerClassName).toBeUndefined();
    expect(props.gridOptions?.additionalGridOptions?.rowHeight).toBe(40);
    expect(props.gridOptions?.containerClassName).not.toContain('file-manager-grid-listing');
    expect(props.gridOptions?.className).toBeUndefined();
  });

  // Regression (4.4): conversation rows have no folder concept, so
  // drag-and-drop move must be withheld entirely rather than left to resolve as a silent no-op —
  // `handleMoveToFiles` reports success on an empty promise list (`Promise.all([]).every(...)` is
  // vacuously true).
  test('withholds onMoveToFiles for the Conversations view', () => {
    renderFileManager(ApplicationRoute.Conversations);

    const props = dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(props.onMoveToFiles).toBeUndefined();
  });

  test('still offers onCreateFolder for a foldered view', () => {
    renderFileManager(ApplicationRoute.AssetsApplications);

    const props = dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(props.onCreateFolder).toBeInstanceOf(Function);
  });

  test('wires onMoveToFiles for a foldered view', () => {
    renderFileManager(ApplicationRoute.AssetsApplications);

    const props = dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as Record<string, unknown>;
    expect(props.onMoveToFiles).toBeInstanceOf(Function);
  });

  test.each([
    [{ success: true }, 'success', undefined],
    [{ success: false, errorMessage: 'No access', status: 403 }, 'error', 'No access'],
    [{ success: false, errorMessage: FileManagerI18nKey.CopyEmptyFolder }, 'error', FileManagerI18nKey.CopyEmptyFolder],
    [{ success: false, errorMessage: FileManagerI18nKey.CopyFailed }, 'error', FileManagerI18nKey.CopyFailed],
    [
      { success: false, errorMessage: FileManagerI18nKey.CopyIntoItselfUnavailable },
      'error',
      FileManagerI18nKey.CopyIntoItselfUnavailable,
    ],
  ])('copies to the chosen folder and reports the result', async (result, notificationType, description) => {
    const user = userEvent.setup();
    const copy = vi.spyOn(folderActions, 'copyFolderItems').mockResolvedValue([result]);
    const fetchFiles = vi.fn();
    const files = [
      {
        name: 'public',
        path: 'public/',
        nodeType: 'folder',
        items: [{ name: 'source', path: 'public/source/', nodeType: 'folder', items: [] }],
      },
    ];
    const context = { files, fetchFiles } as unknown as AssetsFolderContextReader;
    render(<FileManager view={ApplicationRoute.Files} columnDefs={[]} getContext={() => context} />);
    const request = {
      mode: DestinationFolderMode.Copy,
      items: [{ name: 'file.txt', path: 'public/source/file.txt', nodeType: 'item' }],
      sourceFolder: 'public/source/',
      confirm: vi.fn(),
      cancel: vi.fn(),
    } as unknown as DialDestinationRequest;
    const props = dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as ComponentProps<typeof DialFileManager>;
    act(() => props.onDestinationRequest?.(request));

    await user.click(screen.getByRole('button', { name: 'Change' }));
    await user.click(screen.getByText('public'));
    await user.click(screen.getByRole('button', { name: 'Select' }));
    await user.click(screen.getByRole('button', { name: 'ActionMenuOperation.Copy_to' }));

    expect(copy).toHaveBeenCalledWith(ResourceType.FILE, [
      { sourcePath: 'public/source/file.txt', destinationPath: 'public/file.txt', isFolder: false },
    ]);
    expect(request.confirm).not.toHaveBeenCalled();
    expect(request.cancel).toHaveBeenCalledOnce();
    await vi.waitFor(() => {
      expect(fetchFiles).toHaveBeenCalledWith('public/');
      expect(notificationMock.showNotification).toHaveBeenCalledWith(
        expect.objectContaining({ type: notificationType, ...(description && { description }) }),
      );
    });
  });

  test('copies a whole skill to an organization-unit destination', async () => {
    const user = userEvent.setup();
    const copy = vi.spyOn(folderActions, 'copyFolderItems').mockResolvedValue([{ success: true }]);
    const fetchFiles = vi.fn();
    const files = [
      {
        name: 'public',
        path: 'public/',
        nodeType: 'folder',
        items: [
          { name: 'source', path: 'public/source/', nodeType: 'folder', items: [] },
          { name: 'unit', path: 'public/unit/', nodeType: 'folder', items: [] },
        ],
      },
    ];
    const context = { files, fetchFiles } as unknown as AssetsFolderContextReader;
    render(<FileManager view={ApplicationRoute.Skills} columnDefs={[]} getContext={() => context} />);
    const request = {
      mode: DestinationFolderMode.Copy,
      items: [{ name: 'skill', path: 'public/source/skill', nodeType: 'item' }],
      sourceFolder: 'public/source/',
      confirm: vi.fn(),
      cancel: vi.fn(),
    } as unknown as DialDestinationRequest;
    const props = dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as ComponentProps<typeof DialFileManager>;
    act(() => props.onDestinationRequest?.(request));
    await user.click(screen.getByRole('button', { name: 'Change' }));
    await user.click(screen.getByText('unit'));
    await user.click(screen.getByRole('button', { name: 'Select' }));
    await user.click(screen.getByRole('button', { name: 'ActionMenuOperation.Copy_to' }));
    expect(copy).toHaveBeenCalledWith(ResourceType.SKILL, [
      { sourcePath: 'public/source/skill', destinationPath: 'public/unit/skill', isFolder: false },
    ]);
    await vi.waitFor(() => expect(fetchFiles).toHaveBeenCalledWith('public/unit/'));
  });

  test.each([
    [ApplicationRoute.Files, true, FileManagerI18nKey.CopyUnavailableReadOnly],
    [ApplicationRoute.PlatformModels, false, FileManagerI18nKey.CopyUnsupportedView],
  ])('rejects a copy request when unavailable', (view, isReadOnlyAdmin, description) => {
    appContextMock.use(() => ({ isReadOnlyAdmin, ...unitContext }));
    const copy = vi.spyOn(folderActions, 'copyFolderItems');
    renderFileManager(view);
    const request = {
      mode: DestinationFolderMode.Copy,
      items: [{ name: 'file.txt', path: 'public/file.txt', nodeType: 'item' }],
      sourceFolder: 'public/',
      confirm: vi.fn(),
      cancel: vi.fn(),
    } as unknown as DialDestinationRequest;
    const props = dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as ComponentProps<typeof DialFileManager>;

    act(() => props.onDestinationRequest?.(request));

    expect(request.cancel).toHaveBeenCalledOnce();
    expect(request.confirm).not.toHaveBeenCalled();
    expect(copy).not.toHaveBeenCalled();
    expect(notificationMock.showNotification).toHaveBeenCalledWith(expect.objectContaining({ description }));
    expect(screen.queryByRole('button', { name: 'ActionMenuOperation.Copy_to' })).not.toBeInTheDocument();
  });

  describe('Create menu', () => {
    const newActionKeys = () => {
      const props = dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as ComponentProps<typeof DialFileManager>;
      return Object.keys(props.toolbarOptions?.newActions ?? {});
    };

    test('offers the Create entries to a full admin', () => {
      renderFileManager(ApplicationRoute.AssetsApplications);

      expect(newActionKeys().length).toBeGreaterThan(0);
    });

    test('offers the Create entries in a unit where the caller can write', () => {
      appContextMock.use(() => ({ isReadOnlyAdmin: false, isUnitMode: true, canWriteAt: () => true }));
      renderFileManager(ApplicationRoute.AssetsApplications);

      expect(newActionKeys().length).toBeGreaterThan(0);
    });

    test('offers no Create entry in a unit where the caller can only read', () => {
      appContextMock.use(() => ({ isReadOnlyAdmin: false, isUnitMode: true, canWriteAt: () => false }));
      renderFileManager(ApplicationRoute.AssetsApplications);

      expect(newActionKeys()).toEqual([]);
    });
  });
});

describe('FileManager — folder expansion', () => {
  const root = 'public/';
  const folder = 'public/examples/';
  const lastProps = () => dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as ComponentProps<typeof DialFileManager>;

  const renderFolders = (overrides: Partial<AssetsFolderContextReader> = {}) => {
    const context: AssetsFolderContextReader = {
      files: [{ name: 'public', path: root, bucket: BucketType.Public, nodeType: DialFileNodeType.FOLDER }],
      fetchFiles: vi.fn(),
      isFetchingFiles: false,
      filePath: root,
      setFilePath: vi.fn(),
      expandedFolders: new Set([root]),
      setExpandedFolders: vi.fn(),
      fetchedFoldersData: { [root]: [] },
      hasFetchError: false,
      ...overrides,
    };
    const onPathChange = vi.fn();
    const renderManager = () => (
      <FileManager
        view={ApplicationRoute.Prompts}
        label="label"
        columnDefs={[]}
        getContext={() => context}
        onPathChange={onPathChange}
      />
    );
    const view = render(renderManager());
    return { context, onPathChange, rerender: () => view.rerender(renderManager()) };
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('loads an expanded folder without changing the selected path or navigation', () => {
    const { context, onPathChange } = renderFolders();
    const paths = new Set([root, folder]);

    act(() => lastProps().treeOptions?.onExpandedPathsChange?.(paths));

    expect(context.fetchFiles).toHaveBeenCalledOnce();
    expect(context.fetchFiles).toHaveBeenCalledWith(folder);
    expect(context.setExpandedFolders).toHaveBeenCalledWith(paths);
    expect(context.setFilePath).not.toHaveBeenCalled();
    expect(onPathChange).not.toHaveBeenCalled();
    expect(lastProps().path).toBe(root);
    expect(lastProps().treeOptions?.selectOnCaretClick).not.toBe(true);
  });

  test('does not fetch or select when the expansion callback collapses a folder', () => {
    const { context, onPathChange } = renderFolders({ expandedFolders: new Set([root, folder]) });

    act(() => lastProps().treeOptions?.onExpandedPathsChange?.(new Set([root])));

    expect(context.fetchFiles).not.toHaveBeenCalled();
    expect(context.setFilePath).not.toHaveBeenCalled();
    expect(onPathChange).not.toHaveBeenCalled();
  });

  test('reports successful expansion loads to the tree including an empty folder', () => {
    const { context, rerender } = renderFolders();
    act(() => lastProps().treeOptions?.onExpandedPathsChange?.(new Set([root, folder])));
    context.fetchedFoldersData = { [root]: [], [folder]: [] };
    context.expandedFolders = new Set([root, folder]);
    rerender();

    expect(lastProps().treeOptions?.loadedPaths?.has(folder)).toBe(true);
    act(() => {
      lastProps().treeOptions?.onExpandedPathsChange?.(new Set([root]));
      lastProps().treeOptions?.onExpandedPathsChange?.(new Set([root, folder]));
    });
    expect(context.fetchFiles).toHaveBeenCalledOnce();
  });

  test('keeps folder-name activation selecting the folder with only one load across both callbacks', () => {
    const { context, onPathChange } = renderFolders();
    const props = lastProps();

    act(() => {
      props.onPathChange?.(folder);
      props.treeOptions?.onExpandedPathsChange?.(new Set([root, folder]));
    });

    expect(context.fetchFiles).toHaveBeenCalledOnce();
    expect(context.fetchFiles).toHaveBeenCalledWith(folder);
    expect(context.setFilePath).toHaveBeenCalledWith(folder);
    expect(context.setExpandedFolders).toHaveBeenCalledWith(new Set([root, folder]));
    expect(onPathChange).toHaveBeenCalledWith(folder);
  });

  test('selects the slash-terminated folder when a breadcrumb reports a path without one', () => {
    const { context, onPathChange } = renderFolders({ expandedFolders: new Set([root]) });

    act(() => lastProps().onPathChange?.('public/examples'));

    expect(context.fetchFiles).toHaveBeenCalledWith(folder);
    expect(context.setFilePath).toHaveBeenCalledWith(folder);
    expect(context.setExpandedFolders).toHaveBeenCalledWith(new Set([root, folder]));
    expect(onPathChange).toHaveBeenCalledWith(folder);
  });
});

describe('FileManager — selected folder restore', () => {
  const root = 'public/';
  const nested = 'public/team/';

  const renderRestore = (overrides: Partial<AssetsFolderContextReader> = {}) => {
    // Stable `files`: the mount effect keys on it, so a fresh literal per render would repeat the load.
    const context = {
      files: [],
      fetchFiles: vi.fn(),
      fetchFolderHierarchy: vi.fn(),
      filePath: nested,
      fetchedFoldersData: {},
      ...overrides,
    } as unknown as AssetsFolderContextReader;

    render(<FileManager view={ApplicationRoute.Prompts} label="label" columnDefs={[]} getContext={() => context} />);

    return context;
  };

  test('loads the chain of an uncached nested selection instead of the roots', () => {
    const context = renderRestore();

    expect(context.fetchFolderHierarchy).toHaveBeenCalledOnce();
    expect(context.fetchFolderHierarchy).toHaveBeenCalledWith(nested, true);
    expect(context.fetchFiles).not.toHaveBeenCalled();
  });

  test.each([
    ['cached nested', { filePath: nested, fetchedFoldersData: { [nested]: [] } }],
    ['root', { filePath: root }],
    ['empty', { filePath: '' }],
  ])('loads the roots for a %s selection', (_, overrides) => {
    const context = renderRestore(overrides);

    expect(context.fetchFiles).toHaveBeenCalledOnce();
    expect(context.fetchFiles).toHaveBeenCalledWith(root);
    expect(context.fetchFolderHierarchy).not.toHaveBeenCalled();
  });

  test('loads the roots when the context cannot load a hierarchy', () => {
    const context = renderRestore({ fetchFolderHierarchy: undefined });

    expect(context.fetchFiles).toHaveBeenCalledOnce();
    expect(context.fetchFiles).toHaveBeenCalledWith(root);
  });

  test('loads nothing when the tree is already populated', () => {
    const files = [{ name: 'public', path: root, bucket: BucketType.Public, nodeType: DialFileNodeType.FOLDER }];
    const context = renderRestore({ files } as Partial<AssetsFolderContextReader>);

    expect(context.fetchFiles).not.toHaveBeenCalled();
    expect(context.fetchFolderHierarchy).not.toHaveBeenCalled();
  });
});

describe('FileManager — hidden files toggle', () => {
  const lastProps = () => dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as Record<string, unknown>;

  beforeEach(() => {
    dialFileManagerPropsSpy.mockClear();
    localStorage.clear();
  });

  test('controls hidden files visibility for the Files view', () => {
    renderFileManager(ApplicationRoute.Files);

    expect(lastProps().showHiddenFiles).toBe(false);
    expect(lastProps().onShowHiddenFilesChange).toBeInstanceOf(Function);
    expect((lastProps().toolbarOptions as { showHiddenFilesToggle: boolean }).showHiddenFilesToggle).toBe(true);
  });

  test('leaves hidden files uncontrolled for other views', () => {
    renderFileManager(ApplicationRoute.Prompts);

    expect(lastProps().showHiddenFiles).toBeUndefined();
    expect(lastProps().onShowHiddenFilesChange).toBeUndefined();
    expect((lastProps().toolbarOptions as { showHiddenFilesToggle: boolean }).showHiddenFilesToggle).toBe(false);
  });

  test('restores the stored visibility for the Files view', () => {
    localStorage.setItem(`${SHOW_HIDDEN_FILES_STORAGE_KEY_PREFIX}:${ApplicationRoute.Files}`, 'true');

    renderFileManager(ApplicationRoute.Files);

    expect(lastProps().showHiddenFiles).toBe(true);
  });
});

describe('FileManager — grid state persistence', () => {
  const STORAGE_KEY = `${GRID_COLUMNS_KEY}${ApplicationRoute.Prompts}`;
  const STORED_MODEL = {
    columns: [
      { colId: 'author', sort: 'asc' },
      { colId: 'name', width: 420 },
    ],
    filters: { name: { filter: 'readme' } },
    sizedColIds: ['name'],
  };

  const lastProps = () => dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as Record<string, unknown>;
  const lastGridOptions = () =>
    (lastProps().gridOptions as { additionalGridOptions: Record<string, unknown>; columnDefs: ColDef[] })
      .additionalGridOptions;

  const makeApi = () => ({
    applyColumnState: vi.fn(),
    setFilterModel: vi.fn(),
    getColumnState: vi.fn(() => []),
    getFilterModel: vi.fn(() => ({})),
  });

  const renderPrompts = () => {
    const context = { files: [], fetchFiles: vi.fn() } as unknown as AssetsFolderContextReader;
    render(
      <FileManager
        view={ApplicationRoute.Prompts}
        label="label"
        columnDefs={[{ field: 'name' }, { field: 'author' }]}
        getContext={() => context}
      />,
    );
  };

  const attachGrid = (api: ReturnType<typeof makeApi>) => {
    act(() => {
      (lastProps().onGridApiChange as (api: unknown) => void)(api);
    });
  };

  beforeEach(() => {
    dialFileManagerPropsSpy.mockClear();
    localStorage.clear();
    sessionStorage.clear();
  });

  test('hands the persistence handlers to the grid', () => {
    renderPrompts();

    expect(lastGridOptions()).toMatchObject({
      onFilterChanged: expect.any(Function),
      onSortChanged: expect.any(Function),
      onColumnMoved: expect.any(Function),
      onColumnResized: expect.any(Function),
      onGridColumnsChanged: expect.any(Function),
    });
  });

  test('restores the stored state of the list once the grid is attached', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(STORED_MODEL));
    renderPrompts();
    const api = makeApi();

    attachGrid(api);

    expect(api.setFilterModel).toHaveBeenCalledWith(STORED_MODEL.filters);
    expect(api.applyColumnState).toHaveBeenCalledWith({
      state: [
        { colId: 'author', sort: 'asc' },
        { colId: 'name', width: 420, flex: null },
      ],
      applyOrder: true,
    });
  });

  test('restores the stored state again when the library rebuilds the columns', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(STORED_MODEL));
    renderPrompts();
    const api = makeApi();

    act(() => {
      (lastGridOptions().onGridColumnsChanged as (event: unknown) => void)({ api });
    });

    expect(api.applyColumnState).toHaveBeenCalledWith(expect.objectContaining({ applyOrder: true }));
  });

  test('gives a dragged column its stored width as a fixed width', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(STORED_MODEL));
    renderPrompts();

    const { columnDefs } = lastProps().gridOptions as { columnDefs: ColDef[] };
    expect(columnDefs.find((col) => col.field === 'name')).toMatchObject({ width: 420, flex: null });
  });

  test('stores filters in the list entry and never in session storage', () => {
    renderPrompts();
    const api = { ...makeApi(), getFilterModel: vi.fn(() => ({ name: { filter: 'readme' } })) };
    attachGrid(api);

    act(() => {
      (lastGridOptions().onFilterChanged as (event: unknown) => void)({ api });
    });

    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').filters).toEqual({ name: { filter: 'readme' } });
    expect(sessionStorage.length).toBe(0);
  });
});

describe('FileManager — reset filters', () => {
  const lastProps = () => dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as Record<string, unknown>;

  const makeApi = (filters: Record<string, unknown>) => {
    const listeners: Record<string, () => void> = {};
    return {
      getFilterModel: vi.fn(() => filters),
      setFilterModel: vi.fn(),
      applyColumnState: vi.fn(),
      getColumnState: vi.fn(() => []),
      addEventListener: vi.fn((event: string, listener: () => void) => {
        listeners[event] = listener;
      }),
      removeEventListener: vi.fn(),
      listeners,
    };
  };

  const renderWithGrid = (api: ReturnType<typeof makeApi>) => {
    const context = { files: [], fetchFiles: vi.fn() } as unknown as AssetsFolderContextReader;
    render(<FileManager view={ApplicationRoute.Prompts} label="label" columnDefs={[]} getContext={() => context} />);
    act(() => {
      (lastProps().onGridApiChange as (api: unknown) => void)(api);
    });
    render((lastProps().toolbarOptions as { additionalButtons: React.ReactNode }).additionalButtons);
  };

  beforeEach(() => {
    dialFileManagerPropsSpy.mockClear();
    localStorage.clear();
  });

  test('offers no reset button while no filter is applied', () => {
    renderWithGrid(makeApi({}));

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.ResetFilters })).toBeNull();
  });

  test('offers the reset button next to the toolbar actions once a filter is applied', () => {
    renderWithGrid(makeApi({ name: { filter: 'readme' } }));

    expect(screen.getByRole('button', { name: ButtonsI18nKey.ResetFilters })).toBeTruthy();
  });

  test('clears only the filters when the reset button is clicked', async () => {
    const user = userEvent.setup();
    const api = makeApi({ name: { filter: 'readme' } });
    renderWithGrid(api);

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.ResetFilters }));

    expect(api.setFilterModel).toHaveBeenCalledWith(null);
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.ResetFilters })).toBeNull();
  });
});

describe('FileManager — org units', () => {
  const lastTreeOptions = () =>
    (dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as { treeOptions: { getItemIcon: (file: unknown) => unknown } })
      .treeOptions;

  const withUnits = (units: Record<string, unknown>) =>
    vi.mocked(useOrgUnits).mockReturnValue({
      units,
      unitsStatus: 'ready',
      ensureUnits: vi.fn(),
      refreshUnits: vi.fn(),
      loadUnits: vi.fn(),
      getOwningUnit: vi.fn(),
    } as unknown as ReturnType<typeof useOrgUnits>);

  beforeEach(() => {
    dialFileManagerPropsSpy.mockClear();
    withUnits({});
  });

  test('reads the units again on mount for a view that can hold unit folders', () => {
    renderFileManager(ApplicationRoute.AssetsToolsets);

    expect(useOrgUnits().refreshUnits).toHaveBeenCalledOnce();
    expect(useOrgUnits().ensureUnits).not.toHaveBeenCalled();
  });

  test('only makes sure the units are loaded for a view without a unit namespace', () => {
    renderFileManager(ApplicationRoute.PlatformModels);

    expect(useOrgUnits().ensureUnits).toHaveBeenCalledOnce();
    expect(useOrgUnits().refreshUnits).not.toHaveBeenCalled();
  });

  test('does not read the units again when the same view re-renders', () => {
    const fetchFiles = renderFileManager(ApplicationRoute.AssetsToolsets);
    fetchFiles.rerender();

    expect(useOrgUnits().refreshUnits).toHaveBeenCalledOnce();
  });

  test.each([
    ApplicationRoute.AssetsApplications,
    ApplicationRoute.AssetsToolsets,
    ApplicationRoute.Prompts,
    ApplicationRoute.Files,
  ])('offers upload in a writable unit root on %s', (view) => {
    withUnits({ 'public/Acme/Risk/': { id: 'u1' } });
    appContextMock.use(() => ({ isReadOnlyAdmin: false, isUnitMode: true, canWriteAt: () => true }));
    renderFileManager(view, undefined, false, 'public/Acme/Risk/');

    const props = dialFileManagerPropsSpy.mock.lastCall?.[0] as ComponentProps<typeof DialFileManager>;
    expect(props.toolbarOptions?.newActions?.uploadFiles).toBeDefined();
    expect(props.toolbarOptions?.newActions?.newFolder).toBeDefined();
  });

  test.each([
    ApplicationRoute.AssetsApplications,
    ApplicationRoute.AssetsToolsets,
    ApplicationRoute.Prompts,
    ApplicationRoute.Files,
  ])('withholds upload in a read-only unit root on %s', (view) => {
    withUnits({ 'public/Acme/Risk/': { id: 'u1' } });
    appContextMock.use(() => ({ isReadOnlyAdmin: false, isUnitMode: true, canWriteAt: () => false }));
    renderFileManager(view, undefined, false, 'public/Acme/Risk/');

    const props = dialFileManagerPropsSpy.mock.lastCall?.[0] as ComponentProps<typeof DialFileManager>;
    expect(props.toolbarOptions?.newActions?.uploadFiles).toBeUndefined();
  });

  test('does not add upload to a listing without that action', () => {
    withUnits({ 'public/Acme/Risk/': { id: 'u1' } });
    renderFileManager(ApplicationRoute.Skills, undefined, false, 'public/Acme/Risk/');

    const props = dialFileManagerPropsSpy.mock.lastCall?.[0] as ComponentProps<typeof DialFileManager>;
    expect(props.toolbarOptions?.newActions?.uploadFiles).toBeUndefined();
  });

  test('retains upload for an ordinary folder', () => {
    withUnits({ 'public/Acme/Risk/': { id: 'u1' } });
    renderFileManager(ApplicationRoute.Prompts, undefined, false, 'public/Acme/Risk/docs/');

    const props = dialFileManagerPropsSpy.mock.lastCall?.[0] as ComponentProps<typeof DialFileManager>;
    expect(props.toolbarOptions?.newActions?.uploadFiles).toBeDefined();
  });

  test('withholds upload from a read-only administrator at a unit root', () => {
    withUnits({ 'public/Acme/Risk/': { id: 'u1' } });
    appContextMock.use(() => ({ isReadOnlyAdmin: true, isUnitMode: false, canWriteAt: () => true }));
    renderFileManager(ApplicationRoute.Prompts, undefined, false, 'public/Acme/Risk/');

    const props = dialFileManagerPropsSpy.mock.lastCall?.[0] as ComponentProps<typeof DialFileManager>;
    expect(props.toolbarOptions?.newActions?.uploadFiles).toBeUndefined();
  });

  test('gives only a unit folder a tree icon', () => {
    withUnits({ 'public/Acme/': { id: 'u1' } });
    renderFileManager();

    const { getItemIcon } = lastTreeOptions();

    expect(getItemIcon({ nodeType: 'folder', path: 'public/Acme/' })).toBeTruthy();
    expect(getItemIcon({ nodeType: 'folder', path: 'public/Other/' })).toBeUndefined();
    expect(getItemIcon({ nodeType: 'item', path: 'public/Acme/' })).toBeUndefined();
  });

  test('gives no tree icon when there are no units', () => {
    renderFileManager();

    expect(lastTreeOptions().getItemIcon({ nodeType: 'folder', path: 'public/Acme/' })).toBeUndefined();
  });

  const lastProps = () => dialFileManagerPropsSpy.mock.calls.at(-1)?.[0] as Record<string, any>;

  test('rejects copying a protected unit folder before opening the picker', () => {
    withUnits({ 'public/Acme/': { id: 'u1' } });
    renderFileManager();
    const request = {
      mode: DestinationFolderMode.Copy,
      items: [{ name: 'Acme', path: 'public/Acme/', nodeType: 'folder' }],
      sourceFolder: 'public/',
      cancel: vi.fn(),
      confirm: vi.fn(),
    } as unknown as DialDestinationRequest;

    act(() => lastProps().onDestinationRequest(request));

    expect(request.cancel).toHaveBeenCalledOnce();
    expect(notificationMock.showNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: FoldersI18nKey.UnitFolderRestriction }),
    );
  });

  test('gives the grid the same unit icon as the tree', () => {
    withUnits({ 'public/Acme/': { id: 'u1' } });
    renderFileManager();

    const { getItemIcon } = lastProps().gridOptions;

    expect(getItemIcon({ nodeType: 'folder', path: 'public/Acme/' })).toBeTruthy();
    expect(getItemIcon({ nodeType: 'folder', path: 'public/Other/' })).toBeUndefined();
  });

  describe('getItemActionRestriction', () => {
    const restriction = (file: object, action: string) => lastProps().getItemActionRestriction(file, action);
    const folder = (path: string) => ({ nodeType: 'folder', path });

    beforeEach(() => {
      withUnits({ 'public/Acme/Risk/': { id: 'u1' } });
      renderFileManager();
    });

    test.each(['move', 'copy', 'rename', 'delete'])('blocks %s on a unit folder with the unit reason', (action) => {
      expect(restriction(folder('public/Acme/Risk/'), action)).toBe(FoldersI18nKey.UnitFolderRestriction);
    });

    test.each(['move', 'copy', 'rename', 'delete'])('blocks %s on a folder containing a unit', (action) => {
      expect(restriction(folder('public/Acme/'), action)).toBe(FoldersI18nKey.ContainsUnitRestriction);
    });

    test('blocks export of a unit folder with its own reason', () => {
      expect(restriction(folder('public/Acme/Risk/'), 'download')).toBe(FoldersI18nKey.UnitFolderExportRestriction);
    });

    test('leaves other actions available', () => {
      expect(restriction(folder('public/Acme/'), 'download')).toBeUndefined();
    });

    test('leaves a folder inside a unit that contains no unit available', () => {
      expect(restriction(folder('public/Acme/Risk/docs/'), 'delete')).toBeUndefined();
    });

    test('leaves files available', () => {
      expect(restriction({ nodeType: 'item', path: 'public/Acme/Risk/' }, 'delete')).toBeUndefined();
    });
  });

  test('restricts nothing when there are no units', () => {
    renderFileManager();

    expect(
      lastProps().getItemActionRestriction({ nodeType: 'folder', path: 'public/Acme/' }, 'delete'),
    ).toBeUndefined();
  });
});

describe('FileManager — unit mode', () => {
  beforeEach(() => {
    dialFileManagerPropsSpy.mockClear();
    unitContext.isUnitMode = true;
    unitContext.canWriteAt.mockReturnValue(true);
  });

  afterEach(() => {
    unitContext.isUnitMode = false;
  });

  const lastProps = () => dialFileManagerPropsSpy.mock.lastCall?.[0] as { onCreateFolder?: unknown };

  test('never fetches the admin-only platform root', () => {
    const fetchFiles = renderFileManager();

    expect(fetchFiles).toHaveBeenCalledOnce();
    expect(fetchFiles.mock.calls[0][0]).not.toContain('platform/');
    expect(fetchFiles.mock.calls[0][0]).toContain('public/');
  });

  test('offers folder creation when the owning unit grants write on the view namespace', () => {
    renderFileManager();

    expect(unitContext.canWriteAt).toHaveBeenCalledWith(UnitNamespace.APPLICATIONS, '');
    expect(lastProps().onCreateFolder).toBeDefined();
  });

  test('withholds folder creation when the owning unit does not grant write', () => {
    unitContext.canWriteAt.mockReturnValue(false);

    renderFileManager();

    expect(lastProps().onCreateFolder).toBeUndefined();
  });

  test('withholds folder creation for a view with no unit namespace', () => {
    renderFileManager(ApplicationRoute.PlatformRoles);

    expect(lastProps().onCreateFolder).toBeUndefined();
  });
});
