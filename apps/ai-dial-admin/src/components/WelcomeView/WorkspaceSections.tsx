'use client';

import { IconSearch } from '@tabler/icons-react';
import { FC, useState } from 'react';

import { MenuGroupConfiguration } from '@/src/components/Menu/menu-configuration';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { WelcomeViewI18nKey } from './i18n';
import MenuGroup from './MenuGroup';

const WorkspaceSections: FC<{ groups: MenuGroupConfiguration[] }> = ({ groups }) => {
  const t = useI18n();
  const [search, setSearch] = useState('');
  const searchTerm = search.trim().toLocaleLowerCase();
  const filteredGroups = groups.filter((group) =>
    [t(group.key), t(group.descriptionKey), ...group.items.map((item) => t(item.key))].some((label) =>
      label.toLocaleLowerCase().includes(searchTerm),
    ),
  );

  return (
    <section>
      <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="mb-1">{t(WelcomeViewI18nKey.SiteMap)}</h2>
          <p className="dial-small-text text-secondary">{t(WelcomeViewI18nKey.SiteMapDescription)}</p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-tertiary bg-layer-raised px-3 py-2 text-secondary focus-within:outline-2 focus-within:outline-accent">
          <IconSearch {...BASE_BUTTON_ICON_PROPS} aria-hidden="true" />
          <input
            type="search"
            aria-label={t(WelcomeViewI18nKey.Search)}
            placeholder={t(WelcomeViewI18nKey.Search)}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="w-full bg-transparent text-primary dial-small-text outline-none sm:w-56"
          />
        </div>
      </div>
      {filteredGroups.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {filteredGroups.map((group) => (
            <MenuGroup menuGroup={group} searchTerm={searchTerm} key={group.key} />
          ))}
        </div>
      ) : (
        <p className="py-6 dial-small-text text-secondary" role="status">
          {t(WelcomeViewI18nKey.NoResults)}
        </p>
      )}
    </section>
  );
};

export default WorkspaceSections;
