import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { DeploymentKind } from '@/src/components/Assets/Platform/InferencePackages/constants';
import PackageDeployments from '@/src/components/Assets/Platform/InferencePackages/PackageDeployments';
import { ButtonsI18nKey, InferencePackagesI18nKey } from '@/src/constants/i18n';

vi.mock('@/src/components/Assets/Platform/InferencePackages/use-deployment-rows', () => ({
  useDeploymentRows: () => ({
    rows: [
      { id: 'gpt', label: 'gpt', kind: DeploymentKind.Model },
      { id: 'aliases/public/strong', label: 'strong', kind: DeploymentKind.Alias },
    ],
    isLoading: false,
  }),
}));
vi.mock('@/src/components/Assets/Platform/InferencePackages/DeploymentRowsPicker', () => ({
  default: ({
    rows,
    selected,
    onChange,
  }: {
    rows: { id: string }[];
    selected: string[];
    onChange: (ids: string[]) => void;
  }) => (
    <div>
      <span data-testid="picker-rows">{rows.map((row) => row.id).join(',')}</span>
      <span data-testid="picker-selected">{selected.join(',')}</span>
      <button type="button" onClick={() => onChange(['gpt'])}>
        pick-gpt
      </button>
      <button type="button" onClick={() => onChange([])}>
        pick-none
      </button>
    </div>
  ),
}));

const openPopup = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole('button', { name: InferencePackagesI18nKey.AddDeployments }));

describe('PackageDeployments', () => {
  test('lists members by bare name with a type marker where known', () => {
    render(<PackageDeployments members={['gpt', 'aliases/public/strong']} onChange={vi.fn()} />);

    expect(screen.getByText('gpt')).toBeTruthy();
    expect(screen.getByText('strong')).toBeTruthy();
    expect(screen.getByText(InferencePackagesI18nKey.DeploymentModel)).toBeTruthy();
    expect(screen.getByText(InferencePackagesI18nKey.DeploymentAlias)).toBeTruthy();
  });

  test('opens the popup with the stored members pre-checked, unmatched ones included', async () => {
    const user = userEvent.setup();
    render(<PackageDeployments members={['gpt', 'legacy']} onChange={vi.fn()} />);

    await openPopup(user);

    expect(screen.getByTestId('picker-selected').textContent).toBe('gpt,legacy');
    expect(screen.getByTestId('picker-rows').textContent).toContain('legacy');
  });

  test('applies the selection only on Save', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<PackageDeployments members={['legacy']} onChange={onChange} />);
    await openPopup(user);

    await user.click(screen.getByRole('button', { name: 'pick-gpt' }));
    expect(onChange).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Save }));
    expect(onChange).toHaveBeenCalledWith(['gpt']);
  });

  test('Cancel discards the popup selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<PackageDeployments members={['legacy']} onChange={onChange} />);
    await openPopup(user);
    await user.click(screen.getByRole('button', { name: 'pick-gpt' }));

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));

    expect(onChange).not.toHaveBeenCalled();
  });

  test('disables Save when the popup selection is emptied', async () => {
    const user = userEvent.setup();
    render(<PackageDeployments members={['gpt']} onChange={vi.fn()} />);
    await openPopup(user);

    await user.click(screen.getByRole('button', { name: 'pick-none' }));

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeDisabled();
  });
});
