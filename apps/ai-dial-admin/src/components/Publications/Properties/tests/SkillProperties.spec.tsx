import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { SkillStaging } from '@/src/components/Assets/Artifacts/Skills/Explorer/use-skill-staging';
import { SkillPublication } from '@/src/models/dial/publications';
import SkillProperties from '../SkillProperties';

vi.mock('@/src/context/assets/SkillFolderContext', () => ({
  useSkillFolder: vi.fn(),
  SkillFolderProvider: ({ children }: any) => <div>{children}</div>,
}));

vi.mock('../BaseProperties', () => ({
  default: ({ publication, onChange }: any) => (
    <div role="region" aria-label="base-properties">
      <span>{publication.requestName}</span>
      <button onClick={() => onChange({ ...publication, requestName: 'renamed' })}>rename</button>
    </div>
  ),
}));

vi.mock('@/src/components/Assets/Artifacts/Skills/Explorer/SkillExplorer', () => ({
  default: ({ skillPath, isReadOnly, staging }: any) => (
    <div role="region" aria-label="skill-explorer">
      <span>{skillPath}</span>
      <span>{isReadOnly ? 'read-only' : 'editable'}</span>
      <span>{staging.id}</span>
    </div>
  ),
}));

const buildPublication = (hasSkill = true): SkillPublication =>
  ({
    path: 'publications/test',
    requestName: 'test-request',
    folderId: 'folder1',
    skillResources: hasSkill
      ? [
          {
            sourceUrl: 'skills/src/my-skill',
            targetUrl: 'skills/public/my-skill',
            reviewUrl: 'skills/review/my-skill',
            skillResource: { name: 'my-skill', path: 'review/my-skill', folderId: 'review/', files: [] },
          },
        ]
      : [],
  }) as unknown as SkillPublication;

const STAGING = { id: 'staging-1' } as unknown as SkillStaging;

describe('SkillProperties', () => {
  test('renders the publication fields above the skill explorer, for the review copy of the skill', () => {
    render(<SkillProperties publication={buildPublication()} staging={STAGING} />);

    expect(screen.getByRole('region', { name: 'base-properties' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'base-properties' }).closest('.detail-body')).toContainElement(
      screen.getByRole('region', { name: 'skill-explorer' }),
    );
    expect(screen.getByText('review/my-skill')).toBeInTheDocument();
    expect(screen.getByText('editable')).toBeInTheDocument();
  });

  test('hands the staging to the explorer', () => {
    render(<SkillProperties publication={buildPublication()} staging={STAGING} />);

    expect(screen.getByText('staging-1')).toBeInTheDocument();
  });

  test('makes the explorer read-only when disabled', () => {
    render(<SkillProperties publication={buildPublication()} staging={STAGING} disabled />);

    expect(screen.getByText('read-only')).toBeInTheDocument();
  });

  test('forwards a change of the publication fields', async () => {
    const onChange = vi.fn();
    render(<SkillProperties publication={buildPublication()} staging={STAGING} onChange={onChange} />);

    await userEvent.setup().click(screen.getByRole('button', { name: 'rename' }));

    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ requestName: 'renamed' }));
  });

  test('renders no explorer when the publication has no skill resource', () => {
    render(<SkillProperties publication={buildPublication(false)} staging={STAGING} />);

    expect(screen.getByRole('region', { name: 'base-properties' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'skill-explorer' })).not.toBeInTheDocument();
  });
});
