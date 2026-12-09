import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test } from 'vitest';

import { RunsI18nKey } from '@/src/constants/i18n';
import CollapsibleSection from '@/src/components/TryOut/components/CollapsibleSection';

describe('CollapsibleSection', () => {
  const title = 'Test Section';
  const childContent = 'Child content';

  test('renders an expanded toggle named by the title with its children by default', () => {
    render(
      <CollapsibleSection title={title}>
        <p>{childContent}</p>
      </CollapsibleSection>,
    );

    expect(screen.getByRole('button', { name: title })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: title })).toHaveTextContent(childContent);
  });

  test('starts collapsed without mounting its children when defaultOpen is false', () => {
    render(
      <CollapsibleSection title={title} defaultOpen={false}>
        <p>{childContent}</p>
      </CollapsibleSection>,
    );

    expect(screen.getByRole('button', { name: title })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(childContent)).not.toBeInTheDocument();
  });

  test('toggles its children on title click', async () => {
    const user = userEvent.setup();
    render(
      <CollapsibleSection title={title}>
        <p>{childContent}</p>
      </CollapsibleSection>,
    );

    const toggle = screen.getByRole('button', { name: title });
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(childContent)).not.toBeInTheDocument();

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(childContent)).toBeInTheDocument();
  });

  test('takes the remaining height while open when growOnOpen is set', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <CollapsibleSection title={title} growOnOpen>
        <p>{childContent}</p>
      </CollapsibleSection>,
    );

    expect(container.firstElementChild).toHaveClass('flex-1');
    expect(screen.getByRole('region', { name: title })).toHaveClass('h-full');

    await user.click(screen.getByRole('button', { name: title }));
    expect(container.firstElementChild).not.toHaveClass('flex-1');
  });

  test('keeps its own height when growOnOpen is not set', () => {
    const { container } = render(
      <CollapsibleSection title={title}>
        <p>{childContent}</p>
      </CollapsibleSection>,
    );

    expect(container.firstElementChild).not.toHaveClass('flex-1');
    expect(container.firstElementChild).toHaveClass('shrink-0');
  });

  test('renders the header icon beside the toggle rather than inside it', () => {
    render(
      <CollapsibleSection title={title} headerIcon={<button type="button">Copy</button>}>
        <p>{childContent}</p>
      </CollapsibleSection>,
    );

    const copy = screen.getByRole('button', { name: 'Copy' });
    expect(screen.getByRole('button', { name: title })).not.toContainElement(copy);
  });

  test('offers a named fullscreen control only when there is full-view content', () => {
    const { rerender } = render(
      <CollapsibleSection title={title}>
        <p>{childContent}</p>
      </CollapsibleSection>,
    );

    expect(screen.queryByRole('button', { name: RunsI18nKey.OpenFullscreen })).toBeNull();

    rerender(
      <CollapsibleSection title={title} fullViewContent="{}">
        <p>{childContent}</p>
      </CollapsibleSection>,
    );

    expect(screen.getByRole('button', { name: RunsI18nKey.OpenFullscreen })).toBeInTheDocument();
  });
});
