import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';

import PropertiesTabContent from '@/src/components/EntityTabs/PropertiesTabContent';
import { DETAIL_VIEW_SCROLL_CLASS_NAME } from '@/src/constants/main-layout';
import { ApplicationRoute } from '@/src/types/routes';

describe('PropertiesTabContent', () => {
  test('keeps metadata and detail content in separate sections inside the detail surface', () => {
    render(
      <div className={DETAIL_VIEW_SCROLL_CLASS_NAME}>
        <PropertiesTabContent entity={{}} view={ApplicationRoute.Models} headerPrefix={<span>Metadata</span>}>
          <span>Properties</span>
        </PropertiesTabContent>
      </div>,
    );

    const metadata = screen.getByText('Metadata').closest('.detail-metadata');
    const body = screen.getByText('Properties').closest('.detail-body');
    expect(metadata).toBeTruthy();
    expect(body).toBeTruthy();
    expect(metadata?.parentElement).toBe(body?.parentElement);
    expect(metadata?.closest('.bg-layer-raised-subtle')).toHaveClass(
      '[&_.detail-metadata]:p-6',
      '[&_.detail-metadata]:border-b-2',
      '[&_.detail-metadata]:border-quaternary',
      '[&_.detail-body]:p-6',
    );
  });

  test('does not apply detail-surface styles when embedded elsewhere', () => {
    render(
      <PropertiesTabContent entity={{}} view={ApplicationRoute.Models} headerPrefix={<span>Metadata</span>}>
        <span>Properties</span>
      </PropertiesTabContent>,
    );

    expect(screen.getByText('Metadata').closest('.bg-layer-raised-subtle')).toBeNull();
    expect(screen.getByText('Properties').closest('.detail-body')).toHaveClass('pt-8');
  });
});
