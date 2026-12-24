import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import ResourceInfoHeader from '@/src/components/Assets/Resources/ResourceInfoHeader';
import DetailPage from '@/src/components/Common/PageTemplates/DetailPage';

describe('ResourceInfoHeader', () => {
  test('places resource metadata inside the detail-scoped section', () => {
    render(
      <DetailPage header={null}>
        <ResourceInfoHeader entity={{ _metadata: { author: 'author@example.com' } }} />
      </DetailPage>,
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
