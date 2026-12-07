import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import BoardBuilderError from '@/src/components/Analytics/BoardBuilder/BoardBuilderError';
import { BoardBuilderI18nKey } from '@/src/constants/i18n';
import { BoardBuilderErrorCode, BoardCheckRule } from '@/src/models/analytics/board-builder';

const ERROR = {
  code: BoardBuilderErrorCode.PhaseFailed,
  reasons: [{ target: 'widget:1', rule: BoardCheckRule.Coherence, detail: 'The widget is off topic.' }],
};

describe('BoardBuilderError', () => {
  test('shows the failure reasons and retries', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<BoardBuilderError error={ERROR} onRetry={onRetry} />);

    expect(screen.getByRole('alert')).toHaveTextContent('The widget is off topic.');
    await user.click(screen.getByRole('button', { name: BoardBuilderI18nKey.Retry }));

    expect(onRetry).toHaveBeenCalledOnce();
  });
});
