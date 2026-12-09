import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { navigationMock } from '@/test-mocks/navigation';
import { notificationMock } from '@/test-mocks/notification';

import { createDashboard, replaceDashboard } from '@/src/app/[lang]/dashboards/custom-actions';
import { BoardBuilderStatus, BoardBuilderUiStep } from '@/src/components/Analytics/BoardBuilder/models';
import { useBoardBuilder } from '@/src/components/Analytics/BoardBuilder/use-board-builder';
import { streamBoardBuilder } from '@/src/components/Analytics/BoardBuilder/utils/stream-board-builder';
import { ComparePeriod } from '@/src/components/Analytics/Usage/models';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';
import {
  BoardBuilderErrorCode,
  BoardBuilderPhase,
  BoardBuilderRequest,
  BoardBuilderStep,
  BoardCheckRule,
  BoardForm,
  BoardPhaseResult,
  BoardWidgetView,
  BuildResult,
  ProposeResult,
  UnderstandResult,
} from '@/src/models/analytics/board-builder';
import { Dashboard, DashboardVisibility } from '@/src/models/analytics/dashboard';
import { SavedQueryTimeMode } from '@/src/models/analytics/saved-query';
import { toBoardPlan } from '@/src/utils/analytics/board-builder-request';
import { getDashboardHref } from '@/src/utils/analytics/dashboard-request';

vi.mock('@/src/app/[lang]/dashboards/custom-actions', () => ({ createDashboard: vi.fn(), replaceDashboard: vi.fn() }));
vi.mock('@/src/components/Analytics/BoardBuilder/utils/stream-board-builder', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/src/components/Analytics/BoardBuilder/utils/stream-board-builder')>()),
  streamBoardBuilder: vi.fn(),
}));

const UNDERSTAND: UnderstandResult = {
  contract_version: '1',
  phase: BoardBuilderPhase.Understand,
  understood_as: 'What drives LLM costs?',
  board: { name: 'LLM costs', description: 'Costs by model', form: BoardForm.Drivers },
  key_facts: [],
  time: { mode: SavedQueryTimeMode.Relative, period: '7d' },
  compare: ComparePeriod.PreviousPeriod,
  changed: [],
};

const plan = (count: number): ProposeResult => ({
  contract_version: '2',
  phase: BoardBuilderPhase.Propose,
  summary: 'Costs.',
  not_split_by: [],
  widgets: Array.from({ length: count }, (_, index) => ({
    id: `w${index + 1}`,
    title: `Widget ${index + 1}`,
    inline_query: BUILD.widgets[0].inline_query,
    row_limit: 10,
    sub_question: `Question ${index + 1}`,
    view: BoardWidgetView.BarChart,
    data: 'd',
    filter: '',
    sort: '',
    compare: '',
    lets_you_see: '',
  })),
  dropped: [],
  changed: [],
});

const BUILD: BuildResult = {
  contract_version: '1',
  phase: BoardBuilderPhase.Build,
  time: { mode: SavedQueryTimeMode.Relative, period: '7d' },
  compare: ComparePeriod.PreviousPeriod,
  widgets: [
    {
      id: 'w1',
      inline_query: { name: 'Cost', sql: 'SELECT 1 AS cost FROM t', result_view: 'chart' as never },
      row_limit: 10,
      layout: { x: 0, y: 0, w: 6, h: 4 },
    },
  ],
  dropped: [],
  changed: [],
};

const STORED: Dashboard = {
  id: 'd1',
  name: 'Costs',
  visibility: DashboardVisibility.Public,
  time: { mode: SavedQueryTimeMode.Relative, period: '30d' },
  compare: ComparePeriod.Off,
  widgets: [],
  generation: 2,
  created_at: '2026-10-01T00:00:00Z',
  updated_at: '2026-10-01T00:00:00Z',
  permissions: { write: true, publish: true },
};

const answerWith = (results: Partial<Record<BoardBuilderPhase, BoardPhaseResult>>) =>
  vi.mocked(streamBoardBuilder).mockImplementation(async (request, _signal, handlers) => {
    handlers.onProgress({ step: BoardBuilderStep.CallingBuilder, attempt: 1 });
    const result = results[request.phase];
    if (result) handlers.onResult(result);
  });

const lastRequest = (): BoardBuilderRequest => vi.mocked(streamBoardBuilder).mock.lastCall?.[0] as BoardBuilderRequest;

const renderBuilder = (stored?: Dashboard) => renderHook(() => useBoardBuilder(stored));

const toBuild = async () => {
  const { result } = renderBuilder();
  act(() => result.current.start('Why did costs go up?'));
  await waitFor(() => expect(result.current.step).toBe(BoardBuilderUiStep.Understand));
  act(() => result.current.next());
  await waitFor(() => expect(result.current.step).toBe(BoardBuilderUiStep.Propose));
  act(() => result.current.next());
  await waitFor(() => expect(result.current.step).toBe(BoardBuilderUiStep.Build));
  return result;
};

const toFailedSave = async () => {
  vi.mocked(createDashboard).mockResolvedValue({ success: false, errorMessage: 'boom' });
  const result = await toBuild();
  await waitFor(() => expect(result.current.status).toBe(BoardBuilderStatus.Failed));
  return result;
};

describe('useBoardBuilder', () => {
  beforeEach(() => {
    answerWith({
      [BoardBuilderPhase.Understand]: UNDERSTAND,
      [BoardBuilderPhase.Propose]: plan(2),
      [BoardBuilderPhase.Build]: BUILD,
    });
    vi.mocked(createDashboard).mockResolvedValue({ success: true, response: { ...STORED, id: 'new' } });
  });

  test('starts with Understand and takes period and compare from its answer', async () => {
    const { result } = renderBuilder();
    act(() => result.current.start('Why did costs go up?'));

    await waitFor(() => expect(result.current.step).toBe(BoardBuilderUiStep.Understand));
    expect(result.current.understand).toEqual(UNDERSTAND);
    expect(result.current.timeFilter.timePeriod).toBe('7d');
    expect(result.current.compare).toBe(ComparePeriod.PreviousPeriod);
    expect(lastRequest()).toEqual({ phase: BoardBuilderPhase.Understand, message: 'Why did costs go up?', state: {} });
  });

  test('runs Propose without the old plan and Build with it on Next', async () => {
    const result = await toBuild();
    await vi.waitFor(() => expect(navigationMock.router.push).toHaveBeenCalled());

    expect(vi.mocked(streamBoardBuilder).mock.calls[1][0]).toEqual({
      phase: BoardBuilderPhase.Propose,
      message: 'Why did costs go up?',
      state: { understand: UNDERSTAND },
    });
    expect(lastRequest()).toEqual({
      phase: BoardBuilderPhase.Build,
      message: 'Why did costs go up?',
      state: { understand: UNDERSTAND, propose: plan(2) },
    });
    expect(result.current.build).toEqual(BUILD);
  });

  test('sends feedback from Build to Propose and returns to the plan', async () => {
    const result = await toFailedSave();
    answerWith({ [BoardBuilderPhase.Propose]: plan(1) });

    act(() => result.current.send('split widget 2 by project'));

    await waitFor(() => expect(result.current.step).toBe(BoardBuilderUiStep.Propose));
    expect(lastRequest().phase).toBe(BoardBuilderPhase.Propose);
    expect(lastRequest().message).toBe('split widget 2 by project');
    expect(result.current.build).toBeUndefined();
  });

  test('carries a header period change in the next request', async () => {
    const { result } = renderBuilder();
    act(() => result.current.start('q'));
    await waitFor(() => expect(result.current.step).toBe(BoardBuilderUiStep.Understand));

    act(() => result.current.timeFilter.onTimePeriodChange('30d'));
    act(() => result.current.send('only production'));

    await waitFor(() => expect(lastRequest().message).toBe('only production'));
    expect(lastRequest().state.understand?.time).toEqual({ mode: SavedQueryTimeMode.Relative, period: '30d' });
  });

  test('removes a planned widget without a phase call', async () => {
    const { result } = renderBuilder();
    act(() => result.current.start('q'));
    await waitFor(() => expect(result.current.step).toBe(BoardBuilderUiStep.Understand));
    act(() => result.current.next());
    await waitFor(() => expect(result.current.step).toBe(BoardBuilderUiStep.Propose));
    const calls = vi.mocked(streamBoardBuilder).mock.calls.length;

    act(() => result.current.removeWidget(0));

    expect(result.current.propose?.widgets.map((widget) => widget.sub_question)).toEqual(['Question 2']);
    expect(streamBoardBuilder).toHaveBeenCalledTimes(calls);
  });

  test('goes back only to a confirmed step and never forward', async () => {
    const result = await toFailedSave();

    act(() => result.current.goTo(BoardBuilderUiStep.Understand));
    expect(result.current.step).toBe(BoardBuilderUiStep.Understand);

    act(() => result.current.goTo(BoardBuilderUiStep.Build));
    expect(result.current.step).toBe(BoardBuilderUiStep.Understand);
  });

  test('shows a failed phase with its reasons and retries the same request', async () => {
    const error = {
      code: BoardBuilderErrorCode.PhaseFailed,
      reasons: [{ target: 'widget:1', rule: BoardCheckRule.Coherence, detail: 'Off topic.' }],
    };
    vi.mocked(streamBoardBuilder).mockImplementationOnce(async (_request, _signal, handlers) =>
      handlers.onError(error),
    );
    const { result } = renderBuilder();

    act(() => result.current.start('q'));
    await waitFor(() => expect(result.current.status).toBe(BoardBuilderStatus.Failed));
    expect(result.current.error).toEqual(error);
    expect(result.current.step).toBe(BoardBuilderUiStep.Understand);

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.step).toBe(BoardBuilderUiStep.Understand));
    expect(vi.mocked(streamBoardBuilder).mock.calls[1][0]).toEqual(vi.mocked(streamBoardBuilder).mock.calls[0][0]);
  });

  test('keeps the previous review when stopped', async () => {
    const { result } = renderBuilder();
    act(() => result.current.start('q'));
    await waitFor(() => expect(result.current.step).toBe(BoardBuilderUiStep.Understand));
    vi.mocked(streamBoardBuilder).mockImplementationOnce(
      (_request, signal) =>
        new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('aborted')))),
    );

    act(() => result.current.next());
    await waitFor(() => expect(result.current.isRunning).toBe(true));
    expect(result.current.step).toBe(BoardBuilderUiStep.Propose);
    act(() => result.current.stop());

    await waitFor(() => expect(result.current.status).toBe(BoardBuilderStatus.Idle));
    expect(result.current.step).toBe(BoardBuilderUiStep.Understand);
    expect(result.current.error).toBeNull();
  });

  test('creates the dashboard as soon as Build returns and opens it', async () => {
    const result = await toBuild();

    await vi.waitFor(() => expect(navigationMock.router.push).toHaveBeenCalledWith(getDashboardHref('new')));
    expect(createDashboard).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'LLM costs', widgets: BUILD.widgets, visibility: DashboardVisibility.Private }),
    );
    expect(result.current.isRunning).toBe(true);
  });

  test('names the dropped widgets in the success notification', async () => {
    answerWith({
      [BoardBuilderPhase.Understand]: UNDERSTAND,
      [BoardBuilderPhase.Propose]: plan(2),
      [BoardBuilderPhase.Build]: { ...BUILD, dropped: [{ sub_question: 'Errors?', reason: 'No data.' }] },
    });
    await toBuild();

    await vi.waitFor(() => expect(navigationMock.router.push).toHaveBeenCalled());
    expect(notificationMock.showNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: `${BoardBuilderI18nKey.Dropped}: Errors?` }),
    );
  });

  test('shows the dropped reasons and creates nothing when no widget was built', async () => {
    answerWith({
      [BoardBuilderPhase.Understand]: UNDERSTAND,
      [BoardBuilderPhase.Propose]: plan(2),
      [BoardBuilderPhase.Build]: { ...BUILD, widgets: [], dropped: [{ sub_question: 'Errors?', reason: 'No data.' }] },
    });
    const result = await toBuild();

    await waitFor(() => expect(result.current.status).toBe(BoardBuilderStatus.Failed));
    expect(result.current.error?.reasons.map(({ detail }) => detail)).toEqual([
      BoardBuilderI18nKey.NothingBuilt,
      'Errors?: No data.',
    ]);
    expect(createDashboard).not.toHaveBeenCalled();
  });

  test('shows a failed create with Retry, which saves again without rebuilding', async () => {
    const result = await toFailedSave();
    const builds = vi.mocked(streamBoardBuilder).mock.calls.length;

    expect(notificationMock.showNotification).toHaveBeenCalledOnce();
    expect(result.current.error?.reasons[0].detail).toBe('boom');
    vi.mocked(createDashboard).mockResolvedValue({ success: true, response: { ...STORED, id: 'new' } });
    act(() => result.current.retry());

    await vi.waitFor(() => expect(navigationMock.router.push).toHaveBeenCalledWith(getDashboardHref('new')));
    expect(streamBoardBuilder).toHaveBeenCalledTimes(builds);
  });

  test('opens a saved board on Propose and writes it back with its generation once Build returns', async () => {
    vi.mocked(replaceDashboard).mockResolvedValue({ success: true, response: STORED });
    const { result } = renderBuilder(STORED);
    expect(result.current.step).toBe(BoardBuilderUiStep.Propose);

    act(() => result.current.send('add errors'));
    await waitFor(() => expect(result.current.propose).toBeTruthy());
    expect(lastRequest().state.board?.name).toBe('Costs');
    act(() => result.current.next());

    await vi.waitFor(() => expect(navigationMock.router.push).toHaveBeenCalledWith(getDashboardHref('d1')));
    expect(replaceDashboard).toHaveBeenCalledWith('d1', expect.objectContaining({ name: 'Costs' }), 2);
    expect(createDashboard).not.toHaveBeenCalled();
  });

  test('starts an update from the saved board as its plan and cancels back to it unchanged', () => {
    const { result } = renderBuilder(STORED);

    expect(result.current.propose).toEqual(toBoardPlan(STORED));
    act(() => result.current.cancel());

    expect(navigationMock.router.push).toHaveBeenCalledWith(getDashboardHref('d1'));
    expect(replaceDashboard).not.toHaveBeenCalled();
  });
});
