import { MenuGroupConfiguration, MenuItem } from '@/src/components/Menu/menu-configuration';
import { MenuI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';

export interface HomeShortcut {
  key: 'models' | 'applications' | 'access' | 'analytics';
  item: MenuItem;
}

const SHORTCUT_CANDIDATES: { key: HomeShortcut['key']; routes: { group: MenuI18nKey; href: ApplicationRoute }[] }[] = [
  {
    key: 'models',
    routes: [
      { group: MenuI18nKey.AiGateway, href: ApplicationRoute.PlatformModels },
      { group: MenuI18nKey.Entities, href: ApplicationRoute.Models },
    ],
  },
  {
    key: 'applications',
    routes: [
      { group: MenuI18nKey.AiGateway, href: ApplicationRoute.AssetsApplications },
      { group: MenuI18nKey.Entities, href: ApplicationRoute.Applications },
    ],
  },
  {
    key: 'access',
    routes: [
      { group: MenuI18nKey.AccessManagement, href: ApplicationRoute.Roles },
      { group: MenuI18nKey.Governance, href: ApplicationRoute.PlatformRoles },
    ],
  },
  {
    key: 'analytics',
    routes: [
      { group: MenuI18nKey.Analytics, href: ApplicationRoute.Dashboard },
      { group: MenuI18nKey.Analytics, href: ApplicationRoute.AnalyticsQueries },
    ],
  },
];

export const getHomeShortcuts = (groups: MenuGroupConfiguration[]): HomeShortcut[] =>
  SHORTCUT_CANDIDATES.flatMap(({ key, routes }) => {
    for (const route of routes) {
      const item = groups.find((group) => group.key === route.group)?.items.find((entry) => entry.href === route.href);
      if (item) {
        return [{ key, item }];
      }
    }
    return [];
  });
