import { notificationMock } from '@/test-mocks/notification';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import CodeSnippet from '@/src/components/Common/CodeSnippet/CodeSnippet';
import { ButtonsI18nKey } from '@/src/constants/i18n';

const SCRIPT = 'import json\n\nROW = {\n    "score": "94.25",\n}';

describe('Common components :: CodeSnippet', () => {
  test('renders its title and value verbatim, preserving the whitespace of the snippet', () => {
    render(<CodeSnippet title="Python" value={SCRIPT} />);

    expect(screen.getByText('Python')).toBeInTheDocument();
    expect(document.querySelector('pre')?.textContent).toBe(SCRIPT);
  });

  test('copies the exact snippet text and announces it', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<CodeSnippet title="Shell" value={SCRIPT} />);

    await user.click(screen.getByRole('button', { name: `${ButtonsI18nKey.Copy} Shell` }));

    expect(writeText).toHaveBeenCalledWith(SCRIPT);
    expect(notificationMock.showNotification).toHaveBeenCalledOnce();
  });

  test('names the copy action after the value label when several blocks share a title', () => {
    render(<CodeSnippet title="Shell" valueLabel="Read data, cURL, Shell" value={SCRIPT} />);

    expect(screen.getByRole('button', { name: `${ButtonsI18nKey.Copy} Read data, cURL, Shell` })).toBeInTheDocument();
  });

  test('scrolls a long line rather than wrapping it, so a statement stays on one line', () => {
    render(<CodeSnippet title="Shell" value={SCRIPT} />);

    expect(document.querySelector('pre')).toHaveClass('overflow-x-auto');
  });
});
