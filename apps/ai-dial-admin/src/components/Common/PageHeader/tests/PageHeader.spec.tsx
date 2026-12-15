import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import PageHeader from '@/src/components/Common/PageHeader/PageHeader';

describe('PageHeader', () => {
  test('renders one level-one title with the agreed header dimensions', () => {
    render(<PageHeader title="Applications" />);

    const title = screen.getByRole('heading', { level: 1, name: 'Applications' });
    expect(title).toHaveClass('dial-h1-text');
    expect(title.closest('header')).toHaveClass('h-16', 'px-6', 'items-center');
  });

  test('places desktop Help after page actions', () => {
    render(
      <PageHeader
        title="Applications"
        help={
          <div className="hidden lg:flex">
            <button>Help</button>
          </div>
        }
      >
        <button>Create</button>
      </PageHeader>,
    );

    const buttons = screen.getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual(['Create', 'Help']);
    expect(screen.getByRole('button', { name: 'Help' }).parentElement).toHaveClass('hidden', 'lg:flex');
    expect(screen.getByRole('button', { name: 'Create' }).parentElement).toHaveClass(
      'h-10',
      'items-center',
      'shrink-0',
    );
    expect(screen.getByRole('button', { name: 'Create' }).parentElement).not.toHaveClass('overflow-x-auto');
  });
});
