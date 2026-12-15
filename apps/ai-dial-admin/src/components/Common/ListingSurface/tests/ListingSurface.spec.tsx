import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import ListingSurface from '@/src/components/Common/ListingSurface/ListingSurface';

describe('ListingSurface', () => {
  test('renders the raised surface with its top-left radius and shadow', () => {
    render(
      <ListingSurface>
        <span>Listing content</span>
      </ListingSurface>,
    );

    expect(screen.getByText('Listing content').parentElement).toHaveClass(
      'bg-layer-raised-subtle',
      'shadow-md',
      'rounded-tl-xl',
    );
  });

  test('leaves the background and shadow to split file-manager panes', () => {
    render(
      <ListingSurface isSplit>
        <span>File manager</span>
      </ListingSurface>,
    );

    const surface = screen.getByText('File manager').parentElement;
    expect(surface).not.toHaveClass('bg-layer-raised-subtle');
    expect(surface).not.toHaveClass('shadow-md');
    expect(surface).not.toHaveClass('rounded-tl-xl');
  });
});
