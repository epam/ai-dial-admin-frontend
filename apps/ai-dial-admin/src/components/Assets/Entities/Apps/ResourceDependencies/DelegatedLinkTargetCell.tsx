'use client';

import { CaptionText, EllipsisTooltip, Tooltip } from '@epam/ai-dial-ui-kit';
import { ICellRendererParams } from 'ag-grid-community';

import { ResourceDependency } from '@/src/models/dial/resource-dependency';

export interface DelegatedLinkTargetCellParams extends ICellRendererParams<ResourceDependency> {
  /** A note for rows that need one, shown under the target. */
  getHint?: (link: ResourceDependency) => string | undefined;
}

/** The short name of a link's target, with its full URL on hover; the raw URL when the link is not of Core's form. */
const DelegatedLinkTargetCell = ({ data, valueFormatted, value, getHint }: DelegatedLinkTargetCellParams) => {
  if (!data) {
    return null;
  }

  const text = valueFormatted ?? (value == null ? '' : String(value));
  const hint = getHint?.(data);

  return (
    <div className="flex flex-col min-w-0 max-w-full">
      <Tooltip tooltip={data.target?.url}>
        <EllipsisTooltip className="max-w-full dial-small-text" text={text} />
      </Tooltip>
      {hint && <CaptionText text={hint} />}
    </div>
  );
};

export default DelegatedLinkTargetCell;
