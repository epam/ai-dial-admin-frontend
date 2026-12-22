import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { describe, expect, test, vi } from 'vitest';

import EnumValuesPanel from '@/src/components/Analytics/Tables/EnumValuesPanel';
import { AnalyticsTablesI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';

const renderPanel = async (values: string[] = []) => {
  const onApply = vi.fn();
  const onClose = vi.fn();
  const user = userEvent.setup();
  render(
    <DndProvider backend={HTML5Backend}>
      <EnumValuesPanel values={values} onApply={onApply} onClose={onClose} />
    </DndProvider>,
  );
  // The drawer moves focus to itself in an animation frame after it opens; typing before that is a race.
  await waitFor(() =>
    expect(screen.getByRole('dialog', { name: AnalyticsTablesI18nKey.EnumValuesPanelTitle })).toHaveFocus(),
  );
  return { user, onApply, onClose };
};

const entries = () => screen.getAllByRole('textbox', { name: AnalyticsTablesI18nKey.ValueColumn });
const applyButton = () => screen.getByRole('button', { name: ButtonsI18nKey.Apply });

describe('EnumValuesPanel', () => {
  test('opens with one empty entry, the ordering note and Apply disabled', async () => {
    await renderPanel();

    expect(entries()).toHaveLength(1);
    expect(entries()[0]).toHaveValue('');
    expect(screen.getByText(AnalyticsTablesI18nKey.EnumValuesOrderHint)).toBeInTheDocument();
    expect(applyButton()).toBeDisabled();
  });

  test('opens with the values the row already has, in order', async () => {
    await renderPanel(['low', 'high']);

    expect(entries().map((entry) => (entry as HTMLInputElement).value)).toEqual(['low', 'high']);
    expect(applyButton()).toBeEnabled();
  });

  test('Apply hands back the authored list in order', async () => {
    const { user, onApply } = await renderPanel();

    await user.type(entries()[0], 'low');
    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.EnumValuesAdd }));
    await user.type(entries()[1], 'high');
    await user.click(applyButton());

    expect(onApply).toHaveBeenCalledWith(['low', 'high']);
  });

  test('a blank entry carries the blank message and blocks Apply', async () => {
    await renderPanel(['low']);

    expect(screen.queryByText(AnalyticsTablesI18nKey.EnumValueBlank)).toBeNull();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: AnalyticsTablesI18nKey.EnumValuesAdd }));

    expect(screen.getByText(AnalyticsTablesI18nKey.EnumValueBlank)).toBeInTheDocument();
    expect(applyButton()).toBeDisabled();
  });

  test('an entry over 64 characters blocks Apply, and 64 characters does not', async () => {
    const { user } = await renderPanel(['x'.repeat(64)]);
    expect(applyButton()).toBeEnabled();

    await user.type(entries()[0], 'y');

    expect(applyButton()).toBeDisabled();
  });

  test('the last remaining entry cannot be removed, and removing another drops it', async () => {
    const { user, onApply } = await renderPanel(['low', 'high']);
    const removeButtons = () => screen.getAllByRole('button', { name: ButtonsI18nKey.Delete });
    expect(removeButtons()).toHaveLength(2);

    await user.click(removeButtons()[0]);

    expect(removeButtons()[0]).toBeDisabled();
    await user.click(applyButton());
    expect(onApply).toHaveBeenCalledWith(['high']);
  });

  test('Alt with the arrow keys moves an entry and announces it', async () => {
    const { user, onApply } = await renderPanel(['low', 'high']);

    screen.getAllByRole('button', { name: AnalyticsTablesI18nKey.ReorderValue })[0].focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await user.click(applyButton());

    expect(screen.getByText(AnalyticsTablesI18nKey.ValueMoved)).toBeInTheDocument();
    expect(onApply).toHaveBeenCalledWith(['high', 'low']);
  });

  test('Cancel and Escape close the panel without applying', async () => {
    const { user, onApply, onClose } = await renderPanel(['low']);

    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Cancel }));
    expect(onClose).toHaveBeenCalledOnce();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onApply).not.toHaveBeenCalled();
  });
});
