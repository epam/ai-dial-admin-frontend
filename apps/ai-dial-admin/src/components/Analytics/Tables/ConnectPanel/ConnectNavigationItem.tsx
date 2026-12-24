import classNames from 'classnames';
import { FC } from 'react';

import { CONNECT_SECTION_TITLE_KEY } from '@/src/components/Analytics/Tables/ConnectPanel/constants';
import { ConnectSection } from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { useI18n } from '@/src/locales/client';

interface Props {
  id: ConnectSection;
  isCurrent: boolean;
  isNested?: boolean;
  onSelect: (id: ConnectSection) => void;
}

const ConnectNavigationItem: FC<Props> = ({ id, isCurrent, isNested, onSelect }) => {
  const t = useI18n();

  return (
    <button
      type="button"
      aria-current={isCurrent || undefined}
      className={classNames(
        'w-full rounded-lg py-2 pr-3 text-left dial-small-paragraph-text text-primary',
        isNested ? 'pl-9' : 'pl-3',
        isCurrent
          ? 'bg-control-accent-alpha-active'
          : 'hover:bg-control-neutral-hover-muted focus-visible:bg-control-neutral-hover-muted',
      )}
      onClick={() => onSelect(id)}
    >
      {t(CONNECT_SECTION_TITLE_KEY[id])}
    </button>
  );
};

export default ConnectNavigationItem;
