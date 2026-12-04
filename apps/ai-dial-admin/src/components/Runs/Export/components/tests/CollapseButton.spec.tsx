import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import CollapseButton from '@/src/components/Runs/Export/components/CollapseButton';

describe('CollapseButton', () => {
  test('is named by the section it toggles', () => {
    render(<CollapseButton isCollapsed={false} label="Metrics" onToggle={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Metrics' })).toBeInTheDocument();
  });

  test('calls onToggle when clicked', async () => {
    const onToggle = vi.fn();
    render(<CollapseButton isCollapsed={false} label="Metrics" onToggle={onToggle} />);
    await userEvent.click(screen.getByRole('button', { name: 'Metrics' }));
    expect(onToggle).toHaveBeenCalledOnce();
  });

  test('reports the collapsed state', () => {
    render(<CollapseButton isCollapsed={true} label="Metrics" onToggle={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Metrics' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('reports the expanded state', () => {
    render(<CollapseButton isCollapsed={false} label="Metrics" onToggle={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Metrics' })).toHaveAttribute('aria-expanded', 'true');
  });
});
