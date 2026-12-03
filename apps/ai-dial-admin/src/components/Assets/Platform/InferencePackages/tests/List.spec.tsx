import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { ApplicationRoute } from '@/src/types/routes';
import InferencePackagesList from '../List';

vi.mock('@/src/components/Assets/TabbedAssetList/TabbedAssetList', () => ({
  default: ({ view }: { view: string }) => <div>base-asset-list:{view}</div>,
}));

describe('InferencePackagesList', () => {
  test('renders TabbedAssetList scoped to the PlatformInferencePackages view', () => {
    render(<InferencePackagesList />);

    expect(screen.getByText(`base-asset-list:${ApplicationRoute.PlatformInferencePackages}`)).toBeTruthy();
  });
});
