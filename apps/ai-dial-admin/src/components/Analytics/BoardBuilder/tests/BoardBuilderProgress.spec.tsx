import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import BoardBuilderProgress from '@/src/components/Analytics/BoardBuilder/BoardBuilderProgress';
import { ButtonsI18nKey } from '@/src/constants/i18n';

describe('BoardBuilderProgress', () => {
  test('announces the current stage above the spinner and stops on request', async () => {
    const user = userEvent.setup();
    const onStop = vi.fn();
    render(<BoardBuilderProgress label="Checking the data" onStop={onStop} />);

    expect(screen.getByText('Checking the data')).toHaveAttribute('aria-live', 'polite');
    await user.click(screen.getByRole('button', { name: ButtonsI18nKey.Stop }));

    expect(onStop).toHaveBeenCalledOnce();
  });

  test('offers no Stop when nothing can be stopped', () => {
    render(<BoardBuilderProgress label="Loading the board" />);

    expect(screen.queryByRole('button', { name: ButtonsI18nKey.Stop })).toBeNull();
  });
});
