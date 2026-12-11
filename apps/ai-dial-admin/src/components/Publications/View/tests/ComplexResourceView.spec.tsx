import { notificationMock } from '@/test-mocks/notification';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRouter } from 'next/navigation';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getContextLimits, getProjectManifest, uploadProjectFile } from '@/src/app/[lang]/projects/actions';
import { getSkillManifest, removeSkillFile, uploadSkillFile } from '@/src/app/[lang]/skills/actions';
import { updatePublication } from '@/src/app/actions/publications';
import { ActionType, ProjectPublication, SkillPublication } from '@/src/models/dial/publications';
import { ApplicationRoute } from '@/src/types/routes';
import ComplexResourcePublicationView from '../ComplexResourceView';

vi.mock('@/src/hooks/use-protected-request', () => ({
  useProtectedRequest: () => vi.fn((fn, ...args) => fn(...args)),
}));

vi.mock('@/src/app/actions/publications', () => ({ updatePublication: vi.fn() }));
vi.mock('@/src/app/[lang]/folders-storage/actions', () => ({ getRules: vi.fn() }));

vi.mock('@/src/app/[lang]/projects/actions', () => ({
  getProject: vi.fn(),
  getProjects: vi.fn(),
  getProjectManifest: vi.fn(),
  getContextLimits: vi.fn(),
  uploadProjectFile: vi.fn(),
  removeProjectFile: vi.fn(),
}));

vi.mock('@/src/app/[lang]/skills/actions', () => ({
  getSkills: vi.fn(),
  getSkillManifest: vi.fn(),
  uploadSkillFile: vi.fn(),
  removeSkillFile: vi.fn(),
}));

const { showNotification } = notificationMock;

vi.mock('@/src/components/EntityHeaderControls/PublicationsHeader', () => ({
  default: ({ isChanged, onSave, onDiscard }: any) => (
    <div>
      <span>{isChanged ? 'changed' : 'unchanged'}</span>
      <button onClick={onSave}>save</button>
      <button onClick={onDiscard}>discard</button>
    </div>
  ),
}));

vi.mock('../ComplexResourceTabsContent', () => ({
  default: ({ projectStaging, skillStaging, selectedPublication, onChange }: any) => (
    <div>
      <span>description:{projectStaging.description}</span>
      <button
        onClick={() =>
          onChange({
            ...selectedPublication,
            projectResources: [
              {
                ...selectedPublication.projectResources[0],
                projectResource: {
                  ...selectedPublication.projectResources[0].projectResource,
                  path: 'elsewhere/my-project',
                },
              },
            ],
          })
        }
      >
        rewrite-project-path
      </button>
      <button onClick={() => projectStaging.onChangeDescription('changed')}>stage-project-description</button>
      <button onClick={() => skillStaging.files.addFile('docs/a.md', new File(['x'], 'a.md'))}>stage-skill-file</button>
      <button onClick={() => skillStaging.files.removeFile('old.md')}>stage-skill-removal</button>
      <button onClick={() => skillStaging.manifest.onChangeDescription('Changed')}>stage-skill-description</button>
      <button
        onClick={() => {
          skillStaging.files.createFolder('', 'empty');
        }}
      >
        stage-skill-folder
      </button>
    </div>
  ),
}));

const refresh = vi.fn();
const push = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useRouter).mockReturnValue({ refresh, push } as unknown as ReturnType<typeof useRouter>);
  vi.mocked(updatePublication).mockResolvedValue({ success: true });
  vi.mocked(getProjectManifest).mockResolvedValue({
    success: true,
    response: '---\nname: my-project\ndescription: Original\n---\n\nBe helpful.',
  });
  vi.mocked(getContextLimits).mockResolvedValue({
    allowedExtensions: ['csv'],
    maxFileBytes: 10,
    maxTotalBytes: 100,
    maxFiles: 5,
  });
  vi.mocked(uploadProjectFile).mockResolvedValue({ success: true });
  vi.mocked(uploadSkillFile).mockResolvedValue({ success: true });
});

const projectPublication = (): ProjectPublication =>
  ({
    path: 'publications/public/req-1',
    requestName: 'req-1',
    folderId: 'public/',
    rules: [],
    resourceIssues: [],
    projectResources: [
      {
        action: ActionType.ADD,
        sourceUrl: 'projects/src/my-project',
        targetUrl: 'projects/public/my-project',
        reviewUrl: 'projects/review/my-project',
        projectResource: {
          name: 'my-project',
          path: 'review/my-project',
          folderId: 'review/',
          files: [{ name: 'PROJECT.md' }],
        },
      },
    ],
  }) as unknown as ProjectPublication;

const skillPublication = (): SkillPublication =>
  ({
    path: 'publications/public/req-2',
    requestName: 'req-2',
    folderId: 'public/',
    rules: [],
    resourceIssues: [],
    skillResources: [
      {
        action: ActionType.ADD,
        sourceUrl: 'skills/src/my-skill',
        targetUrl: 'skills/public/my-skill',
        reviewUrl: 'skills/review/my-skill',
        skillResource: {
          name: 'my-skill',
          path: 'review/my-skill',
          folderId: 'review/',
          files: [{ name: 'SKILL.md' }, { name: 'old.md' }],
        },
      },
    ],
  }) as unknown as SkillPublication;

describe('ComplexResourcePublicationView — Project', () => {
  test('reads the project manifest and the context limits for the project path', async () => {
    render(
      <ComplexResourcePublicationView view={ApplicationRoute.ProjectPublications} publication={projectPublication()} />,
    );

    expect(await screen.findByText('description:Original')).toBeTruthy();
    expect(getProjectManifest).toHaveBeenCalledWith('review/my-project');
    expect(getContextLimits).toHaveBeenCalledOnce();
  });

  test('reads the project manifest again when the publication is replaced, e.g. after a save refreshed it', async () => {
    const { rerender } = render(
      <ComplexResourcePublicationView view={ApplicationRoute.ProjectPublications} publication={projectPublication()} />,
    );
    expect(await screen.findByText('description:Original')).toBeTruthy();
    vi.mocked(getProjectManifest).mockResolvedValue({
      success: true,
      response: '---\nname: my-project\ndescription: Saved\n---\n\nBe helpful.',
    });

    rerender(
      <ComplexResourcePublicationView view={ApplicationRoute.ProjectPublications} publication={projectPublication()} />,
    );

    expect(await screen.findByText('description:Saved')).toBeTruthy();
    expect(getProjectManifest).toHaveBeenCalledTimes(2);
    expect(getContextLimits).toHaveBeenCalledOnce();
  });

  test('shows nothing changed until an edit is staged', async () => {
    render(
      <ComplexResourcePublicationView view={ApplicationRoute.ProjectPublications} publication={projectPublication()} />,
    );

    expect(await screen.findByText('description:Original')).toBeTruthy();
    expect(screen.getByText('unchanged')).toBeTruthy();
  });

  test('saves the publication, then writes the staged project edits to PROJECT.md', async () => {
    const user = userEvent.setup();
    render(
      <ComplexResourcePublicationView view={ApplicationRoute.ProjectPublications} publication={projectPublication()} />,
    );
    await screen.findByText('description:Original');

    await user.click(screen.getByRole('button', { name: 'stage-project-description' }));
    expect(await screen.findByText('changed')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(updatePublication).toHaveBeenCalledOnce();
    expect(uploadProjectFile).toHaveBeenCalledWith('review/my-project', 'PROJECT.md', expect.any(FormData));
    const written = await (vi.mocked(uploadProjectFile).mock.calls[0][2].get('file') as File).text();
    expect(written).toBe('---\nname: my-project\ndescription: changed\n---\n\nBe helpful.');
    expect(vi.mocked(updatePublication).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(uploadProjectFile).mock.invocationCallOrder[0],
    );
  });

  test('writes to the path the project had when the publication was loaded, not to an edited copy of it', async () => {
    const user = userEvent.setup();
    render(
      <ComplexResourcePublicationView view={ApplicationRoute.ProjectPublications} publication={projectPublication()} />,
    );
    await screen.findByText('description:Original');

    // The JSON editor can rewrite any field of the edited copy, including the resource path.
    await user.click(screen.getByRole('button', { name: 'rewrite-project-path' }));
    await user.click(screen.getByRole('button', { name: 'stage-project-description' }));
    await user.click(await screen.findByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(uploadProjectFile).toHaveBeenCalledWith('review/my-project', 'PROJECT.md', expect.any(FormData));
    expect(uploadProjectFile).not.toHaveBeenCalledWith('elsewhere/my-project', expect.anything(), expect.anything());
  });

  test('does not touch the project when the publication itself fails to save', async () => {
    vi.mocked(updatePublication).mockResolvedValue({ success: false, errorHeader: 'Boom', errorMessage: 'nope' });
    const user = userEvent.setup();
    render(
      <ComplexResourcePublicationView view={ApplicationRoute.ProjectPublications} publication={projectPublication()} />,
    );
    await screen.findByText('description:Original');

    await user.click(screen.getByRole('button', { name: 'stage-project-description' }));
    await user.click(await screen.findByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(showNotification).toHaveBeenCalledOnce());
    expect(uploadProjectFile).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  test('reports a failed project write and does not refresh', async () => {
    vi.mocked(uploadProjectFile).mockResolvedValue({ success: false, errorHeader: 'Boom', errorMessage: 'nope' });
    const user = userEvent.setup();
    render(
      <ComplexResourcePublicationView view={ApplicationRoute.ProjectPublications} publication={projectPublication()} />,
    );
    await screen.findByText('description:Original');

    await user.click(screen.getByRole('button', { name: 'stage-project-description' }));
    await user.click(await screen.findByRole('button', { name: 'save' }));

    await vi.waitFor(() => expect(showNotification).toHaveBeenCalledOnce());
    expect(refresh).not.toHaveBeenCalled();
  });

  test('discarding reverts the staged edit without contacting Core', async () => {
    const user = userEvent.setup();
    render(
      <ComplexResourcePublicationView view={ApplicationRoute.ProjectPublications} publication={projectPublication()} />,
    );
    await screen.findByText('description:Original');

    await user.click(screen.getByRole('button', { name: 'stage-project-description' }));
    expect(await screen.findByText('description:changed')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'discard' }));

    expect(await screen.findByText('description:Original')).toBeTruthy();
    expect(screen.getByText('unchanged')).toBeTruthy();
    expect(updatePublication).not.toHaveBeenCalled();
    expect(uploadProjectFile).not.toHaveBeenCalled();
  });
});

describe('ComplexResourcePublicationView — Skill', () => {
  const SKILL_MANIFEST = '---\nname: my-skill\ndescription: D\n---\nBody';

  beforeEach(() => {
    vi.mocked(getSkillManifest).mockResolvedValue({ success: true, response: SKILL_MANIFEST });
    vi.mocked(removeSkillFile).mockResolvedValue({ success: true });
  });

  const renderSkill = () => {
    const user = userEvent.setup();
    render(
      <ComplexResourcePublicationView view={ApplicationRoute.SkillPublications} publication={skillPublication()} />,
    );
    return user;
  };

  const stageAndSave = async (user: ReturnType<typeof userEvent.setup>, ...stagings: string[]) => {
    for (const name of stagings) {
      await user.click(screen.getByRole('button', { name }));
    }
    expect(await screen.findByText('changed')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'save' }));
  };

  test('reads SKILL.md on mount, and not the project manifest', async () => {
    renderSkill();

    await vi.waitFor(() => expect(getSkillManifest).toHaveBeenCalledWith('review/my-skill'));
    expect(getProjectManifest).not.toHaveBeenCalled();
  });

  test('does not read the skill manifest for a project publication', async () => {
    render(
      <ComplexResourcePublicationView view={ApplicationRoute.ProjectPublications} publication={projectPublication()} />,
    );

    expect(await screen.findByText('unchanged')).toBeTruthy();
    expect(getSkillManifest).not.toHaveBeenCalled();
  });

  test('saves the publication, then uploads the staged skill file at its path', async () => {
    const user = renderSkill();

    await stageAndSave(user, 'stage-skill-file');

    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(updatePublication).toHaveBeenCalledOnce();
    expect(uploadSkillFile).toHaveBeenCalledWith('review/my-skill', 'docs/a.md', expect.any(FormData));
    expect(vi.mocked(updatePublication).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(uploadSkillFile).mock.invocationCallOrder[0],
    );
    expect(uploadProjectFile).not.toHaveBeenCalled();
  });

  test('deletes a staged removal from the skill bundle after the publication saves', async () => {
    const user = renderSkill();

    await stageAndSave(user, 'stage-skill-removal');

    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(removeSkillFile).toHaveBeenCalledWith('review/my-skill', 'old.md');
  });

  test('writes a staged SKILL.md edit alongside the other staged changes', async () => {
    const user = renderSkill();
    await vi.waitFor(() => expect(getSkillManifest).toHaveBeenCalled());

    await stageAndSave(user, 'stage-skill-description');

    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(vi.mocked(uploadSkillFile).mock.calls[0].slice(0, 2)).toEqual(['review/my-skill', 'SKILL.md']);
  });

  test('writes nothing for a folder that holds no file, but still saves the publication', async () => {
    const user = renderSkill();

    await stageAndSave(user, 'stage-skill-folder');

    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(updatePublication).toHaveBeenCalledOnce();
    expect(uploadSkillFile).not.toHaveBeenCalled();
    expect(removeSkillFile).not.toHaveBeenCalled();
  });

  test('discarding staged skill changes contacts nothing', async () => {
    const user = renderSkill();

    await user.click(screen.getByRole('button', { name: 'stage-skill-file' }));
    expect(await screen.findByText('changed')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'discard' }));

    expect(await screen.findByText('unchanged')).toBeTruthy();
    expect(updatePublication).not.toHaveBeenCalled();
    expect(uploadSkillFile).not.toHaveBeenCalled();
  });

  test('reports a failed file write after the publication saved, and does not refresh', async () => {
    vi.mocked(uploadSkillFile).mockResolvedValue({ success: false, errorHeader: 'Nope' });
    const user = renderSkill();

    await stageAndSave(user, 'stage-skill-file');

    await vi.waitFor(() => expect(showNotification).toHaveBeenCalledOnce());
    expect(refresh).not.toHaveBeenCalled();
  });
});
