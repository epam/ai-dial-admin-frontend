import { ReactNode } from 'react';

import { DropdownItem } from '@epam/ai-dial-ui-kit';

export type AdaptiveHeaderActionAppearance = 'link' | 'neutral' | 'tonal' | 'danger' | 'ghost' | 'primary';

export interface AdaptiveHeaderAction {
  id: string;
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  /** Makes the action a dropdown button in the row and a submenu in the overflow menu. */
  items?: DropdownItem[];
  disabled?: boolean;
  appearance?: AdaptiveHeaderActionAppearance;
  /** When expanded, render a vertical divider after this action. */
  dividerAfter?: boolean;
  className?: string;
}

export interface AdaptiveHeaderActionsConfig {
  /** Rendered first when expanded; first in the overflow menu. */
  leading?: AdaptiveHeaderAction[];
  /** Rendered after leading (and Delete, when present) when expanded; before Delete in the overflow menu. */
  trailing?: AdaptiveHeaderAction[];
}
