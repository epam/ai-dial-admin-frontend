import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { SchedulesI18nKey } from '@/src/constants/i18n';
import { ScheduleRun, ScheduleRunStatus, TestSuiteSchedule } from '@/src/models/evaluation/schedule';
import { navigationMock } from '@/test-mocks/navigation';

import ScheduleHistoryModal from '../ScheduleHistoryModal';

vi.mock('@/src/components/TestSuites/Schedules/use-schedule-history', () => ({
  useScheduleHistory: () => ({ gridOptions: {}, totalElements: 2, onGridReady: vi.fn() }),
}));

interface MockGridProps {
  additionalGridOptions?: { onRowClicked?: (e: { data: ScheduleRun; event: Event }) => void };
}

const withRun: ScheduleRun = { id: 'f1', status: ScheduleRunStatus.Success, startTime: 1, testSuiteRunId: 'run-1' };
const withoutRun: ScheduleRun = { id: 'f2', status: ScheduleRunStatus.Error, startTime: 2 };

vi.mock('@/src/components/Grid/GridView/GridView', () => ({
  default: ({ additionalGridOptions }: MockGridProps) => (
    <div>
      {[withRun, withoutRun].map((fire) => (
        <div
          key={fire.id}
          role="group"
          aria-label={fire.id}
          onClick={(event) => additionalGridOptions?.onRowClicked?.({ data: fire, event: event.nativeEvent })}
        >
          <a href="/runs/x">{`link:${fire.id}`}</a>
          <span>{`cell:${fire.id}`}</span>
        </div>
      ))}
    </div>
  ),
}));

const schedule: TestSuiteSchedule = {
  id: 's1',
  name: 'Nightly',
  testSuiteId: 'suite-1',
  cron: { hour: '2' },
  timezone: 'UTC',
  paused: false,
};

describe('ScheduleHistoryModal', () => {
  test('titles the popup with the schedule name and shows the fire count', () => {
    render(<ScheduleHistoryModal schedule={schedule} onClose={vi.fn()} />);

    expect(screen.getByText(`Nightly — ${SchedulesI18nKey.History}`)).toBeTruthy();
    expect(screen.getByText(`${SchedulesI18nKey.History}: 2`)).toBeTruthy();
  });

  test('routes to the run when a fire row with a run is clicked', async () => {
    const user = userEvent.setup();
    render(<ScheduleHistoryModal schedule={schedule} onClose={vi.fn()} />);

    await user.click(screen.getByText('cell:f1'));

    expect(navigationMock.router.push).toHaveBeenCalledWith('/runs/run-1?id=run-1');
  });

  test('does not route for a fire that has no run', async () => {
    const user = userEvent.setup();
    render(<ScheduleHistoryModal schedule={schedule} onClose={vi.fn()} />);

    await user.click(screen.getByText('cell:f2'));

    expect(navigationMock.router.push).not.toHaveBeenCalled();
  });

  test('leaves navigation to the link when the run link itself is clicked', async () => {
    const user = userEvent.setup();
    render(<ScheduleHistoryModal schedule={schedule} onClose={vi.fn()} />);

    await user.click(screen.getByRole('link', { name: 'link:f1' }));

    expect(navigationMock.router.push).not.toHaveBeenCalled();
  });
});
