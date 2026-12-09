import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { DialRouterResource } from '@/src/models/dial/resource';
import { RouterMode } from '@/src/models/dial/router';
import { LinkTargetOptions, ResourceAccess, ResourceDependency } from '@/src/models/dial/resource-dependency';
import RouterResourceDependencies from '../ResourceDependencies';

interface CapturedLinksProps {
  dependencies?: ResourceDependency[];
  targetOptions?: LinkTargetOptions;
  getHint?: (link: ResourceDependency) => string | undefined;
  onChange: (dependencies?: ResourceDependency[]) => void;
}

let captured: CapturedLinksProps | undefined;

vi.mock('@/src/components/Assets/Entities/Apps/ResourceDependencies/DelegatedLinks', () => ({
  default: (props: CapturedLinksProps) => {
    captured = props;
    return <button onClick={() => props.onChange(undefined)}>clear links</button>;
  },
}));

const link = (url: string): ResourceDependency => ({
  kind: 'dial.resourceLink',
  link_id: 'l',
  target: { url },
  access: [ResourceAccess.Read],
  delegate: true,
});

describe('RouterResourceDependencies', () => {
  const onChange = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    captured = undefined;
  });

  const renderTab = (router: Partial<DialRouterResource> = {}, linkTargets?: LinkTargetOptions) =>
    render(
      <RouterResourceDependencies
        router={{ name: 'r', ...router } as DialRouterResource}
        linkTargets={linkTargets}
        onChange={onChange}
      />,
    );

  test('shows the trust caption and hands the router’s links and the target options to the links section', () => {
    const resourceDependencies = [link('models/platform/m')];
    const linkTargets = { options: {}, unavailable: [] } as never;

    renderTab({ resourceDependencies }, linkTargets);

    expect(screen.getByText(ResourceDependenciesI18nKey.RouterTrustCaption)).toBeTruthy();
    expect(captured?.dependencies).toBe(resourceDependencies);
    expect(captured?.targetOptions).toBe(linkTargets);
  });

  test('shows no Requests switcher and no admin consent block', () => {
    renderTab();

    expect(screen.queryByRole('radiogroup')).toBeNull();
    expect(screen.queryByText(ResourceDependenciesI18nKey.AdminConsent)).toBeNull();
  });

  test('writes a link change into the router’s own resourceDependencies field', async () => {
    renderTab({ resourceDependencies: [link('models/platform/m')], mode: RouterMode.Proxy });

    await userEvent.setup().click(screen.getByRole('button', { name: 'clear links' }));

    expect(onChange).toHaveBeenCalledWith({
      name: 'r',
      mode: RouterMode.Proxy,
      resourceDependencies: undefined,
    });
  });

  test('hints that Core ignores a link to a router while the router is in decision mode', () => {
    renderTab({ mode: RouterMode.Decision });

    expect(captured?.getHint?.(link('routers/platform/other'))).toBe(
      ResourceDependenciesI18nKey.RouterLinkIgnoredInDecision,
    );
    expect(captured?.getHint?.(link('models/platform/m'))).toBeUndefined();
  });

  test('gives no hint in proxy mode, where a link to a router is honoured', () => {
    renderTab({ mode: RouterMode.Proxy });

    expect(captured?.getHint?.(link('routers/platform/other'))).toBeUndefined();
  });

  test('treats a router with no mode as proxy', () => {
    renderTab();

    expect(captured?.getHint?.(link('routers/platform/other'))).toBeUndefined();
  });
});
