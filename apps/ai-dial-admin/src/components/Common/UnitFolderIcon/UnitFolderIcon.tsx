import { FC } from 'react';

import { DIAL_ICON_SIZE } from '@epam/ai-dial-ui-kit';
import UnitIcon from '@/public/images/unit.svg';

const UnitFolderIcon: FC = () => (
  <span className="unit-folder-icon inline-flex shrink-0" aria-hidden>
    <UnitIcon width={DIAL_ICON_SIZE.MD} height={DIAL_ICON_SIZE.MD} />
  </span>
);

export default UnitFolderIcon;
