'use client';

import { FC, useId } from 'react';

import { MenuGroupConfiguration } from '@/src/components/Menu/menu-configuration';
import { useI18n } from '@/src/locales/client';
import WorkspaceLinkCarousel from './WorkspaceLinkCarousel';

const MenuGroup: FC<{ menuGroup: MenuGroupConfiguration; searchTerm: string }> = ({ menuGroup, searchTerm }) => {
  const t = useI18n();
  const id = useId();

  return (
    <div className="flex h-full min-w-0 flex-col rounded-xl bg-layer-raised p-5 shadow-md">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-layer-sunken text-accent">
          {menuGroup.icon}
        </div>
        <h3 id={id} className="min-w-0">
          {t(menuGroup.key)}
        </h3>
      </div>
      <p className="mb-4 dial-small-text text-secondary">{t(menuGroup.descriptionKey)}</p>
      <WorkspaceLinkCarousel items={menuGroup.items} searchTerm={searchTerm} headingId={id} />
    </div>
  );
};
export default MenuGroup;
