import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import * as testSuiteActions from '@/src/app/[lang]/test-suites/actions';
import { ButtonsI18nKey, SchedulesI18nKey, TestSuitesI18nKey } from '@/src/constants/i18n';
import { TestSuiteScheduleDetail } from '@/src/models/evaluation/schedule';

import ScheduleModal from '../ScheduleModal';

vi.mock('@/src/app/[lang]/test-suites/actions', () => ({
  getTestSuiteRunConfig: vi.fn(),
}));

vi.mock('@/src/components/TestSuites/Schedules/utils/timezones', () => ({
  getViewerTimezone: () => 'Europe/Kyiv',
}));

const schedule: TestSuiteScheduleDetail = {
  id: 's1',
  name: 'Nightly',
  description: 'Every night',
  testSuiteId: 'suite-1',
  cron: { hour: '2', minute: '0' },
  timezone: 'UTC',
  runConfig: { numberOfRuns: 3, execution: { concurrencyLevel: 2 } },
  paused: false,
};

const renderModal = (props: { schedule?: TestSuiteScheduleDetail; onSubmit?: () => Promise<boolean> } = {}) => {
  const onClose = vi.fn();
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue(true);
  render(<ScheduleModal schedule={props.schedule} onClose={onClose} onSubmit={onSubmit} />);
  return { onClose, onSubmit };
};

const getInput = (id: string) => document.getElementById(id) as HTMLInputElement;
const getSubmit = (key: ButtonsI18nKey) => screen.getByRole('button', { name: key });

// Wait for the run-config fetch to land first, so its late re-render cannot overlap typing, and for the
// submit button to actually be enabled before clicking: a click on a still-disabled button is silently dropped.
const createWithName = async (user: ReturnType<typeof userEvent.setup>, name: string) => {
  await screen.findByText(TestSuitesI18nKey.ParallelTestCasesMaximum);
  await user.type(getInput('scheduleName'), name);
  await waitFor(() => expect(getSubmit(ButtonsI18nKey.Create)).toBeEnabled());
  await user.click(getSubmit(ButtonsI18nKey.Create));
};

describe('ScheduleModal', () => {
  beforeEach(() => {
    vi.mocked(testSuiteActions.getTestSuiteRunConfig).mockResolvedValue({
      success: true,
      response: { maxConcurrencyLevel: 5 },
    } as never);
  });

  test('shows the create title and keeps submit disabled until a name is set', async () => {
    const user = userEvent.setup();
    renderModal();

    // Let the run-config fetch land first so its late re-render cannot overlap typing (slow on CI).
    await screen.findByText(TestSuitesI18nKey.ParallelTestCasesMaximum);
    expect(screen.getByText(SchedulesI18nKey.CreateSchedule)).toBeTruthy();
    expect(getSubmit(ButtonsI18nKey.Create)).toBeDisabled();

    await user.type(getInput('scheduleName'), 'Nightly');
    await waitFor(() => expect(getSubmit(ButtonsI18nKey.Create)).toBeEnabled());
  });

  test('starts as a daily schedule at 09:00 without the raw cron fields or a timezone choice', () => {
    renderModal();

    expect(getInput('scheduleTime').value).toBe('09:00');
    expect(getInput('scheduleCron-hour')).toBeNull();
    expect(getInput('scheduleTimezone')).toBeNull();
    expect(screen.queryByRole('button', { name: /Timezone/ })).toBeNull();
  });

  test('submits the cron built from the preset in the viewer timezone and closes once it is saved', async () => {
    const user = userEvent.setup();
    const { onSubmit, onClose } = renderModal();

    await createWithName(user, 'Nightly');

    await vi.waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Nightly',
      cron: { hour: '9', minute: '0' },
      timezone: 'Europe/Kyiv',
      runConfig: { numberOfRuns: 1, execution: { concurrencyLevel: 1 } },
    });
  });

  test('keeps the stored timezone when editing', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderModal({ schedule: { ...schedule, timezone: 'Asia/Tokyo' } });

    await user.click(getSubmit(ButtonsI18nKey.Save));

    await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ timezone: 'Asia/Tokyo' })));
  });

  test('stays open when the schedule could not be saved', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(false);
    const { onClose } = renderModal({ onSubmit });

    await createWithName(user, 'Nightly');

    // The button re-enables only once the submit settled, which is when onClose would have fired.
    await waitFor(() => expect(getSubmit(ButtonsI18nKey.Create)).toBeEnabled());
    expect(onSubmit).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
  });

  test('prefills a preset-shaped schedule as that preset when editing', () => {
    renderModal({ schedule });

    expect(screen.getByText(SchedulesI18nKey.EditSchedule)).toBeTruthy();
    expect(getInput('scheduleName').value).toBe('Nightly');
    expect(getInput('scheduleTime').value).toBe('02:00');
    expect(getInput('scheduleCron-hour')).toBeNull();
    expect(getInput('scheduleNumberOfRuns').value).toBe('3');
    expect(getInput('scheduleConcurrencyLevel').value).toBe('2');
    expect(getSubmit(ButtonsI18nKey.Save)).toBeTruthy();
  });

  test('opens a schedule with any other cron as custom, with its raw fields', () => {
    renderModal({ schedule: { ...schedule, cron: { hour: '*/2', minute: '0' } } });

    expect(getInput('scheduleCron-hour').value).toBe('*/2');
    expect(getInput('scheduleCron-minute').value).toBe('0');
    expect(getInput('scheduleTime')).toBeNull();
  });

  test('disables submit and shows an error when concurrency exceeds the maximum', async () => {
    const user = userEvent.setup();
    renderModal({ schedule });

    await screen.findByText(TestSuitesI18nKey.ParallelTestCasesMaximum);
    const concurrency = getInput('scheduleConcurrencyLevel');
    await user.clear(concurrency);
    await user.type(concurrency, '9');

    expect(await screen.findByText(TestSuitesI18nKey.ParallelTestCasesAboveMaximum)).toBeTruthy();
    expect((getSubmit(ButtonsI18nKey.Save) as HTMLButtonElement).disabled).toBe(true);
  });
});
