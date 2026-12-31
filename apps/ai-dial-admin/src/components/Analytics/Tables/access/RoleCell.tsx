'use client';

import { Avatar, DIAL_KIT_ICON_STROKE, EllipsisTooltip, Tooltip } from '@epam/ai-dial-ui-kit';
import { IconAlertTriangle, IconUsersGroup } from '@tabler/icons-react';
import { FC } from 'react';

import { EVERYONE_ROLE } from '@/src/components/Analytics/Tables/access/constants';
import { RoleRow } from '@/src/components/Analytics/Tables/access/models';
import { roleLabel } from '@/src/components/Analytics/Tables/access/utils';
import { getAvatarInitials } from '@/src/components/Grid/CellRenderers/utils';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  row: RoleRow;
}

const AVATAR_SIZE = 24;

const RoleCell: FC<Props> = ({ row }) => {
  const t = useI18n();
  const isEveryone = row.role === EVERYONE_ROLE;
  const warnings = isEveryone ? '' : row.warnings.join(' ');

  return (
    <span className="flex h-full min-w-0 items-center gap-2">
      {isEveryone ? (
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-control-accent-alpha text-accent">
          <IconUsersGroup size={16} stroke={DIAL_KIT_ICON_STROKE} aria-hidden />
        </span>
      ) : (
        <Avatar
          name={row.role}
          initials={getAvatarInitials(row.role)}
          size={AVATAR_SIZE}
          textClassName="dial-small-text-semi"
        />
      )}
      <EllipsisTooltip text={roleLabel(row.role, t(AnalyticsTableAccessI18nKey.EveryoneLabel))} />
      {warnings && (
        <Tooltip tooltip={warnings}>
          <span
            role="img"
            aria-label={`${t(AnalyticsTableAccessI18nKey.RoleWarnings)}: ${warnings}`}
            className="flex shrink-0 text-warning"
          >
            <IconAlertTriangle size={16} stroke={DIAL_KIT_ICON_STROKE} aria-hidden />
          </span>
        </Tooltip>
      )}
    </span>
  );
};

export default RoleCell;
