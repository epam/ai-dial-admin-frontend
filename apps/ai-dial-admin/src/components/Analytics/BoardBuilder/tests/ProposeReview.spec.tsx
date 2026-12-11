import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import ProposeReview from '@/src/components/Analytics/BoardBuilder/Propose/ProposeReview';
import { PROPOSE_FIXTURE } from '@/src/components/Analytics/BoardBuilder/tests/fixtures';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';

describe('ProposeReview', () => {
  const renderReview = (isDisabled = false) => {
    const onRemoveWidget = vi.fn();
    render(<ProposeReview result={PROPOSE_FIXTURE} isDisabled={isDisabled} onRemoveWidget={onRemoveWidget} />);
    return onRemoveWidget;
  };

  test('shows the summary and the dimensions not split by', () => {
    renderReview();
    const summary = screen.getByRole('region', { name: BoardBuilderI18nKey.Summary });

    expect(within(summary).getByText('Cost by model.')).toBeTruthy();
    expect(within(summary).getByText('users · routes')).toBeTruthy();
  });

  test('shows one card per planned widget with its view, sub-question and details', () => {
    renderReview();
    const cards = screen.getAllByRole('listitem', { name: BoardBuilderI18nKey.WidgetNumber });
    const card = cards[0];

    expect(cards).toHaveLength(2);
    expect(within(card).getByRole('heading', { name: 'How much do requests cost?' })).toBeTruthy();
    expect(within(card).getByText('The level')).toBeTruthy();
    expect(within(card).getByText('Total cost')).toBeTruthy();
    expect(screen.getByText('Cost, highest first')).toBeTruthy();
  });

  test('removes a widget by its index', async () => {
    const user = userEvent.setup();
    const onRemoveWidget = renderReview();

    await user.click(screen.getAllByRole('button', { name: BoardBuilderI18nKey.RemoveWidget })[1]);

    expect(onRemoveWidget).toHaveBeenCalledWith(1);
  });

  test('blocks Remove while a phase runs', () => {
    renderReview(true);

    screen.getAllByRole('button', { name: BoardBuilderI18nKey.RemoveWidget }).forEach((button) => {
      expect(button).toBeDisabled();
    });
  });

  test('shows a reviewer note on the widget it names and a plan note above the cards', () => {
    render(
      <ProposeReview
        result={{
          ...PROPOSE_FIXTURE,
          review_notes: [
            { widget_id: 'w2', detail: 'The query counts something else.' },
            { widget_id: null, detail: 'Two widgets overlap.' },
          ],
        }}
        isDisabled={false}
        onRemoveWidget={vi.fn()}
      />,
    );
    const cards = screen.getAllByRole('listitem', { name: BoardBuilderI18nKey.WidgetNumber });

    expect(within(cards[1]).getByRole('note')).toHaveTextContent('The query counts something else.');
    expect(within(cards[0]).queryByRole('note')).toBeNull();
    expect(screen.getAllByRole('note')).toHaveLength(2);
    expect(screen.getByText('Two widgets overlap.')).toBeTruthy();
  });

  test('shows no reviewer note when the plan has none', () => {
    renderReview();

    expect(screen.getAllByRole('listitem', { name: BoardBuilderI18nKey.WidgetNumber })).toHaveLength(2);
    expect(screen.queryByRole('note')).toBeNull();
  });

  test('lists the widgets that could not be built with their reasons', () => {
    render(
      <ProposeReview
        result={{ ...PROPOSE_FIXTURE, dropped: [{ sub_question: 'Errors?', reason: 'No data.' }] }}
        isDisabled={false}
        onRemoveWidget={vi.fn()}
      />,
    );

    const dropped = screen.getByRole('region', { name: BoardBuilderI18nKey.Dropped });
    expect(within(dropped).getByText('Errors?')).toBeTruthy();
    expect(within(dropped).getByText('No data.')).toBeTruthy();
  });
});
