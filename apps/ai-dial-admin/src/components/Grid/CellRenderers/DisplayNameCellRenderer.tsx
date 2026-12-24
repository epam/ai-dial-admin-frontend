import { Avatar, AvatarShape, DIAL_ICON_SIZE, EllipsisTooltip } from '@epam/ai-dial-ui-kit';

import FilledIcon from '@/src/components/Common/IconFile/FilledIcon';
import { DisplayNameCellRendererParams } from '@/src/components/Grid/CellRenderers/models';
import EntityLinkCell from '@/src/components/Grid/CellRenderers/EntityLinkCell';
import { getAvatarInitials, getAvatarTextClassName } from '@/src/components/Grid/CellRenderers/utils';

const noop = () => undefined;

const DisplayNameCellRenderer = (params: DisplayNameCellRendererParams) => {
  const displayName = params.data?.displayName || (params.data?.name as string) || (params.value as string);
  const id = params.data?.name as string | undefined;
  const showId = Boolean(id) && id !== displayName;
  const iconUrl = params.data?.iconUrl as string | undefined;
  const iconSize = params.iconSize ?? DIAL_ICON_SIZE.LG;
  const href = params.getHref?.(params.data);

  const renderIcon = () => {
    if (iconUrl) {
      return <FilledIcon fileUrl={iconUrl} onChange={noop} disabled size={iconSize} />;
    }
    return (
      <Avatar
        name={displayName ?? ''}
        initials={getAvatarInitials(displayName)}
        shape={AvatarShape.Square}
        size={iconSize}
        textClassName={getAvatarTextClassName(iconSize)}
      />
    );
  };

  return (
    <div className="flex h-full items-center gap-2 overflow-hidden">
      {renderIcon()}
      <div className="flex flex-col justify-center overflow-hidden">
        {href ? (
          <EntityLinkCell href={href}>
            <EllipsisTooltip className="dial-small-text" text={displayName ?? ''} />
          </EntityLinkCell>
        ) : (
          <EllipsisTooltip className="dial-small-text text-primary" text={displayName ?? ''} />
        )}
        {showId && <EllipsisTooltip className="dial-tiny-text text-secondary" text={id ?? ''} />}
      </div>
    </div>
  );
};

export default DisplayNameCellRenderer;
