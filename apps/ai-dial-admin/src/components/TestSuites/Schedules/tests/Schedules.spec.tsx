import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import * as actions from '@/src/app/[lang]/test-suites/actions';
import { ActionMenuOperationI18nKey, ButtonsI18nKey, SchedulesI18nKey } from '@/src/constants/i18n';
import { TestSuiteSchedule, TestSuiteScheduleDetail, TestSuiteScheduleRequest } from '@/src/models/evaluation/schedule';
import { notificationMock } from '@/test-mocks/notification';

import Schedules from '../Schedules';

vi.mock('@/src/app/[lang]/test-suites/actions', () => ({
  getTestSuiteSchedules: vi.fn(),
  getSchedule: vi.fn(),
  createTestSuiteSchedule: vi.fn(),
  updateSchedule: vi.fn(),
  pauseSchedule: vi.fn(),
  resumeSchedule: vi.fn(),
  removeSchedule: vi.fn(),
}));

vi.mock('@/src/components/TestSuites/Schedules/ScheduleHistoryModal', () => ({
  default: ({ schedule, onClose }: { schedule: TestSuiteSchedule; onClose: () => void }) => (
    <button onClick={onClose}>{`history:${schedule.id}`}</button>
  ),
}));

vi.mock('@/src/components/TestSuites/Schedules/ScheduleModal', () => ({
  default: ({
    schedule,
    onSubmit,
    onClose,
  }: {
    schedule?: TestSuiteScheduleDetail;
    onSubmit: (body: TestSuiteScheduleRequest) => Promise<boolean>;
    onClose: () => void;
  }) => (
    <button
      onClick={async () => {
        const body = { name: 'Saved', cron: { hour: '2' }, timezone: 'UTC', runConfig: { numberOfRuns: 1 } };
        if (await onSubmit(body)) onClose();
      }}
    >
      {schedule ? `submit:${schedule.id}:${schedule.runConfig.numberOfRuns}` : 'submit:new'}
    </button>
  ),
}));

const nightly: TestSuiteSchedule = {
  id: 's1',
  name: 'Nightly',
  testSuiteId: 'suite-1',
  cron: { hour: '2', minute: '0' },
  timezone: 'UTC',
  paused: false,
  nextRunTime: 1,
};

const detail = (schedule: TestSuiteSchedule): TestSuiteScheduleDetail => ({
  ...schedule,
  runConfig: { numberOfRuns: 3, execution: { concurrencyLevel: 4 } },
});

const pausedWeekly: TestSuiteSchedule = { ...nightly, id: 's2', name: 'Weekly', paused: true, nextRunTime: undefined };

const page = (content: TestSuiteSchedule[]) => ({
  success: true,
  response: { content, page: 0, size: 100, totalElements: content.length, totalPages: 1 },
});

const renderSchedules = () => render(<Schedules selectedTestSuite={{ id: 'suite-1' }} />);

const findCard = (name: string) => screen.findByRole('article', { name });
const getAction = (card: HTMLElement, name: string) => within(card).getByRole('button', { name });
const queryAction = (card: HTMLElement, name: string) => within(card).queryByRole('button', { name });

describe('Schedules', () => {
  beforeEach(() => {
    vi.mocked(actions.getTestSuiteSchedules).mockResolvedValue(page([nightly, pausedWeekly]) as never);
  });

  test('loads the first page of the suite schedules as cards', async () => {
    renderSchedules();

    expect(await findCard('Nightly')).toBeTruthy();
    expect(screen.getByRole('article', { name: 'Weekly' })).toBeTruthy();
    expect(actions.getTestSuiteSchedules).toHaveBeenCalledWith('suite-1', 0, 100);
  });

  test('does not show the empty state while the schedules are still loading', async () => {
    let resolve: (value: unknown) => void = () => undefined;
    vi.mocked(actions.getTestSuiteSchedules).mockReturnValue(new Promise((r) => (resolve = r)) as never);
    renderSchedules();

    expect(screen.queryByText(SchedulesI18nKey.NoSchedules)).toBeNull();

    resolve(page([nightly]));
    expect(await findCard('Nightly')).toBeTruthy();
    expect(screen.queryByText(SchedulesI18nKey.NoSchedules)).toBeNull();
  });

  test('shows the empty state when the suite has no schedules', async () => {
    vi.mocked(actions.getTestSuiteSchedules).mockResolvedValue(page([]) as never);
    renderSchedules();

    expect(await screen.findByText(SchedulesI18nKey.NoSchedules)).toBeTruthy();
    expect(screen.getByRole('button', { name: SchedulesI18nKey.CreateSchedule })).toBeTruthy();
  });

  test('notifies the backend message and shows the empty state when loading fails', async () => {
    vi.mocked(actions.getTestSuiteSchedules).mockResolvedValue({
      success: false,
      errorHeader: 'Header',
      errorMessage: 'Scheduler is down',
    } as never);
    renderSchedules();

    expect(await screen.findByText(SchedulesI18nKey.NoSchedules)).toBeTruthy();
    expect(notificationMock.showNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'Scheduler is down' }),
    );
  });

  test('offers pause on an active schedule and resume on a paused one', async () => {
    renderSchedules();
    const active = await findCard('Nightly');
    const paused = screen.getByRole('article', { name: 'Weekly' });

    expect(getAction(active, ActionMenuOperationI18nKey.Pause)).toBeTruthy();
    expect(queryAction(active, ActionMenuOperationI18nKey.Resume)).toBeNull();
    expect(getAction(paused, ActionMenuOperationI18nKey.Resume)).toBeTruthy();
    expect(queryAction(paused, ActionMenuOperationI18nKey.Pause)).toBeNull();
  });

  test('replaces the card with the schedule returned by pause', async () => {
    const user = userEvent.setup();
    vi.mocked(actions.pauseSchedule).mockResolvedValue({
      success: true,
      response: { ...nightly, paused: true, nextRunTime: undefined },
    } as never);
    renderSchedules();

    await user.click(getAction(await findCard('Nightly'), ActionMenuOperationI18nKey.Pause));

    expect(
      await within(await findCard('Nightly')).findByRole('button', { name: ActionMenuOperationI18nKey.Resume }),
    ).toBeTruthy();
    expect(actions.pauseSchedule).toHaveBeenCalledWith('s1');
  });

  test('replaces the card with the schedule returned by resume', async () => {
    const user = userEvent.setup();
    vi.mocked(actions.resumeSchedule).mockResolvedValue({
      success: true,
      response: { ...pausedWeekly, paused: false, nextRunTime: 5 },
    } as never);
    renderSchedules();

    await user.click(getAction(await findCard('Weekly'), ActionMenuOperationI18nKey.Resume));

    expect(
      await within(await findCard('Weekly')).findByRole('button', { name: ActionMenuOperationI18nKey.Pause }),
    ).toBeTruthy();
    expect(actions.resumeSchedule).toHaveBeenCalledWith('s2');
  });

  test('keeps the card and notifies when pause fails', async () => {
    const user = userEvent.setup();
    vi.mocked(actions.pauseSchedule).mockResolvedValue({ success: false, errorMessage: 'Nope' } as never);
    renderSchedules();

    await user.click(getAction(await findCard('Nightly'), ActionMenuOperationI18nKey.Pause));

    await vi.waitFor(() =>
      expect(notificationMock.showNotification).toHaveBeenCalledWith(expect.objectContaining({ description: 'Nope' })),
    );
    expect(getAction(screen.getByRole('article', { name: 'Nightly' }), ActionMenuOperationI18nKey.Pause)).toBeTruthy();
  });

  test('creates a schedule and reloads the list', async () => {
    const user = userEvent.setup();
    vi.mocked(actions.createTestSuiteSchedule).mockResolvedValue({ success: true } as never);
    renderSchedules();
    await findCard('Nightly');

    await user.click(screen.getByRole('button', { name: SchedulesI18nKey.CreateSchedule }));
    await user.click(await screen.findByRole('button', { name: 'submit:new' }));

    await vi.waitFor(() => expect(actions.getTestSuiteSchedules).toHaveBeenCalledTimes(2));
    expect(actions.createTestSuiteSchedule).toHaveBeenCalledWith('suite-1', expect.objectContaining({ name: 'Saved' }));
  });

  test('updates the edited schedule', async () => {
    const user = userEvent.setup();
    vi.mocked(actions.getSchedule).mockResolvedValue({ success: true, response: detail(nightly) } as never);
    vi.mocked(actions.updateSchedule).mockResolvedValue({ success: true } as never);
    renderSchedules();

    await user.click(getAction(await findCard('Nightly'), ButtonsI18nKey.Edit));
    await user.click(await screen.findByRole('button', { name: 'submit:s1:3' }));

    await vi.waitFor(() =>
      expect(actions.updateSchedule).toHaveBeenCalledWith('s1', expect.objectContaining({ name: 'Saved' })),
    );
    expect(actions.getSchedule).toHaveBeenCalledWith('s1');
  });

  test('keeps the modal closed while the detail loads and disables Edit', async () => {
    const user = userEvent.setup();
    let resolve: (value: unknown) => void = () => undefined;
    vi.mocked(actions.getSchedule).mockReturnValue(new Promise((r) => (resolve = r)) as never);
    renderSchedules();

    const edit = getAction(await findCard('Nightly'), ButtonsI18nKey.Edit) as HTMLButtonElement;
    await user.click(edit);

    await waitFor(() => expect(edit).toBeDisabled());
    expect(screen.queryByRole('button', { name: /^submit:/ })).toBeNull();

    resolve({ success: true, response: detail(nightly) });
    expect(await screen.findByRole('button', { name: 'submit:s1:3' })).toBeTruthy();
  });

  test('does not open the modal and reports the error when the detail read fails', async () => {
    const user = userEvent.setup();
    vi.mocked(actions.getSchedule).mockResolvedValue({ success: false, status: 500, errorMessage: 'Boom' } as never);
    renderSchedules();

    const edit = getAction(await findCard('Nightly'), ButtonsI18nKey.Edit) as HTMLButtonElement;
    await user.click(edit);

    await vi.waitFor(() => expect(notificationMock.showNotification).toHaveBeenCalledOnce());
    expect(screen.queryByRole('button', { name: /^submit:/ })).toBeNull();
  });

  test('reloads the list instead of opening the modal when the schedule is gone', async () => {
    const user = userEvent.setup();
    vi.mocked(actions.getSchedule).mockResolvedValue({ success: false, status: 404 } as never);
    renderSchedules();

    await user.click(getAction(await findCard('Nightly'), ButtonsI18nKey.Edit));

    await vi.waitFor(() => expect(actions.getTestSuiteSchedules).toHaveBeenCalledTimes(2));
    expect(screen.queryByRole('button', { name: /^submit:/ })).toBeNull();
  });

  test('deletes a schedule only after confirmation', async () => {
    const user = userEvent.setup();
    vi.mocked(actions.removeSchedule).mockResolvedValue({ success: true } as never);
    renderSchedules();

    await user.click(getAction(await findCard('Nightly'), ButtonsI18nKey.Delete));
    expect(actions.removeSchedule).not.toHaveBeenCalled();

    // The confirmation's button is the last Delete on the page, after the cards'.
    await user.click(screen.getAllByRole('button', { name: ButtonsI18nKey.Delete }).at(-1) as HTMLElement);

    await vi.waitFor(() => expect(actions.removeSchedule).toHaveBeenCalledWith('s1'));
  });

  test('sends nothing when the delete confirmation is cancelled', async () => {
    const user = userEvent.setup();
    renderSchedules();

    await user.click(getAction(await findCard('Nightly'), ButtonsI18nKey.Delete));
    await user.click(await screen.findByRole('button', { name: /cancel/i }));

    expect(actions.removeSchedule).not.toHaveBeenCalled();
  });

  test('opens the run history of a schedule from its card and closes it again', async () => {
    const user = userEvent.setup();
    renderSchedules();

    await user.click(getAction(await findCard('Nightly'), SchedulesI18nKey.History));
    await user.click(await screen.findByRole('button', { name: 'history:s1' }));

    expect(screen.queryByRole('button', { name: 'history:s1' })).toBeNull();
  });
});
