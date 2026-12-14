import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import FileManager from '@/src/components/Common/FileManager/FileManager';
import { AssetsFolderContextReader } from '@/src/context/assets/AssetsFolderContext';
import { ApplicationRoute } from '@/src/types/routes';

describe('FileManager listing layout', () => {
  test('keeps the pane gap and shadows outside clipping containers', () => {
    const context = { files: [], fetchFiles: vi.fn() } as unknown as AssetsFolderContextReader;
    render(
      <FileManager view={ApplicationRoute.AssetsApplications} columnDefs={[]} getContext={() => context} isListing />,
    );

    const tree = screen.getByRole('complementary', { name: 'File Manager Tree Navigation' });
    const split = tree.parentElement;
    expect(tree).toHaveClass('rounded-tl-xl', 'bg-layer-raised-subtle', 'shadow-md');
    expect(split).toHaveClass('gap-px', 'overflow-visible');
    expect(split).not.toHaveClass('overflow-hidden');
    expect(split?.parentElement).toHaveClass('overflow-visible');
    expect(tree.nextElementSibling).toHaveClass('bg-layer-raised-subtle', 'shadow-md');
    expect(tree.nextElementSibling).not.toHaveClass('rounded-tl-xl');
    const grid = screen.getByRole('region', { name: 'File Manager Grid View' });
    expect(grid).toHaveClass('rounded-none', 'shadow-none');
    expect(grid).not.toHaveClass('rounded-xl');
    expect(grid).not.toHaveClass('shadow-sm');
  });
});
