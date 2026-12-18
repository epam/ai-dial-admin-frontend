import { MenuGroupConfiguration } from '@/src/components/Menu/menu-configuration';
import { MenuI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';
import { describe, expect, test } from 'vitest';
import { getHomeShortcuts } from './get-home-shortcuts';

const group = (key: MenuI18nKey, items: MenuGroupConfiguration['items']): MenuGroupConfiguration => ({
  key,
  descriptionKey: key,
  items,
});

describe('getHomeShortcuts', () => {
  test('prefers the configured group and route over a duplicate label', () => {
    const groups = [
      group(MenuI18nKey.Entities, [{ key: MenuI18nKey.Applications, href: ApplicationRoute.Applications }]),
      group(MenuI18nKey.AiGateway, [{ key: MenuI18nKey.Applications, href: ApplicationRoute.AssetsApplications }]),
    ];

    expect(getHomeShortcuts(groups)).toEqual([
      { key: 'applications', item: { key: MenuI18nKey.Applications, href: ApplicationRoute.AssetsApplications } },
    ]);
  });

  test('falls back only to a matching permitted route and omits unavailable shortcuts', () => {
    const groups = [
      group(MenuI18nKey.Entities, [{ key: MenuI18nKey.Applications, href: ApplicationRoute.Applications }]),
      group(MenuI18nKey.Artifacts, [{ key: MenuI18nKey.Models, href: ApplicationRoute.PlatformModels }]),
    ];

    expect(getHomeShortcuts(groups)).toEqual([
      { key: 'applications', item: { key: MenuI18nKey.Applications, href: ApplicationRoute.Applications } },
    ]);
    expect(getHomeShortcuts([])).toEqual([]);
  });

  test('returns available shortcuts in a stable order', () => {
    const groups = [
      group(MenuI18nKey.Analytics, [{ key: MenuI18nKey.Queries, href: ApplicationRoute.AnalyticsQueries }]),
      group(MenuI18nKey.AccessManagement, [{ key: MenuI18nKey.Roles, href: ApplicationRoute.Roles }]),
      group(MenuI18nKey.AiGateway, [{ key: MenuI18nKey.PlatformModels, href: ApplicationRoute.PlatformModels }]),
    ];

    expect(getHomeShortcuts(groups).map((shortcut) => shortcut.key)).toEqual(['models', 'access', 'analytics']);
  });

  test('uses legacy models and governance roles only when those routes are available', () => {
    const groups = [
      group(MenuI18nKey.Entities, [{ key: MenuI18nKey.Models, href: ApplicationRoute.Models }]),
      group(MenuI18nKey.Governance, [{ key: MenuI18nKey.PlatformRoles, href: ApplicationRoute.PlatformRoles }]),
      group(MenuI18nKey.Analytics, [
        { key: MenuI18nKey.Dashboard, href: ApplicationRoute.Dashboard },
        { key: MenuI18nKey.Queries, href: ApplicationRoute.AnalyticsQueries },
      ]),
    ];

    expect(getHomeShortcuts(groups).map(({ item }) => item.href)).toEqual([
      ApplicationRoute.Models,
      ApplicationRoute.PlatformRoles,
      ApplicationRoute.Dashboard,
    ]);
  });
});
