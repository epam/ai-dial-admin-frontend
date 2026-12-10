import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getSkillManifest } from '@/src/app/[lang]/skills/actions';
import { ButtonsI18nKey, SkillExplorerI18nKey } from '@/src/constants/i18n';
import SkillExplorer from '../SkillExplorer';
import { SkillStaging, useSkillStaging } from '../use-skill-staging';

vi.mock('@epam/ai-dial-react-file-manager', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@epam/ai-dial-react-file-manager')>()),
  DialFoldersTree: (await import('./dial-folders-tree-mock')).DialFoldersTreeMock,
}));

vi.mock('@/src/app/[lang]/skills/actions', () => ({
  getSkillManifest: vi.fn(),
  uploadSkillFile: vi.fn(),
  removeSkillFile: vi.fn(),
}));

vi.mock('@/src/components/Assets/Artifacts/Skills/View/SkillManifestTab', () => ({
  default: ({
    description,
    onChangeDescription,
  }: {
    description: string;
    onChangeDescription: (value: string) => void;
  }) => (
    <div>
      <span>manifest-description:{description}</span>
      <button onClick={() => onChangeDescription('Edited')}>edit-description</button>
    </div>
  ),
}));

vi.mock('../SkillFilePreview', () => ({
  default: ({ path, stagedFile }: { path: string; stagedFile?: File }) => (
    <div>
      preview:{path}:{stagedFile ? 'staged' : 'saved'}
    </div>
  ),
}));

vi.mock('@/src/components/Common/StoredFilesPicker/StoredFilesPicker', () => ({
  default: ({ isOpen, onPick, onClose }: { isOpen: boolean; onPick: (files: File[]) => void; onClose: () => void }) =>
    isOpen ? (
      <button
        onClick={() => {
          onPick([new File(['x'], 'from-dial.csv')]);
          onClose();
        }}
      >
        pick-dial-file
      </button>
    ) : null,
}));

const SAVED = ['SKILL.md', 'notes.txt', 'scripts/build.py'];
const CONTENT = '---\nname: my-skill\ndescription: Does a thing\n---\n# Body';

let staging: SkillStaging;

const Harness = ({ isReadOnly }: { isReadOnly?: boolean }) => {
  staging = useSkillStaging({ skillPath: 'public/skills/my-skill', savedPaths: SAVED });
  return <SkillExplorer skillPath="public/skills/my-skill" staging={staging} isReadOnly={isReadOnly} />;
};

const renderExplorer = async (isReadOnly = false) => {
  const user = userEvent.setup();
  const { container } = render(<Harness isReadOnly={isReadOnly} />);
  await screen.findByText('manifest-description:Does a thing');
  return { user, root: container.firstChild as HTMLElement };
};

const openAddMenu = async (user: ReturnType<typeof userEvent.setup>, item: SkillExplorerI18nKey) => {
  await user.click(screen.getByRole('button', { name: SkillExplorerI18nKey.AddMenuLabel }));
  await user.click(await screen.findByRole('menuitem', { name: item }));
};

const folderNameInput = () =>
  screen.getByRole<HTMLInputElement>('textbox', { name: SkillExplorerI18nKey.FolderNameLabel });

// Pasting is one input event, so a slow runner cannot drop keystrokes the way per-key typing can.
const enterFolderName = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await screen.findByRole('textbox', { name: SkillExplorerI18nKey.FolderNameLabel });
  await user.click(folderNameInput());
  await user.paste(name);
  await waitFor(() => expect(folderNameInput().value).toBe(name));
};

const dropzone = () => screen.getByLabelText(SkillExplorerI18nKey.UploadDropZoneLabel);
const confirmUpload = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: ButtonsI18nKey.Add }));

const removeButtonOf = (name: string) =>
  within(screen.getByRole('button', { name }).closest('li') as HTMLElement).getAllByRole('button', {
    name: SkillExplorerI18nKey.RemoveEntry,
  })[0];

const fileDrag = (files: File[]) => ({ dataTransfer: { types: ['Files'], files } });

beforeEach(() => {
  vi.mocked(getSkillManifest).mockResolvedValue({ success: true, response: CONTENT });
});

describe('SkillExplorer', () => {
  test('opens with SKILL.md selected and its manifest in the detail pane', async () => {
    await renderExplorer();

    expect(screen.getByRole('tree', { name: SkillExplorerI18nKey.FilesTreeAriaLabel })).toBeTruthy();
    expect(screen.getByRole('region', { name: SkillExplorerI18nKey.DetailPaneAriaLabel })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'SKILL.md' })).toBeTruthy();
  });

  test('previews a file when it is selected in the tree', async () => {
    const { user } = await renderExplorer();

    await user.click(screen.getByRole('button', { name: 'build.py' }));

    expect(screen.getByText('preview:scripts/build.py:saved')).toBeTruthy();
  });

  test('lists the entries of a selected folder and opens one from there', async () => {
    const { user } = await renderExplorer();

    await user.click(screen.getByRole('button', { name: 'scripts' }));
    const listing = screen.getByRole('list', { name: SkillExplorerI18nKey.FolderListingAriaLabel });
    await user.click(within(listing).getByRole('button', { name: /build\.py/ }));

    expect(screen.getByText('preview:scripts/build.py:saved')).toBeTruthy();
  });

  test('keeps a staged manifest edit when another file is selected and SKILL.md is selected again', async () => {
    const { user } = await renderExplorer();

    await user.click(screen.getByRole('button', { name: 'edit-description' }));
    await user.click(screen.getByRole('button', { name: 'notes.txt' }));
    await user.click(screen.getByRole('button', { name: 'SKILL.md' }));

    expect(screen.getByText('manifest-description:Edited')).toBeTruthy();
    expect(staging.manifest.isManifestChanged).toBe(true);
  });

  test('adds files from the device through the upload popup, into the selected folder', async () => {
    const { user } = await renderExplorer();

    await user.click(screen.getByRole('button', { name: 'scripts' }));
    await openAddMenu(user, SkillExplorerI18nKey.UploadFromDevice);
    expect(await screen.findByText(SkillExplorerI18nKey.UploadDialogTitle)).toBeTruthy();
    await user.upload(dropzone(), new File(['x'], 'run.sh'));
    await confirmUpload(user);

    expect(staging.files.addedFiles.map(({ path }) => path)).toEqual(['scripts/run.sh']);
    expect(staging.isChanged).toBe(true);
  });

  test('stages nothing until the popup is confirmed', async () => {
    const { user } = await renderExplorer();

    await openAddMenu(user, SkillExplorerI18nKey.UploadFromDevice);
    await user.upload(dropzone(), new File(['x'], 'run.sh'));
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(staging.files.addedFiles).toEqual([]);
  });

  test('adds to the bundle root when a file is selected', async () => {
    const { user } = await renderExplorer();

    await user.click(screen.getByRole('button', { name: 'build.py' }));
    await openAddMenu(user, SkillExplorerI18nKey.UploadFromDevice);
    await user.upload(dropzone(), new File(['x'], 'run.sh'));
    await confirmUpload(user);

    expect(staging.files.addedFiles.map(({ path }) => path)).toEqual(['run.sh']);
  });

  test('lists files picked from DIAL files in the upload popup, and stages them on Add', async () => {
    const { user } = await renderExplorer();

    await openAddMenu(user, SkillExplorerI18nKey.AddFromDialFiles);
    await user.click(await screen.findByRole('button', { name: 'pick-dial-file' }));

    expect(await screen.findByText('from-dial.csv')).toBeTruthy();
    expect(staging.files.addedFiles).toEqual([]);

    await confirmUpload(user);
    expect(staging.files.addedFiles.map(({ path }) => path)).toEqual(['from-dial.csv']);
  });

  test('keeps the selection when files are added', async () => {
    const { user } = await renderExplorer();

    await user.click(screen.getByRole('button', { name: 'notes.txt' }));
    await openAddMenu(user, SkillExplorerI18nKey.UploadFromDevice);
    await user.upload(dropzone(), new File(['x'], 'run.sh'));
    await confirmUpload(user);

    expect(screen.getByText('preview:notes.txt:saved')).toBeTruthy();
  });

  test('asks before replacing a path that already exists and stages it once confirmed', async () => {
    const { user } = await renderExplorer();

    await openAddMenu(user, SkillExplorerI18nKey.UploadFromDevice);
    await user.upload(dropzone(), new File(['new'], 'notes.txt'));

    expect(await screen.findByText(SkillExplorerI18nKey.ConflictTitle)).toBeTruthy();
    expect(staging.files.addedFiles).toEqual([]);

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Confirm }));
    await confirmUpload(user);

    expect(staging.files.addedFiles.map(({ path }) => path)).toEqual(['notes.txt']);
  });

  test('opens the upload popup with files dropped on the explorer, into the selected folder', async () => {
    const { user, root } = await renderExplorer();
    await user.click(screen.getByRole('button', { name: 'scripts' }));

    fireEvent.dragEnter(root, fileDrag([]));
    expect(screen.getAllByText(SkillExplorerI18nKey.DropOverlayTitle).length).toBeGreaterThan(0);
    fireEvent.drop(root, fileDrag([new File(['x'], 'dropped.sh')]));

    expect(await screen.findByText('scripts/dropped.sh')).toBeTruthy();
    await confirmUpload(user);
    expect(staging.files.addedFiles.map(({ path }) => path)).toEqual(['scripts/dropped.sh']);
  });

  test('creates a temporary folder, shows it and selects it', async () => {
    const { user } = await renderExplorer();

    await openAddMenu(user, SkillExplorerI18nKey.CreateFolder);
    await enterFolderName(user, 'docs');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

    expect(staging.files.draftFolders).toEqual(['docs']);
    expect(screen.getByRole('button', { name: 'docs' })).toBeTruthy();
    expect(await screen.findByText(SkillExplorerI18nKey.EmptyFolderTitle)).toBeTruthy();
  });

  test('offers the add actions in a folder’s own menu, targeting that folder', async () => {
    const { user } = await renderExplorer();

    await user.click(screen.getByRole('button', { name: `scripts:${SkillExplorerI18nKey.UploadFromDevice}` }));
    await user.upload(dropzone(), new File(['x'], 'run.sh'));
    await confirmUpload(user);

    expect(staging.files.addedFiles.map(({ path }) => path)).toEqual(['scripts/run.sh']);
  });

  test('creates a folder inside the folder whose menu was used', async () => {
    const { user } = await renderExplorer();

    await user.click(screen.getByRole('button', { name: `scripts:${SkillExplorerI18nKey.CreateFolder}` }));
    await enterFolderName(user, 'lib');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

    await waitFor(() => expect(staging.files.draftFolders).toEqual(['scripts/lib']));
  });

  test('removes a folder from its own menu', async () => {
    const { user } = await renderExplorer();

    await user.click(screen.getByRole('button', { name: `scripts:${ButtonsI18nKey.Remove}` }));

    expect(staging.files.removedPaths).toEqual(['scripts/build.py']);
  });

  test('stages the removal of a file and falls back to SKILL.md when it was selected', async () => {
    const { user } = await renderExplorer();

    await user.click(screen.getByRole('button', { name: 'notes.txt' }));
    await user.click(removeButtonOf('notes.txt'));

    expect(staging.files.removedPaths).toEqual(['notes.txt']);
    expect(screen.queryByRole('button', { name: 'notes.txt' })).toBeNull();
    expect(await screen.findByText('manifest-description:Does a thing')).toBeTruthy();
  });

  test('falls back to SKILL.md when a selected temporary folder is discarded', async () => {
    const { user } = await renderExplorer();
    await openAddMenu(user, SkillExplorerI18nKey.CreateFolder);
    await enterFolderName(user, 'docs');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Create }));

    act(() => staging.discard());

    await waitFor(() => expect(screen.queryByRole('button', { name: 'docs' })).toBeNull());
    expect(screen.getByRole('heading', { name: 'SKILL.md' })).toBeTruthy();
  });

  test('offers no editing controls to a read-only admin, and ignores dropped files', async () => {
    const { root } = await renderExplorer(true);

    expect(screen.queryByRole('button', { name: SkillExplorerI18nKey.AddMenuLabel })).toBeNull();
    expect(screen.queryByRole('button', { name: SkillExplorerI18nKey.RemoveEntry })).toBeNull();
    expect(screen.queryByRole('button', { name: /scripts:/ })).toBeNull();

    fireEvent.drop(root, fileDrag([new File(['x'], 'dropped.sh')]));
    expect(screen.queryByText(SkillExplorerI18nKey.UploadDialogTitle)).toBeNull();
  });
});
