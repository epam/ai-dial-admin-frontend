import { MouseEvent } from 'react';

import { DIAL_KIT_ICON_STROKE } from '@epam/ai-dial-ui-kit';
import { IconChevronDown, IconChevronRight } from '@tabler/icons-react';
import { ICellRendererParams } from 'ag-grid-community';

import { RunsI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { GroupedGridRow } from '@/src/models/evaluation/test-case-grouping';
import { GridRowType } from '@/src/types/grid-row-type';

interface Props extends ICellRendererParams<GroupedGridRow> {
  onToggleExpand?: (groupKey: string) => void;
}

const TurnExpanderCellRenderer = ({ data, onToggleExpand }: Props) => {
  const t = useI18n();

  if (data?.rowType === GridRowType.TURN) {
    return (
      <div className="flex items-center justify-end h-full pr-1" style={{ paddingLeft: 24 }}>
        <span className="size-1.5 rounded-full bg-secondary" />
      </div>
    );
  }

  if (data?.rowType === GridRowType.GROUP) {
    const expanded = Boolean(data.expanded);

    const onClick = (event: MouseEvent) => {
      event.stopPropagation();
      onToggleExpand?.(data.groupKey);
    };

    return (
      <button
        type="button"
        aria-label={t(expanded ? RunsI18nKey.CollapseTurns : RunsI18nKey.ExpandTurns)}
        aria-expanded={expanded}
        className="flex items-center justify-center size-[18px] shrink-0 rounded cursor-pointer hover:bg-layer-sunken focus-visible:bg-layer-sunken"
        onClick={onClick}
      >
        {expanded ? (
          <IconChevronDown size={14} stroke={DIAL_KIT_ICON_STROKE} className="text-secondary" aria-hidden />
        ) : (
          <IconChevronRight size={14} stroke={DIAL_KIT_ICON_STROKE} className="text-secondary" aria-hidden />
        )}
      </button>
    );
  }

  return null;
};

export default TurnExpanderCellRenderer;
