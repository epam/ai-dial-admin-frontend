import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { DEFAULT_SHARING } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { SharingDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import Sharing from '@/src/components/Assets/Platform/PolicyAssignments/Sharing';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { appContextMock } from '@/test-mocks/app-context';

interface RenderProps {
  sharing?: SharingDraft;
  isAllModels?: boolean;
  loaded?: SharingDraft;
  isDisabled?: boolean;
}

const renderSharing = ({ sharing = DEFAULT_SHARING, isAllModels = false, loaded, isDisabled }: RenderProps = {}) => {
  const onChange = vi.fn();
  render(
    <Sharing sharing={sharing} isAllModels={isAllModels} loaded={loaded} isDisabled={isDisabled} onChange={onChange} />,
  );
  return onChange;
};

const getPerSubject = () => screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerSubject });
const getPerObject = () => screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerObject });

describe('Sharing', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('shows the person checkbox checked and the deployment checkbox unchecked by default', () => {
    renderSharing();

    expect(getPerSubject()).toBeChecked();
    expect(getPerObject()).not.toBeChecked();
    expect(screen.getByText(PolicyAssignmentsI18nKey.SharingSummarySubject)).toBeTruthy();
  });

  test('groups the two checkboxes under the section name', () => {
    renderSharing();

    expect(screen.getByRole('group', { name: PolicyAssignmentsI18nKey.Sharing })).toBeTruthy();
  });

  test('reports a flipped person checkbox with the deployment state kept', async () => {
    const user = userEvent.setup();
    const onChange = renderSharing();

    await user.click(getPerSubject());

    expect(onChange).toHaveBeenCalledWith({ isPerSubject: false, isPerObject: false });
  });

  test('reports a flipped deployment checkbox with the person state kept', async () => {
    const user = userEvent.setup();
    const onChange = renderSharing();

    await user.click(getPerObject());

    expect(onChange).toHaveBeenCalledWith({ isPerSubject: true, isPerObject: true });
  });

  test.each([
    [{ isPerSubject: false, isPerObject: false }, false, PolicyAssignmentsI18nKey.SharingSummaryPool],
    [{ isPerSubject: false, isPerObject: true }, false, PolicyAssignmentsI18nKey.SharingSummaryObject],
    [{ isPerSubject: true, isPerObject: true }, false, PolicyAssignmentsI18nKey.SharingSummarySubjectObject],
    [{ isPerSubject: false, isPerObject: true }, true, PolicyAssignmentsI18nKey.SharingSummaryModel],
    [{ isPerSubject: true, isPerObject: true }, true, PolicyAssignmentsI18nKey.SharingSummarySubjectModel],
  ])('describes %j with all models %s', (sharing, isAllModels, key) => {
    renderSharing({ sharing, isAllModels });

    expect(screen.getByText(key)).toBeTruthy();
  });

  test('keeps the deployment checkbox available for all models', () => {
    renderSharing({ isAllModels: true });

    expect(getPerObject()).toBeEnabled();
  });

  test('describes the group by the summary', () => {
    renderSharing();

    const summary = screen.getByText(PolicyAssignmentsI18nKey.SharingSummarySubject);
    const group = screen.getByRole('group', { name: PolicyAssignmentsI18nKey.Sharing });
    expect(group.getAttribute('aria-describedby')).toBe(summary.id);
  });

  test('disables both checkboxes for a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderSharing();

    expect(getPerSubject()).toBeDisabled();
    expect(getPerObject()).toBeDisabled();
  });

  test('disables both checkboxes, keeping the stored values, when the policy is shared', () => {
    renderSharing({ sharing: { isPerSubject: false, isPerObject: true }, isDisabled: true });

    expect(getPerSubject()).toBeDisabled();
    expect(getPerObject()).toBeDisabled();
    expect(getPerObject()).toBeChecked();
  });
});

describe('Sharing — restart notice', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('is hidden without a loaded value, as on create', () => {
    renderSharing({ sharing: { isPerSubject: false, isPerObject: false } });

    expect(screen.queryByText(PolicyAssignmentsI18nKey.SharingRestart)).toBeNull();
  });

  test('is hidden while the sharing equals the loaded one', () => {
    renderSharing({ loaded: DEFAULT_SHARING });

    expect(screen.queryByText(PolicyAssignmentsI18nKey.SharingRestart)).toBeNull();
  });

  test('appears once the sharing differs from the loaded one', () => {
    renderSharing({ sharing: { isPerSubject: false, isPerObject: false }, loaded: DEFAULT_SHARING });

    expect(screen.getByText(PolicyAssignmentsI18nKey.SharingRestart)).toBeTruthy();
  });

  test('clears again when the sharing returns to the loaded one', () => {
    const { rerender } = render(
      <Sharing
        sharing={{ isPerSubject: false, isPerObject: false }}
        isAllModels={false}
        loaded={DEFAULT_SHARING}
        onChange={vi.fn()}
      />,
    );
    expect(screen.getByText(PolicyAssignmentsI18nKey.SharingRestart)).toBeTruthy();

    rerender(<Sharing sharing={DEFAULT_SHARING} isAllModels={false} loaded={DEFAULT_SHARING} onChange={vi.fn()} />);

    expect(screen.queryByText(PolicyAssignmentsI18nKey.SharingRestart)).toBeNull();
  });
});

describe('Sharing — unsupported stored per', () => {
  const sharing: SharingDraft = { isPerSubject: true, isPerObject: false, rawPer: ['subject', 'key'] };

  test('lists the stored entries read-only with a notice and offers no checkbox', () => {
    renderSharing({ sharing });

    expect(screen.getByRole('list', { name: PolicyAssignmentsI18nKey.Sharing })).toBeTruthy();
    expect(screen.getByText('subject')).toBeTruthy();
    expect(screen.getByText('key')).toBeTruthy();
    expect(screen.getByText(PolicyAssignmentsI18nKey.SharingUnsupported)).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  test('shows no restart notice, since nothing can be changed', () => {
    renderSharing({ sharing, loaded: sharing });

    expect(screen.queryByText(PolicyAssignmentsI18nKey.SharingRestart)).toBeNull();
  });
});
