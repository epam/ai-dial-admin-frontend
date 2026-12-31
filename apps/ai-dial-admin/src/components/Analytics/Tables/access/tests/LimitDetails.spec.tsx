import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';

import LimitDetails from '@/src/components/Analytics/Tables/access/LimitDetails';

describe('LimitDetails', () => {
  test('is reachable by keyboard without presenting itself as a button', async () => {
    const user = userEvent.setup();
    render(<LimitDetails label="2 conditions" details="region = 'EU'" />);

    await user.tab();

    expect(screen.getByText('2 conditions')).toHaveFocus();
    expect(screen.queryByRole('button')).toBeNull();
    expect(await screen.findByRole('tooltip')).toHaveTextContent("region = 'EU'");
    expect(screen.getByText('2 conditions')).toHaveAccessibleDescription("region = 'EU'");
  });
});
