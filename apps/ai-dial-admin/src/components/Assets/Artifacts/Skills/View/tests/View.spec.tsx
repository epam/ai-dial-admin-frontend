import { appContextMock } from '@/test-mocks/app-context';
import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getSkillManifest, removeSkillFile, uploadSkillFile } from '@/src/app/[lang]/skills/actions';
import { SkillStaging } from '@/src/components/Assets/Artifacts/Skills/Explorer/use-skill-staging';
import { EntityFieldsI18nKey } from '@/src/constants/i18n';
import { DialSkillResource } from '@/src/models/dial/resource';
import SkillView from '../View';

vi.mock('@/src/app/[lang]/skills/actions', () => ({
  getSkill: vi.fn(),
  getSkills: vi.fn(),
  getSkillManifest: vi.fn(),
  removeSkill: vi.fn(),
  bulkDeleteSkills: vi.fn(),
  uploadSkillFile: vi.fn(),
  removeSkillFile: vi.fn(),
  moveSkills: vi.fn(),
}));

// The explorer has its own specs; this stand-in only stages changes the way the real one does.
vi.mock('@/src/components/Assets/Artifacts/Skills/Explorer/SkillExplorer', () => ({
  default: ({ staging, skillPath, isReadOnly }: { staging: SkillStaging; skillPath: string; isReadOnly?: boolean }) => (
    <div>
      <span>
        explorer:{skillPath}:{String(Boolean(isReadOnly))}
      </span>
      <button onClick={() => staging.files.addFile('docs/notes.md', new File(['content'], 'notes.md'))}>
        stage-add
      </button>
      <button onClick={() => staging.files.removeFile('old.md')}>stage-remove</button>
      <button onClick={() => staging.manifest.onChangeDescription('Changed')}>stage-description</button>
      <button
        onClick={() => {
          staging.files.createFolder('', 'empty');
        }}
      >
        stage-folder
      </button>
    </div>
  ),
}));

const { showNotification } = notificationMock;
const { refresh, push } = navigationMock.router;

const MANIFEST = '---\nname: my-skill\ndescription: Does a thing\n---\nBody text.\n';

beforeEach(() => {
  navigationMock.setPathname('/skills/my-skill');
  vi.mocked(getSkillManifest).mockResolvedValue({ success: true, response: MANIFEST });
  vi.mocked(uploadSkillFile).mockResolvedValue({ success: true });
  vi.mocked(removeSkillFile).mockResolvedValue({ success: true });
});

const buildSkill = (overrides?: Partial<DialSkillResource>): DialSkillResource => ({
  name: 'my-skill',
  path: 'public/my-skill',
  folderId: 'public/',
  etag: 'etag-1',
  files: [{ name: 'SKILL.md' }, { name: 'old.md' }],
  // The skill read's only grafted fields: author/dates come from the skill's listing row, so they
  // live under `_metadata` (see `DialSkillResource`), while `name`/`path`/`folderId` stay flat.
  _metadata: {
    author: 'author@example.com',
    createdAt: '1700000000000',
    updatedAt: '1700000001000',
  },
  ...overrides,
});

const renderView = async (skill = buildSkill()) => {
  const user = userEvent.setup();
  render(<SkillView skill={skill} />);
  // Staging a description needs the manifest, which is read on mount.
  await vi.waitFor(() => expect(getSkillManifest).toHaveBeenCalledWith('public/my-skill'));
  return user;
};

const stage = async (user: ReturnType<typeof userEvent.setup>, name: string) =>
  user.click(screen.getByRole('button', { name }));

describe('SkillView', () => {
  test('renders the skill name, path, author, dates and the explorer, without tabs', async () => {
    await renderView();

    expect(screen.getAllByText('my-skill').length).toBeGreaterThan(0);
    expect(screen.getByText('public/my-skill')).toBeInTheDocument();
    expect(screen.getByText('author@example.com')).toBeInTheDocument();
    expect(screen.getByText(EntityFieldsI18nKey.createdAt)).toBeInTheDocument();
    expect(screen.getByText(EntityFieldsI18nKey.updatedAt)).toBeInTheDocument();
    expect(screen.getByText('explorer:public/my-skill:false')).toBeInTheDocument();
    expect(screen.getByText('explorer:public/my-skill:false').closest('.bg-layer-raised-subtle')).toHaveClass(
      'shadow-md',
      'rounded-tl-xl',
    );
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  test('passes the read-only state to the explorer', async () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    await renderView();

    expect(screen.getByText('explorer:public/my-skill:true')).toBeInTheDocument();
  });

  test('shows no Save/Discard buttons until something is staged', async () => {
    await renderView();

    expect(screen.queryByRole('button', { name: /save/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /discard/i })).not.toBeInTheDocument();
  });

  test('shows Save/Discard once a file is staged, and uploads it at its path on Save', async () => {
    const user = await renderView();

    await stage(user, 'stage-add');
    await user.click(await screen.findByRole('button', { name: /save/i }));

    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(uploadSkillFile).toHaveBeenCalledWith('public/my-skill', 'docs/notes.md', expect.any(FormData));
    expect(showNotification).toHaveBeenCalledOnce();
  });

  test('stages the removal of a saved file and deletes it on Save', async () => {
    const user = await renderView();

    await stage(user, 'stage-remove');
    await user.click(await screen.findByRole('button', { name: /save/i }));

    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(removeSkillFile).toHaveBeenCalledWith('public/my-skill', 'old.md');
  });

  test('writes the manifest first, then removals, then uploads', async () => {
    const user = await renderView();

    await stage(user, 'stage-add');
    await stage(user, 'stage-remove');
    await stage(user, 'stage-description');
    await user.click(await screen.findByRole('button', { name: /save/i }));

    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    const [manifestUpload, fileUpload] = vi.mocked(uploadSkillFile).mock.invocationCallOrder;
    const [removal] = vi.mocked(removeSkillFile).mock.invocationCallOrder;
    expect(manifestUpload).toBeLessThan(removal);
    expect(removal).toBeLessThan(fileUpload);
  });

  test('reassembles SKILL.md from the staged description and uploads it', async () => {
    const user = await renderView();

    await stage(user, 'stage-description');
    await user.click(await screen.findByRole('button', { name: /save/i }));

    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    const [path, filePath, formData] = vi.mocked(uploadSkillFile).mock.calls[0];
    expect(path).toBe('public/my-skill');
    expect(filePath).toBe('SKILL.md');
    expect(await (formData.get('file') as File).text()).toContain('description: Changed');
  });

  test('offers Save for a folder that holds no file, and writes nothing for it', async () => {
    const user = await renderView();

    await stage(user, 'stage-folder');
    await user.click(await screen.findByRole('button', { name: /save/i }));

    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(uploadSkillFile).not.toHaveBeenCalled();
    expect(removeSkillFile).not.toHaveBeenCalled();
  });

  test('discarding staged changes clears them without calling Core', async () => {
    const user = await renderView();

    await stage(user, 'stage-add');
    await stage(user, 'stage-description');
    await user.click(await screen.findByRole('button', { name: /discard/i }));
    await user.click(await screen.findByRole('button', { name: /discard/i }));

    expect(screen.queryByRole('button', { name: /save/i })).not.toBeInTheDocument();
    expect(uploadSkillFile).not.toHaveBeenCalled();
    expect(removeSkillFile).not.toHaveBeenCalled();
  });

  test('shows an error notification and does not refresh when a file write fails', async () => {
    vi.mocked(uploadSkillFile).mockResolvedValue({ success: false, errorHeader: 'Nope', errorMessage: 'rejected' });
    const user = await renderView();

    await stage(user, 'stage-add');
    await user.click(await screen.findByRole('button', { name: /save/i }));

    await vi.waitFor(() => expect(showNotification).toHaveBeenCalledOnce());
    expect(refresh).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  test('keeps a manifest edit staged when Core rejects the frontmatter', async () => {
    vi.mocked(uploadSkillFile).mockResolvedValue({ success: false, errorMessage: 'invalid frontmatter' });
    const user = await renderView();

    await stage(user, 'stage-description');
    await user.click(await screen.findByRole('button', { name: /save/i }));

    await vi.waitFor(() => expect(showNotification).toHaveBeenCalledOnce());
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });

  test('shows a generic error notification instead of failing silently when a write rejects', async () => {
    vi.mocked(removeSkillFile).mockRejectedValue(new Error('network error'));
    const user = await renderView();

    await stage(user, 'stage-remove');
    await user.click(await screen.findByRole('button', { name: /save/i }));

    await vi.waitFor(() => expect(showNotification).toHaveBeenCalledOnce());
    expect(refresh).not.toHaveBeenCalled();
  });
});
