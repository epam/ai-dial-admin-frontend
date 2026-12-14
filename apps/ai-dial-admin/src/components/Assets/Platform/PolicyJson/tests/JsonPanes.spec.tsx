import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import JsonPanes from '@/src/components/Assets/Platform/PolicyJson/JsonPanes';

describe('JsonPanes', () => {
  test('shows each record in its own labelled pane', () => {
    render(
      <JsonPanes startTitle="Key" start={<div>key-editor</div>} endTitle="Policy" end={<div>policy-editor</div>} />,
    );

    expect(screen.getByRole('region', { name: 'Key' }).textContent).toContain('key-editor');
    expect(screen.getByRole('region', { name: 'Policy' }).textContent).toContain('policy-editor');
    expect(screen.getByRole('region', { name: 'Key' }).parentElement).toHaveClass('detail-page-json-editor');
  });

  test('gives the whole width to the only pane', () => {
    const { container } = render(<JsonPanes startTitle="Key" start={<div>key-editor</div>} />);

    expect(screen.queryByRole('region', { name: 'Policy' })).toBeNull();
    expect(container.firstElementChild?.className).toContain('grid-cols-1');
  });
});
