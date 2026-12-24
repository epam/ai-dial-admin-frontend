import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import FileManager from '@/src/components/Common/FileManager/FileManager';
import { AssetsFolderContextReader } from '@/src/context/assets/AssetsFolderContext';
import { ApplicationRoute } from '@/src/types/routes';

describe('FileManager listing layout', () => {
  test('separates the tree from the content with a border only', () => {
    const context = { files: [], fetchFiles: vi.fn() } as unknown as AssetsFolderContextReader;
    render(
      <FileManager view={ApplicationRoute.AssetsApplications} columnDefs={[]} getContext={() => context} isListing />,
    );

    const tree = screen.getByRole('complementary', { name: 'File Manager Tree Navigation' });
    expect(tree).toHaveClass('border-r', 'border-tertiary', 'bg-transparent', 'shadow-none');
    expect(tree).not.toHaveClass('bg-layer-raised-subtle');
    expect(tree).not.toHaveClass('shadow-md');
    expect(tree.parentElement).toHaveClass('gap-0');
    expect(tree.nextElementSibling).not.toHaveClass('bg-layer-raised-subtle');
    expect(tree.nextElementSibling).not.toHaveClass('shadow-md');
    const grid = screen.getByRole('region', { name: 'File Manager Grid View' });
    expect(grid).toHaveClass('rounded-none', 'shadow-none');
    expect(grid).not.toHaveClass('rounded-xl');
    expect(grid).not.toHaveClass('shadow-sm');
  });
});
