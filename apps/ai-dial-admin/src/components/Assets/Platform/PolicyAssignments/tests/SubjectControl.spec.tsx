import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { SubjectKind } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { SubjectDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import SubjectControl from '@/src/components/Assets/Platform/PolicyAssignments/SubjectControl';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { PolicySubjectFunction } from '@/src/models/dial/policy';
import { appContextMock } from '@/test-mocks/app-context';

const EVERYONE: SubjectDraft = { kind: SubjectKind.Everyone, tags: [] };
const SPECIFIED: SubjectDraft = { kind: SubjectKind.Specified, tags: [] };

const renderControl = (subject: SubjectDraft, props?: { isValidationShown?: boolean }) => {
  const onChange = vi.fn();
  render(<SubjectControl subject={subject} onChange={onChange} {...props} />);
  return { onChange };
};

describe('SubjectControl', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('selects everyone signed in and shows no claim inputs by default', () => {
    renderControl(EVERYONE);

    expect(screen.getByRole('radio', { name: PolicyAssignmentsI18nKey.SubjectEveryone })).toBeChecked();
    expect(screen.queryByRole('textbox', { name: PolicyAssignmentsI18nKey.ClaimValues })).toBeNull();
  });

  test('reports a switch to specified users', async () => {
    const user = userEvent.setup();
    const { onChange } = renderControl(EVERYONE);

    await user.click(screen.getByRole('radio', { name: PolicyAssignmentsI18nKey.SubjectSpecified }));

    expect(onChange).toHaveBeenCalledWith({ ...EVERYONE, kind: SubjectKind.Specified });
  });

  test('adds comma-separated emails as distinct trimmed tags and clears the input', async () => {
    const user = userEvent.setup();
    const { onChange } = renderControl(SPECIFIED);

    await user.type(
      screen.getByRole('textbox', { name: PolicyAssignmentsI18nKey.ClaimValues }),
      'a@x.com, b@x.com ,a@x.com',
    );
    await user.click(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddClaim }));

    expect(onChange).toHaveBeenCalledWith({
      kind: SubjectKind.Specified,
      tags: [
        { source: 'email', value: 'a@x.com' },
        { source: 'email', value: 'b@x.com' },
      ],
    });
    expect(screen.getByRole('textbox', { name: PolicyAssignmentsI18nKey.ClaimValues })).toHaveValue('');
  });

  test('keeps Add disabled until a value is entered', async () => {
    const user = userEvent.setup();
    renderControl(SPECIFIED);

    expect(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddClaim })).toBeDisabled();
    await user.type(screen.getByRole('textbox', { name: PolicyAssignmentsI18nKey.ClaimValues }), 'a@x.com');
    expect(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddClaim })).toBeEnabled();
  });

  test('lists added tags and removes the one whose remove button is pressed', async () => {
    const user = userEvent.setup();
    const { onChange } = renderControl({
      kind: SubjectKind.Specified,
      tags: [
        { source: 'email', value: 'a@x.com' },
        { source: 'department', value: 'dev' },
      ],
    });

    expect(screen.getByText(PolicyAssignmentsI18nKey.AddedClaims)).toBeTruthy();
    expect(screen.getByText('department = dev')).toBeTruthy();

    await user.click(screen.getAllByRole('button', { name: PolicyAssignmentsI18nKey.RemoveClaim })[0]);

    expect(onChange).toHaveBeenCalledWith({
      kind: SubjectKind.Specified,
      tags: [{ source: 'department', value: 'dev' }],
    });
  });

  test('asks for a claim name and shows the tag as name = value for a custom claim', async () => {
    const user = userEvent.setup();
    const { onChange } = renderControl(SPECIFIED);

    await user.click(screen.getByRole('combobox', { name: new RegExp(PolicyAssignmentsI18nKey.ClaimType) }));
    await user.click(await screen.findByRole('option', { name: PolicyAssignmentsI18nKey.ClaimCustom }));
    await user.type(await screen.findByRole('textbox', { name: PolicyAssignmentsI18nKey.ClaimName }), 'department');
    await user.type(screen.getByRole('textbox', { name: PolicyAssignmentsI18nKey.ClaimValues }), 'dev');
    await user.click(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddClaim }));

    expect(onChange).toHaveBeenCalledWith({
      kind: SubjectKind.Specified,
      tags: [{ source: 'department', value: 'dev' }],
    });
  });

  test('shows the required error for an empty specified subject only when validation is requested', () => {
    const { unmount } = render(<SubjectControl subject={SPECIFIED} onChange={vi.fn()} />);
    expect(screen.queryByRole('alert')).toBeNull();
    unmount();

    renderControl(SPECIFIED, { isValidationShown: true });
    expect(screen.getByRole('alert')).toHaveTextContent(PolicyAssignmentsI18nKey.SubjectRequired);
  });

  test('shows stored rules read-only with a notice when the console cannot express them', () => {
    renderControl({
      kind: SubjectKind.Foreign,
      tags: [],
      rules: [{ source: 'iss', function: PolicySubjectFunction.CONTAIN, targets: ['corp'] }],
    });

    expect(screen.getByText(PolicyAssignmentsI18nKey.SubjectForeign)).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  test('offers no remove button to a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderControl({ kind: SubjectKind.Specified, tags: [{ source: 'email', value: 'a@x.com' }] });

    expect(screen.queryByRole('button', { name: PolicyAssignmentsI18nKey.RemoveClaim })).toBeNull();
  });
});
