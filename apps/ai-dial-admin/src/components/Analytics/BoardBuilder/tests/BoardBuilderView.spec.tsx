import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import BoardBuilderView from '@/src/components/Analytics/BoardBuilder/BoardBuilderView';
import { BoardBuilderStatus, BoardBuilderUiStep } from '@/src/components/Analytics/BoardBuilder/models';
import { PROPOSE_FIXTURE, UNDERSTAND_FIXTURE } from '@/src/components/Analytics/BoardBuilder/tests/fixtures';
import { BoardBuilderController, useBoardBuilder } from '@/src/components/Analytics/BoardBuilder/use-board-builder';
import { ComparePeriod } from '@/src/components/Analytics/Usage/models';
import { BoardBuilderErrorCode, BoardBuilderStep } from '@/src/models/analytics/board-builder';
import { BoardBuilderI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';

vi.mock('@/src/components/Analytics/BoardBuilder/use-board-builder');
vi.mock('@/src/components/Common/TimeFilter/TimeFilter', () => ({ default: () => <div>time filter</div> }));
vi.mock('@/src/components/Analytics/Usage/Controls/CompareSelect', () => ({ default: () => <div>compare</div> }));

const builder = (overrides: Partial<BoardBuilderController>): BoardBuilderController =>
  ({
    step: BoardBuilderUiStep.Start,
    question: '',
    status: BoardBuilderStatus.Idle,
    progress: [],
    error: null,
    isRunning: false,
    isSaving: false,
    isUpdate: false,
    compare: ComparePeriod.Off,
    timeFilter: { timePeriod: '7d', timeRange: {}, isCustom: false },
    canGoTo: () => false,
    hasResult: () => false,
    start: vi.fn(),
    send: vi.fn(),
    next: vi.fn(),
    goTo: vi.fn(),
    removeWidget: vi.fn(),
    stop: vi.fn(),
    retry: vi.fn(),
    cancel: vi.fn(),
    onCompareChange: vi.fn(),
    ...overrides,
  }) as unknown as BoardBuilderController;

const use = (overrides: Partial<BoardBuilderController>) => {
  const value = builder(overrides);
  vi.mocked(useBoardBuilder).mockReturnValue(value);
  return value;
};

describe('BoardBuilderView', () => {
  beforeEach(() => {
    use({});
  });

  test('opens on Start with a new board name, no period controls and no stepper', () => {
    render(<BoardBuilderView />);

    expect(screen.getByText(BoardBuilderI18nKey.NewBoard)).toBeTruthy();
    expect(screen.getByRole('heading', { name: BoardBuilderI18nKey.StartTitle })).toBeTruthy();
    expect(screen.queryByText('time filter')).toBeNull();
    expect(screen.queryByRole('list', { name: BoardBuilderI18nKey.Steps })).toBeNull();
  });

  test('shows the Understand review with the board header, the stepper and Next', async () => {
    const user = userEvent.setup();
    const value = use({ step: BoardBuilderUiStep.Understand, understand: UNDERSTAND_FIXTURE });
    render(<BoardBuilderView />);

    expect(screen.getAllByText('LLM costs').length).toBeGreaterThan(0);
    expect(screen.getByText('time filter')).toBeTruthy();
    expect(screen.getByRole('list', { name: BoardBuilderI18nKey.Steps })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Next }));

    expect(value.next).toHaveBeenCalledOnce();
  });

  test('sends a correction from the chat input', async () => {
    const user = userEvent.setup();
    const value = use({ step: BoardBuilderUiStep.Understand, understand: UNDERSTAND_FIXTURE });
    render(<BoardBuilderView />);

    await user.type(screen.getByRole('textbox', { name: BoardBuilderI18nKey.Message }), 'only production{Enter}');

    expect(value.send).toHaveBeenCalledWith('only production');
  });

  test('keeps Next unavailable on an empty plan', () => {
    use({ step: BoardBuilderUiStep.Propose, propose: { ...PROPOSE_FIXTURE, widgets: [] } });
    render(<BoardBuilderView />);

    expect(screen.getByRole('button', { name: ButtonsI18nKey.Next })).toBeDisabled();
  });

  test('blocks the chat input and swaps the primary control for Stop while a phase runs', async () => {
    const user = userEvent.setup();
    const value = use({
      step: BoardBuilderUiStep.Propose,
      propose: PROPOSE_FIXTURE,
      isRunning: true,
      status: BoardBuilderStatus.Running,
    });
    render(<BoardBuilderView />);

    expect(screen.getByRole('textbox', { name: BoardBuilderI18nKey.Message })).toBeDisabled();
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Next })).toBeNull();
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Stop }));
    expect(value.stop).toHaveBeenCalledOnce();
    expect(screen.queryByRole('region', { name: BoardBuilderI18nKey.Summary })).toBeNull();
    expect(screen.queryByText('time filter')).toBeNull();
    expect(screen.queryByText('compare')).toBeNull();
  });

  test('shows only the latest stage while running', () => {
    use({
      step: BoardBuilderUiStep.Propose,
      isRunning: true,
      status: BoardBuilderStatus.Running,
      progress: [
        { step: BoardBuilderStep.CheckingPlan, attempt: 1 },
        { step: BoardBuilderStep.Reviewing, attempt: 1 },
      ],
    });
    render(<BoardBuilderView />);

    expect(screen.getByText(BoardBuilderI18nKey.ProgressReviewing)).toBeTruthy();
    expect(screen.queryByText(BoardBuilderI18nKey.ProgressCheckingPlan)).toBeNull();
  });

  test('shows a retry as asking AI again', () => {
    use({
      step: BoardBuilderUiStep.Propose,
      isRunning: true,
      status: BoardBuilderStatus.Running,
      progress: [
        { step: BoardBuilderStep.Reviewing, attempt: 1 },
        { step: BoardBuilderStep.Retrying, attempt: 3 },
      ],
    });
    render(<BoardBuilderView />);

    expect(screen.getByText(BoardBuilderI18nKey.ProgressCallingBuilder)).toBeTruthy();
    expect(screen.queryByText(BoardBuilderI18nKey.ProgressReviewing)).toBeNull();
  });

  test('shows the creating loader without the chat input or Stop while the board is saved', () => {
    use({ step: BoardBuilderUiStep.Build, isRunning: true, isSaving: true, status: BoardBuilderStatus.Running });
    render(<BoardBuilderView />);

    expect(screen.getByText(BoardBuilderI18nKey.CreatingBoard)).toBeTruthy();
    expect(screen.queryByRole('textbox', { name: BoardBuilderI18nKey.Message })).toBeNull();
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Stop })).toBeNull();
  });

  test('offers no primary control on Build after a failure, only Retry', async () => {
    const user = userEvent.setup();
    const value = use({
      step: BoardBuilderUiStep.Build,
      status: BoardBuilderStatus.Failed,
      error: { code: BoardBuilderErrorCode.BuilderFailed, reasons: [] },
    });
    render(<BoardBuilderView />);

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Next })).toBeNull();
    await user.click(screen.getByRole('button', { name: BoardBuilderI18nKey.Retry }));
    expect(value.retry).toHaveBeenCalledOnce();
  });

  test('offers Cancel only when updating a saved board', async () => {
    const user = userEvent.setup();
    const value = use({ step: BoardBuilderUiStep.Propose, isUpdate: true, propose: PROPOSE_FIXTURE });
    const { rerender } = render(<BoardBuilderView />);

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));
    expect(value.cancel).toHaveBeenCalledOnce();

    use({ step: BoardBuilderUiStep.Propose, propose: PROPOSE_FIXTURE });
    rerender(<BoardBuilderView />);
    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Cancel })).toBeNull();
  });

  test('shows a saved board as its plan with the update prompt and Next', () => {
    use({
      step: BoardBuilderUiStep.Propose,
      isUpdate: true,
      propose: PROPOSE_FIXTURE,
      board: { name: 'Costs', widgets: [] },
    });
    render(<BoardBuilderView />);

    expect(screen.getByPlaceholderText(BoardBuilderI18nKey.PlaceholderUpdate)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Which models cost the most?' })).toBeTruthy();
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Next })).toBeEnabled();
  });
});
