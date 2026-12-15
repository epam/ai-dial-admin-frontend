import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';
import { SubjectDraft } from '@/src/components/Common/SubjectControl/models';
import { RoleSubjects } from '@/src/components/FoldersStorage/models';
import { FoldersI18nKey, SubjectControlI18nKey } from '@/src/constants/i18n';
import UnitRolesCard from '@/src/components/FoldersStorage/UnitRolesCard';

const ROLES = [{ name: 'editor', description: 'Edits content' }, { name: 'viewer' }];

const specified = (...tags: [string, string][]): SubjectDraft => ({
  mode: SubjectMode.Specified,
  tags: tags.map(([source, value]) => ({ source, value })),
});

describe('UnitRolesCard', () => {
  const renderCard = (props: Partial<React.ComponentProps<typeof UnitRolesCard>> = {}) => {
    const onChange = vi.fn();
    render(<UnitRolesCard roles={ROLES} subjects={{}} onChange={onChange} {...props} />);
    return { onChange };
  };

  const section = (name: string) => within(screen.getByRole('group', { name }));

  test('renders one labelled group per role in core order, including configured ones', () => {
    renderCard({ roles: [...ROLES, { name: 'files-reader' }] });

    const groups = screen
      .getAllByRole('group')
      .filter((el) => el.tagName === 'SECTION' && !el.closest('section section'));
    expect(groups.map((el) => el.getAttribute('aria-label'))).toEqual(['editor', 'viewer', 'files-reader']);
    expect(screen.getByText('Edits content')).toBeTruthy();
  });

  test('offers everyone and specified users, with specified selected for a new role', () => {
    renderCard();
    const editor = section('editor');
    const radios = editor.getAllByRole('radio');

    expect(radios).toHaveLength(2);
    expect(radios[0]).toHaveAccessibleName(FoldersI18nKey.GrantEveryone);
    expect(radios[1]).toHaveAccessibleName(FoldersI18nKey.GrantSpecified);
    expect(radios[1]).toBeChecked();
    expect(editor.getByText(FoldersI18nKey.RoleNoOne)).toBeInTheDocument();
  });

  test('shows badges for everyone and assigned claims without boxing role sections', () => {
    renderCard({
      subjects: {
        editor: { mode: SubjectMode.Everyone, tags: [] },
        viewer: specified(['email', 'carol@acme.com'], ['roles', 'admin'], ['department', 'risk']),
      },
    });

    expect(section('editor').getByText(FoldersI18nKey.RoleEveryone)).toBeInTheDocument();
    expect(section('viewer').getByText(FoldersI18nKey.RoleAssigned)).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'editor' })).not.toHaveClass('bg-layer-raised', 'rounded-lg');
  });

  test('uses a red badge for no one instead of the assigned badge color', () => {
    renderCard({ subjects: { editor: specified(['email', 'carol@acme.com']) } });

    const noOne = section('viewer').getByText(FoldersI18nKey.RoleNoOne).closest('.dial-kit-badge');
    const assigned = section('editor').getByText(FoldersI18nKey.RoleAssigned).closest('.dial-kit-badge');
    expect(noOne).toHaveClass('bg-red', 'text-red');
    expect(assigned).toHaveClass('bg-blue', 'text-blue');
  });

  test("groups a role's values by type in its Assigned to block", () => {
    renderCard({
      subjects: {
        editor: specified(['email', 'carol@acme.com'], ['roles', 'admin'], ['department', 'risk']),
      },
    });
    const block = section('editor').getByRole('group', { name: SubjectControlI18nKey.AssignedTo });

    expect(within(block).getByRole('group', { name: SubjectControlI18nKey.GroupEmails })).toHaveTextContent(
      'carol@acme.com',
    );
    expect(within(block).getByRole('group', { name: SubjectControlI18nKey.GroupRoles })).toHaveTextContent('admin');
    expect(within(block).getByRole('group', { name: SubjectControlI18nKey.GroupClaims })).toHaveTextContent(
      'department = risk',
    );
  });

  test('shows a section for a role core no longer lists but that still has a subject', () => {
    renderCard({ subjects: { legacy: specified(['email', 'x@y.z']) } });

    expect(screen.getByRole('group', { name: 'legacy' })).toBeTruthy();
  });

  test('reports the role name with the changed subject', async () => {
    const user = userEvent.setup();
    const { onChange } = renderCard();

    await user.click(section('viewer').getByRole('radio', { name: FoldersI18nKey.GrantEveryone }));

    expect(onChange).toHaveBeenCalledWith('viewer', { mode: SubjectMode.Everyone, tags: [] });
  });

  test('keeps the roles independent: a change in one section is reported for that role only', async () => {
    const user = userEvent.setup();
    const subjects: RoleSubjects = { editor: specified(['email', 'carol@acme.com']) };
    const { onChange } = renderCard({ subjects });

    await user.click(section('editor').getByRole('button', { name: SubjectControlI18nKey.ClearAll }));

    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith('editor', { mode: SubjectMode.Specified, tags: [] });
  });

  test('refuses a reserved claim name in a role section', async () => {
    const user = userEvent.setup();
    renderCard({ subjects: { editor: specified() } });
    const editor = section('editor');

    await user.click(editor.getByRole('combobox', { name: new RegExp(SubjectControlI18nKey.ClaimType) }));
    await user.click(await screen.findByRole('option', { name: SubjectControlI18nKey.ClaimCustom }));
    await user.type(await editor.findByRole('textbox', { name: SubjectControlI18nKey.ClaimName }), 'sub');
    await user.type(editor.getByRole('textbox', { name: SubjectControlI18nKey.ClaimValues }), 'x');

    expect(editor.getByText(SubjectControlI18nKey.ReservedName)).toBeTruthy();
    expect(editor.getByRole('button', { name: SubjectControlI18nKey.AddClaim })).toBeDisabled();
  });

  test('is read-only: every control is disabled and nothing can be removed', () => {
    renderCard({ isReadonly: true, subjects: { editor: specified(['email', 'carol@acme.com']) } });
    const editor = section('editor');

    editor.getAllByRole('radio').forEach((radio) => expect(radio).toBeDisabled());
    expect(editor.getByRole('textbox', { name: SubjectControlI18nKey.ClaimValues })).toBeDisabled();
    expect(editor.getByText('carol@acme.com')).toBeTruthy();
    expect(editor.queryByRole('button', { name: SubjectControlI18nKey.ClearAll })).toBeNull();
    expect(editor.queryByRole('button', { name: SubjectControlI18nKey.RemoveClaim })).toBeNull();
  });
});
