'use client';

import { FC } from 'react';

import { IconChevronDown, IconChevronRight } from '@tabler/icons-react';

import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';

interface Props {
  isCollapsed: boolean;
  /** Name of the section it toggles — the checkbox beside it carries the visible label, so the chevron has none. */
  label: string;
  onToggle: () => void;
}

const CollapseButton: FC<Props> = ({ isCollapsed, label, onToggle }) => (
  <button
    type="button"
    className="shrink-0 flex items-center"
    aria-label={label}
    aria-expanded={!isCollapsed}
    onClick={onToggle}
  >
    {isCollapsed ? (
      <IconChevronRight className="text-secondary" {...BASE_BUTTON_ICON_PROPS} aria-hidden />
    ) : (
      <IconChevronDown className="text-secondary" {...BASE_BUTTON_ICON_PROPS} aria-hidden />
    )}
  </button>
);

export default CollapseButton;
