import { appContextMock } from '@/test-mocks/app-context';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { EntityFieldsI18nKey } from '@/src/constants/i18n';
import { ProjectPublication, Publication, SkillPublication } from '@/src/models/dial/publications';
import { DialRule } from '@/src/models/dial/rule';
import { ProjectContextLimits } from '@/src/models/project-context';
import { ApplicationRoute } from '@/src/types/routes';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import { ProjectStaging } from '@/src/components/Assets/Artifacts/Projects/View/models';
import ComplexResourceTabsContent from '../ComplexResourceTabsContent';
import { SkillStaging } from '@/src/components/Assets/Artifacts/Skills/Explorer/use-skill-staging';

vi.mock('../Permissions', () => ({
  default: () => <div role="region" aria-label="permissions" />,
}));

vi.mock('@/src/components/Publications/Properties/SkillProperties', () => ({
  default: ({ publication, staging, disabled }: any) => (
    <div role="region" aria-label="skill-properties">
      <span>{publication.path}</span>
      <span>{disabled ? 'skill-disabled' : 'skill-enabled'}</span>
      <button onClick={() => staging.discard()}>discard-skill-staging</button>
    </div>
  ),
}));

vi.mock('@/src/components/Publications/Properties/ProjectProperties', () => ({
  default: ({ staging, disabled }: any) => (
    <div role="region" aria-label="project-properties">
      <span>{disabled ? 'fields-disabled' : 'fields-enabled'}</span>
      <span>{staging.description}</span>
      <span>{staging.instructions}</span>
      <button onClick={() => staging.onChangeDescription('changed')}>change-description</button>
      <button onClick={() => staging.onAddFiles([])}>add-files</button>
    </div>
  ),
}));

const LIMITS: ProjectContextLimits = {
  allowedExtensions: ['csv'],
  maxFileBytes: 1,
  maxTotalBytes: 1,
  maxFiles: 1,
};

const publication = (overrides?: Partial<Publication>): Publication =>
  ({
    path: 'publications/public/req-1',
    requestName: 'req-1',
    author: 'author@example.com',
    displayAuthor: 'Author',
    folderId: 'public/',
    resourceIssues: [],
    ...overrides,
  }) as Publication;

const skillStaging = (): SkillStaging =>
  ({
    isChanged: false,
    reset: vi.fn(),
    discard: vi.fn(),
    apply: vi.fn(),
  }) as unknown as SkillStaging;

const projectStaging = (overrides?: Partial<ProjectStaging>): ProjectStaging => ({
  isLoaded: true,
  description: 'A project',
  instructions: 'Be helpful.',
  storedFiles: [],
  addedFiles: [],
  removedFileNames: [],
  isChanged: false,
  onChangeDescription: vi.fn(),
  onChangeInstructions: vi.fn(),
  onAddFiles: vi.fn(),
  onRemoveStoredFile: vi.fn(),
  onRemoveAddedFile: vi.fn(),
  discard: vi.fn(),
  apply: vi.fn(),
  ...overrides,
});

const renderTabs = (props: {
  view: ApplicationRoute.SkillPublications | ApplicationRoute.ProjectPublications;
  activeTab: EntityViewTab;
  skill?: SkillStaging;
  project?: ProjectStaging;
}) =>
  render(
    <ComplexResourceTabsContent
      view={props.view}
      activeTab={props.activeTab}
      selectedPublication={publication() as SkillPublication & ProjectPublication}
      onChange={vi.fn()}
      isPermissionsChanged={false}
      currentRules={[] as DialRule[]}
      skillStaging={props.skill ?? skillStaging()}
      projectStaging={props.project ?? projectStaging()}
      projectLimits={LIMITS}
    />,
  );

describe('ComplexResourceTabsContent :: Skill publication', () => {
  test('renders the info header and the skill properties on the Properties tab', () => {
    renderTabs({ view: ApplicationRoute.SkillPublications, activeTab: EntityViewTab.Properties });

    expect(screen.getByText(EntityFieldsI18nKey.displayAuthor)).toBeTruthy();
    expect(screen.getByRole('region', { name: 'skill-properties' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'project-properties' })).toBeNull();
  });

  test('hands the skill staging to the skill properties', async () => {
    const user = userEvent.setup();
    const staging = skillStaging();
    renderTabs({ view: ApplicationRoute.SkillPublications, activeTab: EntityViewTab.Properties, skill: staging });

    await user.click(screen.getByRole('button', { name: 'discard-skill-staging' }));

    expect(staging.discard).toHaveBeenCalledOnce();
  });

  test('enables the skill properties for an editing admin', () => {
    renderTabs({ view: ApplicationRoute.SkillPublications, activeTab: EntityViewTab.Properties });

    expect(screen.getByText('skill-enabled')).toBeTruthy();
  });

  test('disables the skill properties for a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderTabs({ view: ApplicationRoute.SkillPublications, activeTab: EntityViewTab.Properties });

    expect(screen.getByText('skill-disabled')).toBeTruthy();
  });

  test('renders no skill properties on the Permissions tab', () => {
    renderTabs({ view: ApplicationRoute.SkillPublications, activeTab: EntityViewTab.Permissions });

    expect(screen.queryByRole('region', { name: 'skill-properties' })).toBeNull();
  });
});

describe('ComplexResourceTabsContent :: Project publication', () => {
  test('renders the info header and the project properties on the Properties tab', () => {
    renderTabs({ view: ApplicationRoute.ProjectPublications, activeTab: EntityViewTab.Properties });

    expect(screen.getByText(EntityFieldsI18nKey.displayAuthor)).toBeTruthy();
    expect(screen.getByRole('region', { name: 'project-properties' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'skill-properties' })).toBeNull();
  });

  test('passes the staged description and instructions to the project properties', () => {
    renderTabs({ view: ApplicationRoute.ProjectPublications, activeTab: EntityViewTab.Properties });

    expect(screen.getByText('A project')).toBeTruthy();
    expect(screen.getByText('Be helpful.')).toBeTruthy();
  });

  test('enables the project fields once PROJECT.md has been read', () => {
    renderTabs({ view: ApplicationRoute.ProjectPublications, activeTab: EntityViewTab.Properties });

    expect(screen.getByText('fields-enabled')).toBeTruthy();
  });

  test('keeps the project fields disabled until PROJECT.md has been read, so nothing typed is lost to it', () => {
    renderTabs({
      view: ApplicationRoute.ProjectPublications,
      activeTab: EntityViewTab.Properties,
      project: projectStaging({ isLoaded: false }),
    });

    expect(screen.getByText('fields-disabled')).toBeTruthy();
  });

  test('forwards edits to the project staging', async () => {
    const user = userEvent.setup();
    const staging = projectStaging();
    renderTabs({ view: ApplicationRoute.ProjectPublications, activeTab: EntityViewTab.Properties, project: staging });

    await user.click(screen.getByRole('button', { name: 'change-description' }));
    await user.click(screen.getByRole('button', { name: 'add-files' }));

    expect(staging.onChangeDescription).toHaveBeenCalledWith('changed');
    expect(staging.onAddFiles).toHaveBeenCalledWith([]);
  });
});

describe('ComplexResourceTabsContent :: Permissions', () => {
  test.each([ApplicationRoute.SkillPublications, ApplicationRoute.ProjectPublications] as const)(
    'renders the permissions tab for %s',
    (view) => {
      renderTabs({ view, activeTab: EntityViewTab.Permissions });

      expect(screen.getByRole('region', { name: 'permissions' })).toBeTruthy();
    },
  );
});
