import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { PolicyAssignmentEntity } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import TabsContent from '@/src/components/Assets/Platform/PolicyAssignments/TabsContent';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { appContextMock } from '@/test-mocks/app-context';
import { ENTITY } from './entity';

vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-model-names', () => ({
  useModelNames: () => ({ names: ['m1', 'm2'], isLoading: false }),
}));

const renderContent = (entity: PolicyAssignmentEntity = ENTITY) => {
  const onChange = vi.fn();
  render(<TabsContent entity={entity} onChange={onChange} />);
  return onChange;
};

describe('PolicyAssignments TabsContent', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('shows every part of the assignment as a section on one page', () => {
    renderContent();

    [
      PolicyAssignmentsI18nKey.CostObject,
      PolicyAssignmentsI18nKey.Quantity,
      PolicyAssignmentsI18nKey.Limit,
      PolicyAssignmentsI18nKey.Kind,
      PolicyAssignmentsI18nKey.Subject,
      PolicyAssignmentsI18nKey.Deployments,
    ].forEach((title) => expect(screen.getAllByText(new RegExp(title)).length).toBeGreaterThan(0));
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.queryByRole('heading')).toBeNull();
  });

  test('edits the cost object', () => {
    const onChange = renderContent();

    fireEvent.change(screen.getByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) }), {
      target: { value: 'team-b' },
    });

    expect(onChange).toHaveBeenCalledWith({ ...ENTITY, costObject: 'team-b' });
  });

  test('flags a blank cost object', () => {
    renderContent({ ...ENTITY, costObject: '' });

    expect(screen.getByText(PolicyAssignmentsI18nKey.InvalidPathElement)).toBeTruthy();
  });

  test('keeps quantity and kind read-only', () => {
    renderContent();

    expect(screen.getByRole('combobox', { name: new RegExp(PolicyAssignmentsI18nKey.Quantity) })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: new RegExp(PolicyAssignmentsI18nKey.Kind) })).toBeDisabled();
  });

  test('keeps the limit and deployments editable when the policy is the assignment own', () => {
    renderContent();

    expect(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddLimit })).toBeTruthy();
    expect(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddModels })).toBeTruthy();
    expect(screen.queryByText(PolicyAssignmentsI18nKey.PolicyShared)).toBeNull();
  });

  test('locks the limit and deployments and explains why when the policy is shared', () => {
    renderContent({ ...ENTITY, isPolicyShared: true });

    expect(screen.getByText(PolicyAssignmentsI18nKey.PolicyShared)).toBeTruthy();
    expect(screen.getByRole('spinbutton', { name: PolicyAssignmentsI18nKey.LimitAmount })).toBeDisabled();
    expect(screen.queryByRole('button', { name: PolicyAssignmentsI18nKey.AddLimit })).toBeNull();
    expect(screen.queryByRole('button', { name: PolicyAssignmentsI18nKey.AddModels })).toBeNull();
  });

  test('shows the sharing checkboxes with the stored values', () => {
    renderContent({ ...ENTITY, sharing: { isPerSubject: false, isPerObject: true } });

    expect(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerSubject })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerObject })).toBeChecked();
  });

  test('puts the Sharing section after Deployments', () => {
    renderContent();

    const addModels = screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddModels });
    const sharing = screen.getByRole('group', { name: PolicyAssignmentsI18nKey.Sharing });

    expect(addModels.compareDocumentPosition(sharing) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('reports a changed sharing together with the rest of the entity', async () => {
    const user = userEvent.setup();
    const onChange = renderContent();

    await user.click(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerSubject }));

    expect(onChange).toHaveBeenCalledWith({ ...ENTITY, sharing: { isPerSubject: false, isPerObject: false } });
  });

  test('locks the sharing and explains why when the policy is shared', () => {
    renderContent({ ...ENTITY, isPolicyShared: true });

    expect(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerSubject })).toBeDisabled();
    expect(screen.getByRole('checkbox', { name: PolicyAssignmentsI18nKey.SharingPerObject })).toBeDisabled();
  });

  test('warns that counting restarts once the sharing differs from the loaded one', () => {
    render(
      <TabsContent
        entity={{ ...ENTITY, sharing: { isPerSubject: false, isPerObject: false } }}
        loadedSharing={ENTITY.sharing}
        onChange={vi.fn()}
      />,
    );

    expect(screen.getByText(PolicyAssignmentsI18nKey.SharingRestart)).toBeTruthy();
  });

  test('shows no restart warning while the sharing is as loaded', () => {
    render(<TabsContent entity={ENTITY} loadedSharing={ENTITY.sharing} onChange={vi.fn()} />);

    expect(screen.queryByText(PolicyAssignmentsI18nKey.SharingRestart)).toBeNull();
  });
});
