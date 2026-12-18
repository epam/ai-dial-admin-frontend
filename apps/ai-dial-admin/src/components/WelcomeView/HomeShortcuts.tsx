'use client';

import { IconApps, IconArrowRight, IconChartBar, IconCpu, IconShield } from '@tabler/icons-react';
import Link from 'next/link';
import { FC } from 'react';

import { MenuGroupConfiguration } from '@/src/components/Menu/menu-configuration';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { getHomeShortcuts, HomeShortcut } from './get-home-shortcuts';
import { WelcomeViewI18nKey } from './i18n';

const shortcutDetails: Record<HomeShortcut['key'], { icon: typeof IconCpu; description: WelcomeViewI18nKey }> = {
  models: { icon: IconCpu, description: WelcomeViewI18nKey.ModelsDescription },
  applications: { icon: IconApps, description: WelcomeViewI18nKey.ApplicationsDescription },
  access: { icon: IconShield, description: WelcomeViewI18nKey.AccessDescription },
  analytics: { icon: IconChartBar, description: WelcomeViewI18nKey.AnalyticsDescription },
};

const HomeShortcuts: FC<{ groups: MenuGroupConfiguration[] }> = ({ groups }) => {
  const t = useI18n();
  const shortcuts = getHomeShortcuts(groups);

  if (shortcuts.length === 0) {
    return null;
  }

  return (
    <section>
      <h2 className="mb-1">{t(WelcomeViewI18nKey.Shortcuts)}</h2>
      <p className="mb-4 dial-small-text text-secondary">{t(WelcomeViewI18nKey.ShortcutsDescription)}</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {shortcuts.map(({ key, item }) => {
          const { icon: Icon, description } = shortcutDetails[key];
          return (
            <Link
              key={key}
              href={item.href}
              className="flex min-w-0 items-center gap-3 rounded-xl bg-layer-raised p-4 shadow-md hover:bg-control-accent-alpha"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-layer-sunken text-accent">
                <Icon {...BASE_BUTTON_ICON_PROPS} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block dial-small-semi-text">{t(item.key)}</span>
                <span className="block dial-tiny-text text-secondary">{t(description)}</span>
              </span>
              <IconArrowRight {...BASE_BUTTON_ICON_PROPS} className="shrink-0 text-secondary" />
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default HomeShortcuts;
