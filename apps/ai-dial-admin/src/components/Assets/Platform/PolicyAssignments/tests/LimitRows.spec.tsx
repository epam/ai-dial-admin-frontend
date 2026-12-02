import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { LimitWindow } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import LimitRows from '@/src/components/Assets/Platform/PolicyAssignments/LimitRows';
import { LimitRow } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { appContextMock } from '@/test-mocks/app-context';

const renderRows = (limits: LimitRow[], props?: { isValidationShown?: boolean }) => {
  const onChange = vi.fn();
  render(<LimitRows limits={limits} onChange={onChange} {...props} />);
  return { onChange };
};

describe('LimitRows', () => {
  beforeEach(() => {
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  test('shows the monthly placeholder and suffix for a month row', () => {
    renderRows([{ window: LimitWindow.Month }]);

    expect(screen.getByRole('spinbutton', { name: PolicyAssignmentsI18nKey.LimitAmount })).toHaveAttribute(
      'placeholder',
      PolicyAssignmentsI18nKey.LimitMonthPlaceholder,
    );
    expect(screen.getByText(PolicyAssignmentsI18nKey.LimitMonthSuffix)).toBeTruthy();
  });

  test('shows the daily placeholder and suffix for a day row', () => {
    renderRows([{ window: LimitWindow.Day, amount: 5 }]);

    expect(screen.getByRole('spinbutton', { name: PolicyAssignmentsI18nKey.LimitAmount })).toHaveAttribute(
      'placeholder',
      PolicyAssignmentsI18nKey.LimitDayPlaceholder,
    );
    expect(screen.getByText(PolicyAssignmentsI18nKey.LimitDaySuffix)).toBeTruthy();
  });

  test('offers adding a limit for the unused window and reports the new row', async () => {
    const user = userEvent.setup();
    const { onChange } = renderRows([{ window: LimitWindow.Month, amount: 10 }]);

    await user.click(screen.getByRole('button', { name: PolicyAssignmentsI18nKey.AddLimit }));

    expect(onChange).toHaveBeenCalledWith([{ window: LimitWindow.Month, amount: 10 }, { window: LimitWindow.Day }]);
  });

  test('hides the add button once every window is used', () => {
    renderRows([
      { window: LimitWindow.Month, amount: 10 },
      { window: LimitWindow.Day, amount: 1 },
    ]);

    expect(screen.queryByRole('button', { name: PolicyAssignmentsI18nKey.AddLimit })).toBeNull();
  });

  test('keeps the first row and lets later rows be removed', async () => {
    const user = userEvent.setup();
    const { onChange } = renderRows([
      { window: LimitWindow.Month, amount: 10 },
      { window: LimitWindow.Day, amount: 1 },
    ]);

    const removeButtons = screen.getAllByRole('button', { name: PolicyAssignmentsI18nKey.RemoveLimit });
    expect(removeButtons).toHaveLength(1);
    await user.click(removeButtons[0]);

    expect(onChange).toHaveBeenCalledWith([{ window: LimitWindow.Month, amount: 10 }]);
  });

  test('reports the typed amount as a number', async () => {
    const user = userEvent.setup();
    const { onChange } = renderRows([{ window: LimitWindow.Month }]);

    await user.type(screen.getByRole('spinbutton', { name: PolicyAssignmentsI18nKey.LimitAmount }), '7');

    expect(onChange).toHaveBeenLastCalledWith([{ window: LimitWindow.Month, amount: 7 }]);
  });

  test('shows the amount error for a non-positive amount', () => {
    renderRows([{ window: LimitWindow.Month, amount: 0 }]);

    expect(screen.getByText(PolicyAssignmentsI18nKey.LimitAmountInvalid)).toBeTruthy();
  });

  test('shows the amount error for an empty row only when validation is requested', () => {
    const { unmount } = render(<LimitRows limits={[{ window: LimitWindow.Month }]} onChange={vi.fn()} />);
    expect(screen.queryByText(PolicyAssignmentsI18nKey.LimitAmountInvalid)).toBeNull();
    unmount();

    renderRows([{ window: LimitWindow.Month }], { isValidationShown: true });
    expect(screen.getByText(PolicyAssignmentsI18nKey.LimitAmountInvalid)).toBeTruthy();
  });

  test('offers no add or remove controls to a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderRows([
      { window: LimitWindow.Month, amount: 10 },
      { window: LimitWindow.Day, amount: 1 },
    ]);

    expect(screen.queryByRole('button', { name: PolicyAssignmentsI18nKey.AddLimit })).toBeNull();
    expect(screen.queryByRole('button', { name: PolicyAssignmentsI18nKey.RemoveLimit })).toBeNull();
  });
});
