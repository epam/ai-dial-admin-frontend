import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { ActionMenuOperationI18nKey, ButtonsI18nKey, SchedulesI18nKey } from '@/src/constants/i18n';
import { TestSuiteSchedule } from '@/src/models/evaluation/schedule';

import ScheduleCard from '../ScheduleCard';

const schedule: TestSuiteSchedule = {
  id: 's1',
  name: 'Nightly',
  description: 'Runs every night',
  testSuiteId: 'suite-1',
  cron: { hour: '2', minute: '0' },
  timezone: 'Europe/Kyiv',
  paused: false,
  nextRunTime: 1,
  createdBy: 'alice',
  updatedAt: 2,
};

const renderCard = (overrides: Partial<TestSuiteSchedule> = {}) => {
  const handlers = {
    onOpenHistory: vi.fn(),
    onPause: vi.fn(),
    onResume: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
  };
  render(<ScheduleCard schedule={{ ...schedule, ...overrides }} {...handlers} />);
  return { ...handlers, card: screen.getByRole('article', { name: 'Nightly' }) };
};

describe('ScheduleCard', () => {
  test('shows the description, the schedule in words, the timezone, the author and the status', () => {
    const { card } = renderCard();

    expect(within(card).getByText('Runs every night')).toBeTruthy();
    expect(within(card).getByText(SchedulesI18nKey.SummaryDaily)).toBeTruthy();
    expect(within(card).getByText('Europe/Kyiv')).toBeTruthy();
    expect(within(card).getByText('alice')).toBeTruthy();
    expect(within(card).getByText(SchedulesI18nKey.ColumnNextRun)).toBeTruthy();
  });

  test('shows the raw cron only when the schedule has no wording', () => {
    const { card } = renderCard({ cron: { hour: '*/2', minute: '0' } });

    expect(within(card).getByText('hour=*/2, minute=0')).toBeTruthy();
    expect(within(card).queryByText(SchedulesI18nKey.SummaryDaily)).toBeNull();
  });

  test('does not show the raw cron for a preset-shaped schedule', () => {
    const { card } = renderCard();

    expect(within(card).queryByText('hour=2, minute=0')).toBeNull();
  });

  test('leaves out the next run, author and update time when the schedule has none', () => {
    const { card } = renderCard({ nextRunTime: undefined, createdBy: undefined, updatedAt: undefined, paused: true });

    expect(within(card).queryByText(SchedulesI18nKey.ColumnNextRun)).toBeNull();
    expect(within(card).queryByText(SchedulesI18nKey.ColumnCreatedBy)).toBeNull();
    expect(within(card).queryByText(SchedulesI18nKey.ColumnUpdated)).toBeNull();
  });

  test('offers Resume instead of Pause for a paused schedule', () => {
    const { card } = renderCard({ paused: true });

    expect(within(card).getByRole('button', { name: ActionMenuOperationI18nKey.Resume })).toBeTruthy();
    expect(within(card).queryByRole('button', { name: ActionMenuOperationI18nKey.Pause })).toBeNull();
  });

  test('calls the handler of each action', async () => {
    const user = userEvent.setup();
    const { card, onOpenHistory, onPause, onEdit, onDelete } = renderCard();

    await user.click(within(card).getByRole('button', { name: SchedulesI18nKey.History }));
    await user.click(within(card).getByRole('button', { name: ActionMenuOperationI18nKey.Pause }));
    await user.click(within(card).getByRole('button', { name: ButtonsI18nKey.Edit }));
    await user.click(within(card).getByRole('button', { name: ButtonsI18nKey.Delete }));

    expect(onOpenHistory).toHaveBeenCalledOnce();
    expect(onPause).toHaveBeenCalledOnce();
    expect(onEdit).toHaveBeenCalledOnce();
    expect(onDelete).toHaveBeenCalledOnce();
  });

  test('offers resume instead of pause on a paused schedule', async () => {
    const user = userEvent.setup();
    const { card, onResume } = renderCard({ paused: true });

    expect(within(card).queryByRole('button', { name: ActionMenuOperationI18nKey.Pause })).toBeNull();
    await user.click(within(card).getByRole('button', { name: ActionMenuOperationI18nKey.Resume }));

    expect(onResume).toHaveBeenCalledOnce();
  });
});
