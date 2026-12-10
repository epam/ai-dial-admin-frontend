import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { SkillExplorerI18nKey } from '@/src/constants/i18n';
import SkillDetailPane from '../SkillDetailPane';
import { SkillStaging } from '../use-skill-staging';

vi.mock('@/src/components/Assets/Artifacts/Skills/View/SkillManifestTab', () => ({
  default: ({ name, disabled }: { name: string; disabled?: boolean }) => (
    <div>
      manifest:{name}:{String(disabled)}
    </div>
  ),
}));
vi.mock('../SkillFilePreview', () => ({
  default: ({ path, stagedFile }: { path: string; stagedFile?: File }) => (
    <div>
      preview:{path}:{stagedFile?.name ?? 'saved'}
    </div>
  ),
}));
vi.mock('../SkillFolderListing', () => ({
  default: ({ folderPath, entries }: { folderPath: string; entries: { path: string; childCount?: number }[] }) => (
    <div>
      listing:{folderPath}:{entries.map((e) => `${e.path}#${e.childCount ?? ''}`).join(',')}
    </div>
  ),
}));

const makeStaging = (overrides: { addedFiles?: { path: string; file: File }[]; hasManifest?: boolean } = {}) =>
  ({
    files: {
      filePaths: ['SKILL.md', 'notes.txt', 'scripts/build.py', 'scripts/lib/util.py', 'scripts/lib/more.py'],
      draftFolders: ['docs'],
      addedFiles: overrides.addedFiles ?? [],
    },
    manifest: {
      stagedManifest: overrides.hasManifest === false ? undefined : { name: 'my-skill', description: 'd', body: 'b' },
      onChangeDescription: vi.fn(),
      onChangeBody: vi.fn(),
    },
  }) as unknown as SkillStaging;

const renderPane = (selectedPath: string, staging = makeStaging(), isReadOnly = false) =>
  render(
    <SkillDetailPane
      selectedPath={selectedPath}
      skillPath="public/skills/my-skill"
      staging={staging}
      isReadOnly={isReadOnly}
      onSelect={vi.fn()}
    />,
  );

describe('SkillDetailPane', () => {
  test('shows the manifest form when SKILL.md is selected', () => {
    renderPane('SKILL.md');

    expect(screen.getByText('manifest:my-skill:false')).toBeTruthy();
    expect(screen.getByRole('region', { name: SkillExplorerI18nKey.DetailPaneAriaLabel })).toBeTruthy();
  });

  test('disables the manifest form for a read-only admin', () => {
    renderPane('SKILL.md', makeStaging(), true);

    expect(screen.getByText('manifest:my-skill:true')).toBeTruthy();
  });

  test('waits for the manifest to load before showing its form', () => {
    renderPane('SKILL.md', makeStaging({ hasManifest: false }));

    expect(screen.queryByText(/^manifest:/)).toBeNull();
  });

  test('shows a preview of a saved file', () => {
    renderPane('scripts/build.py');

    expect(screen.getByText('preview:scripts/build.py:saved')).toBeTruthy();
  });

  test('previews a staged file from its File', () => {
    renderPane('docs/a.md', makeStaging({ addedFiles: [{ path: 'docs/a.md', file: new File(['x'], 'a.md') }] }));

    expect(screen.getByText('preview:docs/a.md:a.md')).toBeTruthy();
  });

  test('shows the entries of a selected folder', () => {
    renderPane('scripts');

    expect(screen.getByText('listing:scripts:scripts/lib#2,scripts/build.py#')).toBeTruthy();
  });

  test('shows a temporary folder as an empty folder listing', () => {
    renderPane('docs');

    expect(screen.getByText('listing:docs:')).toBeTruthy();
  });
});
