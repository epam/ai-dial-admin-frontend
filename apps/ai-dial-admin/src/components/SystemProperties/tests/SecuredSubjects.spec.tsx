import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { SubjectControlI18nKey, SystemPropertiesI18nKey } from '@/src/constants/i18n';
import SecuredSubjects from '@/src/components/SystemProperties/SecuredSubjects';
import { appContextMock } from '@/test-mocks/app-context';
import { SubjectRule, SubjectRuleFunction } from '@/src/models/dial/subject';

const EVERYONE_RULE: SubjectRule = { source: 'sub', function: SubjectRuleFunction.TRUE };
const EMAIL_RULE: SubjectRule = {
  source: 'email',
  function: SubjectRuleFunction.EQUAL,
  targets: ['a@x.com'],
};
const REGEX_RULE: SubjectRule = {
  source: 'user_name',
  function: SubjectRuleFunction.REGEX,
  targets: ['test-.*'],
};

const getRadio = (key: SubjectControlI18nKey) => screen.getByRole('radio', { name: key });

describe('SecuredSubjects', () => {
  const renderSecuredSubjects = (rules?: SubjectRule[]) => {
    const onChangeSecuredSubject = vi.fn();
    const view = render(<SecuredSubjects rules={rules} onChangeSecuredSubject={onChangeSecuredSubject} />);
    return {
      onChangeSecuredSubject,
      rerender: (next?: SubjectRule[]) =>
        view.rerender(<SecuredSubjects rules={next} onChangeSecuredSubject={onChangeSecuredSubject} />),
    };
  };

  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('renders the title and the description of what a secured caller leaves out', () => {
    renderSecuredSubjects();

    expect(screen.getByRole('heading', { name: SystemPropertiesI18nKey.SecuredSubjectTitle })).toBeTruthy();
    expect(screen.getByText(SystemPropertiesI18nKey.SecuredSubjectDescription)).toBeTruthy();
  });

  test('shows Nobody for an absent or empty setting without reporting an edit', () => {
    const { onChangeSecuredSubject, rerender } = renderSecuredSubjects();
    expect(getRadio(SubjectControlI18nKey.Nobody)).toBeChecked();

    rerender([]);

    expect(getRadio(SubjectControlI18nKey.Nobody)).toBeChecked();
    expect(onChangeSecuredSubject).not.toHaveBeenCalled();
  });

  test('stores Everyone as one TRUE rule on sub', async () => {
    const user = userEvent.setup();
    const { onChangeSecuredSubject } = renderSecuredSubjects();

    await user.click(getRadio(SubjectControlI18nKey.Everyone));

    expect(onChangeSecuredSubject).toHaveBeenCalledWith([EVERYONE_RULE]);
  });

  test('selecting Specified with no tag shows the claim inputs and is not an edit', async () => {
    const user = userEvent.setup();
    const { onChangeSecuredSubject } = renderSecuredSubjects();

    await user.click(getRadio(SubjectControlI18nKey.Specified));

    expect(getRadio(SubjectControlI18nKey.Specified)).toBeChecked();
    expect(screen.getByRole('textbox', { name: SubjectControlI18nKey.ClaimValues })).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(onChangeSecuredSubject).not.toHaveBeenCalled();
  });

  test('stores added emails as one EQUAL rule', async () => {
    const user = userEvent.setup();
    const { onChangeSecuredSubject } = renderSecuredSubjects();

    await user.click(getRadio(SubjectControlI18nKey.Specified));
    await user.type(screen.getByRole('textbox', { name: SubjectControlI18nKey.ClaimValues }), 'a@x.com');
    await user.click(screen.getByRole('button', { name: SubjectControlI18nKey.AddClaim }));

    expect(onChangeSecuredSubject).toHaveBeenCalledWith([EMAIL_RULE]);
  });

  test('stores an empty list, not null, when returning to Nobody', async () => {
    const user = userEvent.setup();
    const { onChangeSecuredSubject } = renderSecuredSubjects([EMAIL_RULE]);

    await user.click(getRadio(SubjectControlI18nKey.Nobody));

    expect(onChangeSecuredSubject).toHaveBeenCalledWith([]);
  });

  test('follows the stored rules when they change from outside, as Discard does', () => {
    const { rerender } = renderSecuredSubjects([EVERYONE_RULE]);
    expect(getRadio(SubjectControlI18nKey.Everyone)).toBeChecked();

    rerender(undefined);

    expect(getRadio(SubjectControlI18nKey.Nobody)).toBeChecked();
  });

  test('lists rules it cannot express read-only without edit controls', () => {
    const { onChangeSecuredSubject } = renderSecuredSubjects([REGEX_RULE]);

    expect(screen.getByText(SubjectControlI18nKey.Foreign)).toBeTruthy();
    expect(screen.getByText('user_name REGEX test-.*')).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
    expect(onChangeSecuredSubject).not.toHaveBeenCalled();
  });

  test('disables every control for a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderSecuredSubjects([EMAIL_RULE]);

    screen.getAllByRole('radio').forEach((radio) => expect(radio).toBeDisabled());
    expect(screen.getByRole('textbox', { name: SubjectControlI18nKey.ClaimValues })).toBeDisabled();
    expect(screen.getByRole('button', { name: SubjectControlI18nKey.AddClaim })).toBeDisabled();
    expect(screen.queryByRole('button', { name: SubjectControlI18nKey.RemoveClaim })).toBeNull();
  });
});
