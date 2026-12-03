import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { DeploymentsMode } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import Deployments from '@/src/components/Assets/Platform/PolicyAssignments/Deployments';
import { DeploymentsDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { ButtonsI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { appContextMock } from '@/test-mocks/app-context';

vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-model-names', () => ({
  useModelNames: () => ({ names: ['m1', 'm2', 'm3'], isLoading: false }),
}));
const packagesState = vi.hoisted(() => ({
  packages: [{ name: 'engineering', description: 'Eng models' }, { name: 'learning' }] as {
    name: string;
    description?: string;
  }[],
  isLoading: false,
}));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/use-package-options', () => ({
  usePackageOptions: () => packagesState,
}));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/PackagePicker', () => ({
  default: ({ selected, onChange }: { selected?: string; onChange: (name: string) => void }) => (
    <div>
      <span>package:{selected ?? 'none'}</span>
      <button type="button" onClick={() => onChange('learning')}>
        pick-learning
      </button>
    </div>
  ),
}));
vi.mock('@/src/components/Assets/Platform/PolicyAssignments/DeploymentsPicker', () => ({
  default: ({ selected, onChange }: { selected: string[]; onChange: (names: string[]) => void }) => (
    <div>
      <span>checked:{selected.join(',')}</span>
      <button type="button" onClick={() => onChange(['m3'])}>
        pick-m3
      </button>
      <button type="button" onClick={() => onChange([])}>
        pick-none
      </button>
    </div>
  ),
}));

const ALL: DeploymentsDraft = { mode: DeploymentsMode.All, names: [] };
const SPECIFIC: DeploymentsDraft = { mode: DeploymentsMode.Specific, names: ['m1', 'm2'] };

const renderSection = (deployments: DeploymentsDraft, props?: { isDisabled?: boolean }) => {
  const onChange = vi.fn();
  render(<Deployments deployments={deployments} onChange={onChange} {...props} />);
  return { onChange };
};

describe('Deployments', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('shows the all-models banner when every model is covered', () => {
    renderSection(ALL);

    expect(screen.getByText(PolicyAssignmentsI18nKey.AllModelsPermitted)).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
  });

  test('lists the chosen models when the budget covers specific ones', () => {
    renderSection(SPECIFIC);

    const items = screen.getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining('m1'),
      expect.stringContaining('m2'),
    ]);
  });

  test('opens the popup with the current models pre-checked', async () => {
    const user = userEvent.setup();
    renderSection(SPECIFIC);

    await user.click(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddModels }));

    expect(await screen.findByText('checked:m1,m2')).toBeTruthy();
  });

  test('keeps the models unchanged when the popup is cancelled', async () => {
    const user = userEvent.setup();
    const { onChange } = renderSection(SPECIFIC);

    await user.click(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddModels }));
    await user.click(await screen.findByRole('button', { name: 'pick-m3' }));
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(onChange).not.toHaveBeenCalled();
  });

  test('applies the picked models when the popup is saved', async () => {
    const user = userEvent.setup();
    const { onChange } = renderSection(SPECIFIC);

    await user.click(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddModels }));
    await user.click(await screen.findByRole('button', { name: 'pick-m3' }));
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));

    expect(onChange).toHaveBeenCalledWith({ mode: DeploymentsMode.Specific, names: ['m3'] });
  });

  test('blocks Save while specific models are chosen but none is checked', async () => {
    const user = userEvent.setup();
    renderSection(SPECIFIC);

    await user.click(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddModels }));
    await user.click(await screen.findByRole('button', { name: 'pick-none' }));

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeDisabled();
  });

  test('can switch back to all models from the popup', async () => {
    const user = userEvent.setup();
    const { onChange } = renderSection(SPECIFIC);

    await user.click(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddModels }));
    await user.click(await screen.findByRole('radio', { name: PolicyAssignmentsI18nKey.DeploymentsAll }));
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));

    expect(onChange).toHaveBeenCalledWith({ mode: DeploymentsMode.All, names: [] });
  });

  test('offers no add button when the section is locked', () => {
    renderSection(SPECIFIC, { isDisabled: true });

    expect(screen.queryByRole('button', { name: PolicyAssignmentsI18nKey.AddModels })).toBeNull();
  });

  test('offers no add button to a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderSection(ALL);

    expect(screen.queryByRole('button', { name: PolicyAssignmentsI18nKey.AddModels })).toBeNull();
  });

  describe('inference package', () => {
    const PACKAGE: DeploymentsDraft = { mode: DeploymentsMode.Package, names: [], packageName: 'engineering' };
    const MIXED: DeploymentsDraft = {
      mode: DeploymentsMode.Unsupported,
      names: [],
      rawObject: ['@engineering', 'gpt-6-luna'],
    };

    beforeEach(() => {
      packagesState.isLoading = false;
    });

    test('shows the package and its description, not a model of that name', () => {
      renderSection(PACKAGE);

      expect(screen.getByText('engineering')).toBeTruthy();
      expect(screen.getByText('Eng models')).toBeTruthy();
      expect(screen.queryByText(PolicyAssignmentsI18nKey.PackageMissing)).toBeNull();
    });

    test('warns about a package Core no longer holds and keeps its name', () => {
      renderSection({ ...PACKAGE, packageName: 'gone' });

      expect(screen.getByText('gone')).toBeTruthy();
      expect(screen.getByText(PolicyAssignmentsI18nKey.PackageMissing)).toBeTruthy();
    });

    test('does not warn while the packages are still loading', () => {
      packagesState.isLoading = true;
      renderSection({ ...PACKAGE, packageName: 'gone' });

      expect(screen.queryByText(PolicyAssignmentsI18nKey.PackageMissing)).toBeNull();
    });

    test('offers a change action that opens the popup with the package pre-selected', async () => {
      const user = userEvent.setup();
      renderSection(PACKAGE);

      await user.click(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.ChangePackage }));

      expect(await screen.findByText('package:engineering')).toBeTruthy();
      expect(screen.getByRole('radio', { name: PolicyAssignmentsI18nKey.DeploymentsPackage })).toBeChecked();
    });

    test('switching from specific models to a package saves only the package', async () => {
      const user = userEvent.setup();
      const { onChange } = renderSection(SPECIFIC);

      await user.click(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddModels }));
      await user.click(await screen.findByRole('radio', { name: PolicyAssignmentsI18nKey.DeploymentsPackage }));
      await user.click(screen.getByRole('button', { name: 'pick-learning' }));
      await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));

      expect(onChange).toHaveBeenCalledWith({ mode: DeploymentsMode.Package, names: [], packageName: 'learning' });
    });

    test('keeps Save unavailable until a package is selected', async () => {
      const user = userEvent.setup();
      renderSection(SPECIFIC);

      await user.click(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddModels }));
      await user.click(await screen.findByRole('radio', { name: PolicyAssignmentsI18nKey.DeploymentsPackage }));

      expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeDisabled();
    });

    test('shows a mixed stored list read-only with a notice and no change action', () => {
      renderSection(MIXED);

      expect(screen.getByText('@engineering')).toBeTruthy();
      expect(screen.getByText('gpt-6-luna')).toBeTruthy();
      expect(screen.getByText(PolicyAssignmentsI18nKey.DeploymentsUnsupported)).toBeTruthy();
      expect(screen.queryByRole('button', { name: PolicyAssignmentsI18nKey.AddModels })).toBeNull();
      expect(screen.queryByRole('button', { name: PolicyAssignmentsI18nKey.ChangePackage })).toBeNull();
    });
  });
});
