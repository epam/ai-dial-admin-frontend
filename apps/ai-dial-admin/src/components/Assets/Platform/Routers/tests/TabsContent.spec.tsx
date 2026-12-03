import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';

import { DialRouterResource } from '@/src/models/dial/resource';
import { LinkTargetOptions } from '@/src/models/dial/resource-dependency';
import { EntityViewTab } from '@/src/utils/tabs/utils';
import TabsContent from '../TabsContent';

let capturedDependenciesProps: { router?: unknown; linkTargets?: unknown; onChange?: unknown } | undefined;

vi.mock('@/src/components/Assets/Platform/Routers/ResourceDependencies', () => ({
  default: (props: typeof capturedDependenciesProps) => {
    capturedDependenciesProps = props;
    return <section aria-label="router-resource-dependencies" />;
  },
}));
vi.mock('@/src/components/Assets/Platform/Routers/Properties', () => ({
  default: () => <section aria-label="properties" />,
}));
vi.mock('@/src/components/CatalogProperties/use-catalog-properties', () => ({
  useCatalogProperties: () => ({}),
}));

describe('Router TabsContent', () => {
  const router = { name: 'r' } as DialRouterResource;
  const onChange = vi.fn();

  test('renders the router’s Resource Dependencies tab with the router, the target options and the change handler', () => {
    const linkTargets = { options: {}, unavailable: [] } as unknown as LinkTargetOptions;

    render(
      <TabsContent
        activeTab={EntityViewTab.ResourceDependencies}
        selectedRouter={router}
        roles={[]}
        linkTargets={linkTargets}
        onChange={onChange}
      />,
    );

    expect(screen.getByLabelText('router-resource-dependencies')).toBeTruthy();
    expect(capturedDependenciesProps?.router).toBe(router);
    expect(capturedDependenciesProps?.linkTargets).toBe(linkTargets);
    expect(capturedDependenciesProps?.onChange).toBe(onChange);
  });

  test('renders it on no other tab', () => {
    render(<TabsContent activeTab={EntityViewTab.Properties} selectedRouter={router} roles={[]} onChange={onChange} />);

    expect(screen.queryByLabelText('router-resource-dependencies')).toBeNull();
    expect(screen.getByLabelText('properties')).toBeTruthy();
  });
});
