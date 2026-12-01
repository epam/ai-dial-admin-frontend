import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getApplicationPluginOptions } from '@/src/app/[lang]/assets-applications/actions';
import { EntitiesI18nKey } from '@/src/constants/i18n';
import type { PluginOptions } from '@/src/server/config-entities/read-plugin-options';

import { AssetTabsI18nKey } from '@/src/constants/i18n';
import { AssetsFolderContextReader } from '@/src/context/assets/AssetsFolderContext';
import { AssetSource } from '@/src/models/dial/asset-source';
import { ApplicationRoute } from '@/src/types/routes';
import CreateSeededAsset from '../CreateSeededAsset';

vi.mock('@/src/app/[lang]/assets-applications/actions', () => ({ getApplicationPluginOptions: vi.fn() }));

vi.mock('../CreateAsset', () => ({
  default: ({ topSlot, initialValues }: { topSlot: React.ReactNode; initialValues?: { name?: string } }) => (
    <div>
      <span>public-form:{initialValues?.name}</span>
      {topSlot}
    </div>
  ),
}));

vi.mock('@/src/components/Assets/Platform/CreatePlatformEntity', () => ({
  default: ({
    topSlot,
    names,
    initialValues,
    plugins,
  }: {
    topSlot: React.ReactNode;
    names: string[];
    initialValues?: { name?: string };
    plugins?: PluginOptions;
  }) => (
    <div>
      <span>platform-form:{initialValues?.name}</span>
      <span>names:{names.join(',')}</span>
      <span>plugins:{plugins?.options.join(',')}</span>
      {plugins?.error && <span role="status">{plugins.error}</span>}
      {topSlot}
    </div>
  ),
}));

const renderSeeded = (defaultDestination?: AssetSource.Public | AssetSource.Platform) =>
  render(
    <CreateSeededAsset
      view={ApplicationRoute.AssetsApplications}
      isOpen
      context={() => ({}) as AssetsFolderContextReader}
      initialValues={{ name: 'seed' }}
      platformNames={['taken']}
      defaultDestination={defaultDestination}
      onClose={vi.fn()}
    />,
  );

describe('CreateSeededAsset', () => {
  beforeEach(() => {
    vi.mocked(getApplicationPluginOptions).mockResolvedValue({
      options: ['app', 'translator'],
    });
  });

  test('loads plugin options only for the platform application destination', async () => {
    const user = userEvent.setup();
    renderSeeded();
    expect(getApplicationPluginOptions).not.toHaveBeenCalled();
    await user.click(screen.getByRole('tab', { name: AssetTabsI18nKey.Platform }));
    expect(await screen.findByText('plugins:app,translator')).toBeInTheDocument();
    expect(getApplicationPluginOptions).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('tab', { name: AssetTabsI18nKey.Public }));
    expect(screen.getByText('public-form:seed')).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: AssetTabsI18nKey.Platform }));
    expect(screen.getByText('plugins:app,translator')).toBeInTheDocument();
    expect(getApplicationPluginOptions).toHaveBeenCalledOnce();
  });

  test('does not load application plugin options for a platform toolset', () => {
    render(
      <CreateSeededAsset
        view={ApplicationRoute.AssetsToolsets}
        isOpen
        context={() => ({}) as AssetsFolderContextReader}
        defaultDestination={AssetSource.Platform}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText('platform-form:')).toBeInTheDocument();
    expect(getApplicationPluginOptions).not.toHaveBeenCalled();
  });

  test('reports a rejected option request without removing the platform form', async () => {
    vi.mocked(getApplicationPluginOptions).mockRejectedValue(new Error('unavailable'));
    renderSeeded(AssetSource.Platform);
    expect(await screen.findByRole('status')).toHaveTextContent(EntitiesI18nKey.OptionListUnavailable);
    expect(screen.getByText('platform-form:seed')).toBeInTheDocument();
  });

  test('shows partial option warnings with the surviving choices', async () => {
    vi.mocked(getApplicationPluginOptions).mockResolvedValue({
      options: ['app'],
      error: EntitiesI18nKey.OptionListPartial,
    });
    renderSeeded(AssetSource.Platform);
    expect(await screen.findByText('plugins:app')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(EntitiesI18nKey.OptionListPartial);
  });
  test('opens on the Public form by default and passes the seed through', () => {
    renderSeeded();

    expect(screen.getByText('public-form:seed')).toBeInTheDocument();
    expect(screen.queryByText('platform-form:seed')).not.toBeInTheDocument();
  });

  test('opens on the Platform form when that is the default destination', () => {
    renderSeeded(AssetSource.Platform);

    expect(screen.getByText('platform-form:seed')).toBeInTheDocument();
    expect(screen.getByText('names:taken')).toBeInTheDocument();
  });

  test('offers both destinations as tabs', () => {
    renderSeeded();

    expect(screen.getByRole('tablist', { name: AssetTabsI18nKey.Destination })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: AssetTabsI18nKey.Public })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: AssetTabsI18nKey.Platform })).toBeInTheDocument();
  });

  test('switches between the Public and Platform forms through the destination tabs', async () => {
    const user = userEvent.setup();
    renderSeeded();

    await user.click(screen.getByRole('tab', { name: AssetTabsI18nKey.Platform }));
    expect(screen.getByText('platform-form:seed')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: AssetTabsI18nKey.Public }));
    expect(screen.getByText('public-form:seed')).toBeInTheDocument();
  });
});
