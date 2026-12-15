import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import ResourceInfoHeader from '@/src/components/Assets/Resources/ResourceInfoHeader';
import { DETAIL_VIEW_SCROLL_CLASS_NAME } from '@/src/constants/main-layout';

describe('ResourceInfoHeader', () => {
  test('places resource metadata inside the detail-scoped section', () => {
    render(
      <div className={DETAIL_VIEW_SCROLL_CLASS_NAME}>
        <ResourceInfoHeader entity={{ _metadata: { author: 'author@example.com' } }} />
      </div>,
    );

    const metadata = screen.getByText('author@example.com').closest('.detail-metadata');
    expect(metadata?.closest('.bg-layer-raised-subtle')).toHaveClass(
      '[&_.detail-metadata]:p-6',
      '[&_.detail-metadata]:border-b-2',
      '[&_.detail-metadata]:border-quaternary',
    );
  });

  test('retains its existing section styling outside a detail surface', () => {
    render(<ResourceInfoHeader entity={{ _metadata: { author: 'author@example.com' } }} />);

    const metadata = screen.getByText('author@example.com').closest('.detail-metadata');
    expect(metadata).toHaveClass('pb-8', 'border-tertiary');
    expect(metadata?.closest('.bg-layer-raised-subtle')).toBeNull();
  });
});
