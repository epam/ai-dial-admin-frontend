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
});
