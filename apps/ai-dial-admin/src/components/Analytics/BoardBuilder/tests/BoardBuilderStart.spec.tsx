import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import BoardBuilderStart from '@/src/components/Analytics/BoardBuilder/Start/BoardBuilderStart';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';

describe('BoardBuilderStart', () => {
  const renderStart = (isDisabled = false) => {
    const onStart = vi.fn();
    render(<BoardBuilderStart isDisabled={isDisabled} onStart={onStart} />);
    return onStart;
  };

  test('asks what the board should answer and keeps Start unavailable while the question is blank', () => {
    renderStart();

    expect(screen.getByRole('heading', { name: BoardBuilderI18nKey.StartTitle })).toBeTruthy();
    expect(screen.getByRole('button', { name: BoardBuilderI18nKey.Start })).toBeDisabled();
  });

  test('fills the question from an example and starts with it', async () => {
    const user = userEvent.setup();
    const onStart = renderStart();

    await user.click(screen.getByRole('button', { name: BoardBuilderI18nKey.ExampleTokens }));
    expect(screen.getByRole('textbox', { name: BoardBuilderI18nKey.Question })).toHaveValue(
      BoardBuilderI18nKey.ExampleTokens,
    );
    await user.click(screen.getByRole('button', { name: BoardBuilderI18nKey.Start }));

    expect(onStart).toHaveBeenCalledWith(BoardBuilderI18nKey.ExampleTokens);
  });

  test('starts with a typed question', async () => {
    const user = userEvent.setup();
    const onStart = renderStart();

    await user.type(screen.getByRole('textbox', { name: BoardBuilderI18nKey.Question }), 'Why did costs go up?');
    await user.click(screen.getByRole('button', { name: BoardBuilderI18nKey.Start }));

    expect(onStart).toHaveBeenCalledWith('Why did costs go up?');
  });

  test('starts on Enter and keeps a line break on Shift+Enter', async () => {
    const user = userEvent.setup();
    const onStart = renderStart();

    await user.type(
      screen.getByRole('textbox', { name: BoardBuilderI18nKey.Question }),
      'Why{Shift>}{Enter}{/Shift}costs{Enter}',
    );

    expect(onStart).toHaveBeenCalledOnce();
    expect(onStart).toHaveBeenCalledWith('Why\ncosts');
  });

  test('blocks Start while a phase runs', () => {
    renderStart(true);

    expect(screen.getByRole('button', { name: BoardBuilderI18nKey.Start })).toBeDisabled();
  });
});
