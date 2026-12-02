import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { ErrorI18nKey } from '@/src/constants/i18n';
import Accordion from './Accordion';

const title = 'My accordion';

describe('Accordion', () => {
  test('renders a collapsed toggle named by its title by default', () => {
    render(
      <Accordion title={title}>
        <div>Child content</div>
      </Accordion>,
    );

    expect(screen.getByRole('button', { name: title })).toHaveAttribute('aria-expanded', 'false');
  });

  test('starts expanded when collapsed is false', () => {
    render(
      <Accordion title={title} collapsed={false}>
        <div>Child content</div>
      </Accordion>,
    );

    expect(screen.getByRole('button', { name: title })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('region', { name: title })).toHaveTextContent('Child content');
  });

  test('toggles on click and reports the collapsed state', async () => {
    const user = userEvent.setup();
    const onCollapsedChange = vi.fn();
    render(
      <Accordion title={title} onCollapsedChange={onCollapsedChange}>
        <div>Child content</div>
      </Accordion>,
    );

    const toggle = screen.getByRole('button', { name: title });
    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
  });

  test('renders a static header with visible content when not collapsible', () => {
    render(
      <Accordion title={title} collapsible={false}>
        <div>Child content</div>
      </Accordion>,
    );

    expect(screen.queryByRole('button', { name: title })).toBeNull();
    expect(screen.getByText(title)).toBeInTheDocument();
    expect(screen.getByText('Child content')).toBeVisible();
  });

  test('renders the description under the title', () => {
    render(<Accordion title={title} description="What this section is for" />);

    expect(screen.getByText('What this section is for')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: title })).toBeInTheDocument();
  });

  test('adds the error to the toggle name when the error indicator is on', () => {
    render(<Accordion title={title} errorIndicator />);

    expect(screen.getByRole('button', { name: `${title}, ${ErrorI18nKey.Error}` })).toBeInTheDocument();
  });

  test('renders action buttons beside the toggle rather than inside it', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<Accordion title={title} actionButtons={<button onClick={onAction}>Action</button>} />);

    const toggle = screen.getByRole('button', { name: title });
    expect(within(toggle).queryByRole('button', { name: 'Action' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Action' }));

    expect(onAction).toHaveBeenCalledOnce();
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  test('fills the remaining height only while expanded when shouldFillHeight is set', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <Accordion title={title} shouldFillHeight>
        <div>Child content</div>
      </Accordion>,
    );

    const section = container.firstElementChild;
    expect(section).not.toHaveClass('flex-1');

    await user.click(screen.getByRole('button', { name: title }));

    expect(section).toHaveClass('flex-1');
    expect(screen.getByRole('region', { name: title })).toHaveClass('h-full');
  });

  test('keeps its own height when shouldFillHeight is not set', () => {
    const { container } = render(
      <Accordion title={title} collapsed={false}>
        <div>Child content</div>
      </Accordion>,
    );

    expect(container.firstElementChild).not.toHaveClass('flex-1');
    expect(screen.getByRole('region', { name: title })).not.toHaveClass('h-full');
  });
});
