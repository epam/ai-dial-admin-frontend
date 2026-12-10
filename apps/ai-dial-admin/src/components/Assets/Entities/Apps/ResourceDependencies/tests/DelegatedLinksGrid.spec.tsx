import { appContextMock } from '@/test-mocks/app-context';
import { render, screen } from '@testing-library/react';
import { ComponentProps } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { ResourceAccess, ResourceDependency } from '@/src/models/dial/resource-dependency';
import DelegatedLinksGrid from '../DelegatedLinksGrid';

const makeLink = (linkId: string, url: string): ResourceDependency => ({
  kind: 'dial.resourceLink',
  link_id: linkId,
  target: { url },
  access: [ResourceAccess.Read],
  required: false,
  delegate: true,
});

describe('DelegatedLinksGrid', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    appContextMock.set({ isReadOnlyAdmin: false });
  });

  const renderGrid = (props?: Partial<ComponentProps<typeof DelegatedLinksGrid>>) =>
    render(
      <DelegatedLinksGrid
        links={[]}
        onAdd={vi.fn()}
        onEdit={vi.fn()}
        onDuplicate={vi.fn()}
        onRemove={vi.fn()}
        {...props}
      />,
    );

  test('shows the short name and the type of a platform link, not the URL prefix', async () => {
    renderGrid({ links: [makeLink('hidden', 'models/platform/hidden-model')] });

    expect(await screen.findByText('hidden-model')).toBeTruthy();
    expect(screen.getByText(ResourceDependenciesI18nKey.TypeModel)).toBeTruthy();
    expect(screen.queryByText('models/platform/hidden-model')).toBeNull();
  });

  test('marks a stored alias as public', async () => {
    renderGrid({ links: [makeLink('team', 'aliases/public/team-alias')] });

    expect(await screen.findByText(`team-alias (${ResourceDependenciesI18nKey.PublicAlias})`)).toBeTruthy();
    expect(screen.getByText(ResourceDependenciesI18nKey.TypeAlias)).toBeTruthy();
  });

  test('shows the raw URL of a link that is not of Core’s form, with no type', async () => {
    renderGrid({ links: [makeLink('odd', 'models/other/x')] });

    expect(await screen.findByText('models/other/x')).toBeTruthy();
    expect(screen.queryByText(ResourceDependenciesI18nKey.TypeModel)).toBeNull();
  });

  test('shows the hint a row needs under its target', async () => {
    renderGrid({
      links: [makeLink('r', 'routers/platform/r1')],
      getHint: () => ResourceDependenciesI18nKey.RouterLinkIgnoredInDecision,
    });

    expect(await screen.findByText(ResourceDependenciesI18nKey.RouterLinkIgnoredInDecision)).toBeTruthy();
  });

  test('shows the count in the header and the empty state when there are no links', async () => {
    renderGrid();

    expect(screen.getByRole('heading', { name: ResourceDependenciesI18nKey.LinksHeader })).toBeTruthy();
    expect(await screen.findByText(ResourceDependenciesI18nKey.NoLinks)).toBeTruthy();
  });

  test('offers Add link, enabled below the limit', () => {
    renderGrid();

    expect(screen.getByRole('button', { name: ResourceDependenciesI18nKey.AddLink })).toBeEnabled();
  });

  test('disables Add link at the limit', () => {
    renderGrid({ isLimitReached: true });

    expect(screen.getByRole('button', { name: ResourceDependenciesI18nKey.AddLink })).toBeDisabled();
  });

  test('shows no Add link and no actions when read-only', async () => {
    renderGrid({ isReadOnly: true, links: [makeLink('hidden', 'models/platform/m')] });

    await screen.findByText('m');
    expect(screen.queryByRole('button', { name: ResourceDependenciesI18nKey.AddLink })).toBeNull();
    expect(screen.queryByRole('columnheader', { name: /edit|duplicate|remove/i })).toBeNull();
  });

  test('shows no Add link to a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    renderGrid();

    expect(screen.queryByRole('button', { name: ResourceDependenciesI18nKey.AddLink })).toBeNull();
  });
});
