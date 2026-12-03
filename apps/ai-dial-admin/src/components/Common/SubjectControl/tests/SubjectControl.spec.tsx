import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import SubjectControl from '@/src/components/Common/SubjectControl/SubjectControl';
import { STANDARD_CONTROL_WIDTH } from '@/src/constants/main-layout';
import { SubjectControlI18nKey } from '@/src/constants/i18n';
import { appContextMock } from '@/test-mocks/app-context';
import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';
import { SubjectDraft } from '@/src/components/Common/SubjectControl/models';
import { SubjectRuleFunction } from '@/src/models/dial/subject';

const EVERYONE: SubjectDraft = { mode: SubjectMode.Everyone, tags: [] };
const SPECIFIED: SubjectDraft = { mode: SubjectMode.Specified, tags: [] };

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

    expect(screen.getByRole('radio', { name: SubjectControlI18nKey.Everyone })).toBeChecked();
    expect(screen.queryByRole('textbox', { name: SubjectControlI18nKey.ClaimValues })).toBeNull();
  });

  test('reports a switch to specified users', async () => {
    const user = userEvent.setup();
    const { onChange } = renderControl(EVERYONE);

    await user.click(screen.getByRole('radio', { name: SubjectControlI18nKey.Specified }));

    expect(onChange).toHaveBeenCalledWith({ ...EVERYONE, mode: SubjectMode.Specified });
  });

  test('adds comma-separated emails as distinct trimmed tags and clears the input', async () => {
    const user = userEvent.setup();
    const { onChange } = renderControl(SPECIFIED);

    await user.type(
      screen.getByRole('textbox', { name: SubjectControlI18nKey.ClaimValues }),
      'a@x.com, b@x.com ,a@x.com',
    );
    await user.click(screen.getByRole('button', { name: SubjectControlI18nKey.AddClaim }));

    expect(onChange).toHaveBeenCalledWith({
      mode: SubjectMode.Specified,
      tags: [
        { source: 'email', value: 'a@x.com' },
        { source: 'email', value: 'b@x.com' },
      ],
    });
    expect(screen.getByRole('textbox', { name: SubjectControlI18nKey.ClaimValues })).toHaveValue('');
  });

  test('keeps Add disabled until a value is entered', async () => {
    const user = userEvent.setup();
    renderControl(SPECIFIED);

    expect(screen.getByRole('button', { name: SubjectControlI18nKey.AddClaim })).toBeDisabled();
    await user.type(screen.getByRole('textbox', { name: SubjectControlI18nKey.ClaimValues }), 'a@x.com');
    expect(screen.getByRole('button', { name: SubjectControlI18nKey.AddClaim })).toBeEnabled();
  });

  test('lists added tags and removes the one whose remove button is pressed', async () => {
    const user = userEvent.setup();
    const { onChange } = renderControl({
      mode: SubjectMode.Specified,
      tags: [
        { source: 'email', value: 'a@x.com' },
        { source: 'department', value: 'dev' },
      ],
    });

    expect(screen.getByText(SubjectControlI18nKey.AddedClaims)).toBeTruthy();
    expect(screen.getByText('department = dev')).toBeTruthy();

    await user.click(screen.getAllByRole('button', { name: SubjectControlI18nKey.RemoveClaim })[0]);

    expect(onChange).toHaveBeenCalledWith({
      mode: SubjectMode.Specified,
      tags: [{ source: 'department', value: 'dev' }],
    });
  });

  test('asks for a claim name and shows the tag as name = value for a custom claim', async () => {
    const user = userEvent.setup();
    const { onChange } = renderControl(SPECIFIED);

    await user.click(screen.getByRole('combobox', { name: new RegExp(SubjectControlI18nKey.ClaimType) }));
    await user.click(await screen.findByRole('option', { name: SubjectControlI18nKey.ClaimCustom }));
    await user.type(await screen.findByRole('textbox', { name: SubjectControlI18nKey.ClaimName }), 'department');
    await user.type(screen.getByRole('textbox', { name: SubjectControlI18nKey.ClaimValues }), 'dev');
    await user.click(screen.getByRole('button', { name: SubjectControlI18nKey.AddClaim }));

    expect(onChange).toHaveBeenCalledWith({
      mode: SubjectMode.Specified,
      tags: [{ source: 'department', value: 'dev' }],
    });
  });

  test('shows the required error for an empty specified subject only when validation is requested', () => {
    const { unmount } = render(<SubjectControl subject={SPECIFIED} onChange={vi.fn()} />);
    expect(screen.queryByRole('alert')).toBeNull();
    unmount();

    renderControl(SPECIFIED, { isValidationShown: true });
    expect(screen.getByRole('alert')).toHaveTextContent(SubjectControlI18nKey.Required);
  });

  test('shows stored rules read-only with a notice when the console cannot express them', () => {
    renderControl({
      mode: SubjectMode.Foreign,
      tags: [],
      rules: [{ source: 'iss', function: SubjectRuleFunction.CONTAIN, targets: ['corp'] }],
    });

    expect(screen.getByText(SubjectControlI18nKey.Foreign)).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  test('offers no remove button to a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderControl({ mode: SubjectMode.Specified, tags: [{ source: 'email', value: 'a@x.com' }] });

    expect(screen.queryByRole('button', { name: SubjectControlI18nKey.RemoveClaim })).toBeNull();
  });
});

describe('SubjectControl — Nobody choice', () => {
  const NOBODY: SubjectDraft = { mode: SubjectMode.Nobody, tags: [] };

  const renderNobodyControl = (subject: SubjectDraft) => {
    const onChange = vi.fn();
    render(<SubjectControl subject={subject} isNobodyShown onChange={onChange} />);
    return { onChange };
  };

  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('offers no Nobody radio unless asked to', () => {
    renderControl(EVERYONE);

    expect(screen.queryByRole('radio', { name: SubjectControlI18nKey.Nobody })).toBeNull();
  });

  test('offers Nobody first and selects it for a nobody subject', () => {
    renderNobodyControl(NOBODY);

    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(3);
    expect(radios[0]).toBe(screen.getByRole('radio', { name: SubjectControlI18nKey.Nobody }));
    expect(screen.getByRole('radio', { name: SubjectControlI18nKey.Nobody })).toBeChecked();
    expect(screen.getByRole('radio', { name: SubjectControlI18nKey.Everyone })).not.toBeChecked();
  });

  test('reports a switch to Nobody', async () => {
    const user = userEvent.setup();
    const { onChange } = renderNobodyControl(EVERYONE);

    await user.click(screen.getByRole('radio', { name: SubjectControlI18nKey.Nobody }));

    expect(onChange).toHaveBeenCalledWith({ ...EVERYONE, mode: SubjectMode.Nobody });
  });

  test('disables the Nobody radio for a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderNobodyControl(NOBODY);

    expect(screen.getByRole('radio', { name: SubjectControlI18nKey.Nobody })).toBeDisabled();
  });
});

describe('SubjectControl — width', () => {
  const getInputGroup = () => screen.getByRole('textbox', { name: SubjectControlI18nKey.ClaimValues }).closest('.pl-6');

  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('limits the claim inputs to the standard control width by default', () => {
    render(<SubjectControl subject={SPECIFIED} onChange={vi.fn()} />);

    const classes = getInputGroup()?.classList;
    STANDARD_CONTROL_WIDTH.split(' ').forEach((name) => expect(classes?.contains(name)).toBe(true));
  });

  test('lets the claim inputs fill the row when full width is asked for', () => {
    render(<SubjectControl subject={SPECIFIED} isFullWidth onChange={vi.fn()} />);

    const classes = getInputGroup()?.classList;
    expect(classes?.contains('flex-1')).toBe(true);
    STANDARD_CONTROL_WIDTH.split(' ').forEach((name) => expect(classes?.contains(name)).toBe(false));
  });
});
