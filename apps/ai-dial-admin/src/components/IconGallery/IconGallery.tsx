import classNames from 'classnames';
import Image from 'next/image';
import { FC } from 'react';

import Empty from '@/public/images/icons/empty.svg';
import { useTheme } from '@/src/context/ThemeContext';
import { getIconPath } from '@/src/utils/themes/icon-path';

interface Props {
  selectedIcon: string | null;
  setSelectedIcon: (url: string) => void;
}

interface IconProps {
  onClick: () => void;
  selected: boolean;
  url: string;
  name: string;
}

const Icon: FC<IconProps> = ({ url, name, selected, onClick }) => {
  return (
    <button
      type="button"
      className={classNames(
        'flex w-[120px] flex-col items-center justify-center border cursor-pointer px-5 py-3 hover:bg-control-accent-alpha',
        selected ? 'border-accent bg-control-accent-alpha' : 'border-transparent',
      )}
      onClick={onClick}
      aria-label={name}
      aria-pressed={selected}
    >
      <div className={classNames('mb-2 text-primary', url && 'rounded-full bg-model-icon')}>
        {!url ? (
          <i className={selected ? 'text-primary' : 'text-secondary'}>
            <Empty />
          </i>
        ) : (
          <Image src={url} alt={name} width={80} height={80} />
        )}
      </div>
      <p className={classNames('dial-tiny-text truncate w-full', selected ? 'text-primary' : 'text-secondary')}>
        {name}
      </p>
    </button>
  );
};

const IconGallery: FC<Props> = ({ selectedIcon, setSelectedIcon }) => {
  const { images } = useTheme();

  return (
    <>
      <div className="flex flex-row flex-wrap gap-10 pb-8 border-b border-tertiary mb-8">
        <Icon url="" name="None" onClick={() => setSelectedIcon('')} selected={!selectedIcon} />
      </div>
      <div className="flex flex-row flex-wrap gap-8">
        {images?.map((icon, index) => (
          <Icon
            key={index}
            url={getIconPath(icon.url)}
            name={icon.name}
            onClick={() => setSelectedIcon(icon.url)}
            selected={icon.url === selectedIcon}
          />
        ))}
      </div>
    </>
  );
};

export default IconGallery;
