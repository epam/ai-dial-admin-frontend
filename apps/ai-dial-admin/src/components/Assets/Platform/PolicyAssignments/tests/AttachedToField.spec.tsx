import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import AttachedToField from '@/src/components/Assets/Platform/PolicyAssignments/AttachedToField';
import { BasicI18nKey, PolicyAssignmentsI18nKey } from '@/src/constants/i18n';

const select = () => screen.getByRole('combobox', { name: /^PolicyAssignments\.AttachedTo(?!\w)/ });

const renderField = (props: Partial<Parameters<typeof AttachedToField>[0]> = {}) => {
  const onChange = vi.fn();
  render(<AttachedToField budgets={['grant-1', 'grant-2']} onChange={onChange} {...props} />);
  return onChange;
};

describe('AttachedToField', () => {
  test('shows None when no budget is chosen', () => {
    renderField();

    expect(screen.getByText(PolicyAssignmentsI18nKey.AttachedToNone)).toBeTruthy();
  });

  test('shows the chosen budget', () => {
    renderField({ value: 'grant-2' });

    expect(screen.getByText('grant-2')).toBeTruthy();
  });

  test('offers None first, then each budget', async () => {
    const user = userEvent.setup();
    renderField();

    await user.click(select());

    const options = await screen.findAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      PolicyAssignmentsI18nKey.AttachedToNone,
      'grant-1',
      'grant-2',
    ]);
  });

  test('reports the name of the chosen budget', async () => {
    const user = userEvent.setup();
    const onChange = renderField();

    await user.click(select());
    await user.click(await screen.findByRole('option', { name: 'grant-1' }));

    expect(onChange).toHaveBeenCalledWith('grant-1');
  });

  test('reports no budget when None is chosen', async () => {
    const user = userEvent.setup();
    const onChange = renderField({ value: 'grant-1' });

    await user.click(select());
    await user.click(await screen.findByRole('option', { name: PolicyAssignmentsI18nKey.AttachedToNone }));

    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  test('says the budgets are loading while they are being read', () => {
    renderField({ isLoading: true });

    expect(screen.getByText(BasicI18nKey.Loading)).toBeTruthy();
  });

  test('shows no loading text once the budgets are read', () => {
    renderField({ isLoading: false });

    expect(screen.queryByText(BasicI18nKey.Loading)).toBeNull();
  });

  test('cannot be opened while disabled', () => {
    renderField({ isDisabled: true });

    expect(select()).toBeDisabled();
  });
});
