import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import DetailPage from '@/src/components/Common/PageTemplates/DetailPage';

describe('Common :: DetailPage', () => {
  test('shows the header above the content', () => {
    render(
      <DetailPage header={<header>breadcrumbs</header>}>
        <p>content</p>
      </DetailPage>,
    );

    const header = screen.getByText('breadcrumbs');

    expect(header.compareDocumentPosition(screen.getByText('content'))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test('keeps the side panel and the modals out of the scrollable body', () => {
    render(
      <DetailPage header={null} aside={<aside>panel</aside>} modals={<div role="dialog" />} bodyClassName="body">
        <p>content</p>
      </DetailPage>,
    );

    const body = screen.getByText('content').parentElement;

    expect(body).toHaveClass('body');
    expect(body).not.toContainElement(screen.getByRole('complementary'));
    expect(body).not.toContainElement(screen.getByRole('dialog'));
  });
});
