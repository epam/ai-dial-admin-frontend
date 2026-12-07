import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { DeploymentsMode, LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { PolicyDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import PolicyFields from '@/src/components/Assets/Platform/PolicyAssignments/PolicyFields';
import { EntityFieldsI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { appContextMock } from '@/test-mocks/app-context';

vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-model-names', () => ({
  useModelNames: () => ({ names: ['m1', 'm2'], isLoading: false }),
}));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-package-options', () => ({
  usePackageOptions: () => ({ packages: [], isLoading: false }),
}));

const DRAFT: PolicyDraft = {
  costObject: 'IMF',
  limits: [{ window: LimitWindow.Month, amount: 100 }],
  deployments: { mode: DeploymentsMode.All, names: [] },
  sharing: { isPerSubject: true, isPerObject: false },
};

const renderFields = (props: Partial<Parameters<typeof PolicyFields>[0]> = {}) => {
  const onChange = vi.fn();
  render(<PolicyFields draft={DRAFT} onChange={onChange} {...props} />);
  return onChange;
};

const costObject = () => screen.getByRole('textbox', { name: new RegExp(PolicyAssignmentsI18nKey.CostObject) });

describe('PolicyFields', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('shows the cost object, limits and deployments of the draft', () => {
    renderFields();

    expect(costObject()).toHaveValue('IMF');
    expect(screen.getByText(PolicyAssignmentsI18nKey.Limit)).toBeTruthy();
    expect(screen.getByText(PolicyAssignmentsI18nKey.Deployments)).toBeTruthy();
  });

  test('offers nothing an assignment alone owns', () => {
    renderFields();

    [
      PolicyAssignmentsI18nKey.Subject,
      PolicyAssignmentsI18nKey.Source,
      PolicyAssignmentsI18nKey.Ticket,
      PolicyAssignmentsI18nKey.ExpiresAt,
      PolicyAssignmentsI18nKey.Kind,
      PolicyAssignmentsI18nKey.Quantity,
      EntityFieldsI18nKey.description,
    ].forEach((key) => expect(screen.queryByText(key)).toBeNull());
  });

  test('writes an edited cost object into the draft', () => {
    const onChange = renderFields();

    fireEvent.change(costObject(), { target: { value: 'EDU' } });

    expect(onChange).toHaveBeenCalledWith({ ...DRAFT, costObject: 'EDU' });
  });

  test('stays quiet about an empty cost object', () => {
    renderFields({ draft: { ...DRAFT, costObject: '' } });

    expect(screen.queryByText(PolicyAssignmentsI18nKey.InvalidPathElement)).toBeNull();
  });

  test('flags a cost object with a character a path element cannot hold', () => {
    renderFields({ draft: { ...DRAFT, costObject: 'a/b' } });

    expect(screen.getByText(PolicyAssignmentsI18nKey.InvalidPathElement)).toBeTruthy();
  });

  test('summarises the models and edits them in a popup by default', () => {
    renderFields();

    expect(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddModels })).toBeTruthy();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  test('picks the models in place when asked to', () => {
    renderFields({ isDeploymentsInline: true });

    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.queryByRole('button', { name: PolicyAssignmentsI18nKey.AddModels })).toBeNull();
  });

  test('locks the cost object when disabled', () => {
    renderFields({ isDisabled: true });

    expect(costObject()).toBeDisabled();
  });
});
