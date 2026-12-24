import { FC } from 'react';

import ConnectNavigationItem from '@/src/components/Analytics/Tables/ConnectPanel/ConnectNavigationItem';
import { CONNECT_SECTION_TITLE_KEY } from '@/src/components/Analytics/Tables/ConnectPanel/constants';
import { ConnectSection, ConnectSectionGroup } from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  groups: ConnectSectionGroup[];
  currentSection: ConnectSection;
  onSelectSection: (id: ConnectSection) => void;
}

const ConnectNavigation: FC<Props> = ({ groups, currentSection, onSelectSection }) => {
  const t = useI18n();

  return (
    <nav
      aria-label={t(AnalyticsTablesI18nKey.ConnectNavigation)}
      className="hidden md:block w-[295px] max-h-full shrink-0 self-start overflow-y-auto rounded-xl bg-layer-sunken px-4 py-3"
    >
      <ul className="flex flex-col gap-0.5">
        {groups.map(({ id, children }) => (
          <li key={id} className="flex flex-col gap-0.5">
            <ConnectNavigationItem id={id} isCurrent={id === currentSection} onSelect={onSelectSection} />
            {children.length > 0 && (
              <ul aria-label={t(CONNECT_SECTION_TITLE_KEY[id])} className="flex flex-col gap-0.5">
                {children.map((child) => (
                  <li key={child}>
                    <ConnectNavigationItem
                      id={child}
                      isCurrent={child === currentSection}
                      isNested
                      onSelect={onSelectSection}
                    />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default ConnectNavigation;
