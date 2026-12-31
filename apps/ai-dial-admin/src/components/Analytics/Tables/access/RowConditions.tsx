'use client';

import { FC, useId, useState } from 'react';

import { CaptionText, GhostButton, SegmentedControl } from '@epam/ai-dial-ui-kit';
import { IconPlus } from '@tabler/icons-react';

import ChipPopup from '@/src/components/Analytics/QueryBuilder/Chips/ChipPopup';
import PopupChip from '@/src/components/Analytics/QueryBuilder/Chips/PopupChip';
import RowConditionPanel from '@/src/components/Analytics/Tables/access/RowConditionPanel';
import { conditionLabel } from '@/src/components/Analytics/Tables/access/row-limit';
import { LOGICAL_OPERATOR_OPTIONS } from '@/src/constants/analytics/query-builder';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';
import { QueryLogicalOperator } from '@/src/models/analytics/query';
import { FilterGroupNode, FilterNodeKind, FilterPredicateNode } from '@/src/models/analytics/query-builder';

interface Props {
  tree: FilterGroupNode;
  fields: AnalyticsEntityField[];
  onChange: (tree: FilterGroupNode) => void;
}

const JOIN_OPTIONS = LOGICAL_OPERATOR_OPTIONS.map(({ value, label }) => ({
  value: value as QueryLogicalOperator,
  label,
}));

const RowConditions: FC<Props> = ({ tree, fields, onChange }) => {
  const t = useI18n();
  const addTitleId = useId();
  const [isAdding, setIsAdding] = useState(false);

  const isNegated = tree.op === QueryLogicalOperator.Not;
  const conditions = tree.children.filter(
    (node): node is FilterPredicateNode => node.kind === FilterNodeKind.Predicate,
  );

  const onReplace = (next: FilterPredicateNode) =>
    onChange({ ...tree, children: tree.children.map((node) => (node.id === next.id ? next : node)) });

  const onRemove = (id: string) => onChange({ ...tree, children: tree.children.filter((node) => node.id !== id) });

  return (
    <div className="flex flex-col gap-3">
      {(conditions.length > 1 || isNegated) && (
        <div className="flex flex-col gap-1">
          <SegmentedControl
            aria-label={t(AnalyticsTableAccessI18nKey.JoinConditions)}
            value={tree.op}
            items={JOIN_OPTIONS}
            onChange={(op) => onChange({ ...tree, op })}
          />
          {isNegated && <CaptionText text={t(AnalyticsTableAccessI18nKey.NotHint)} />}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {conditions.map((predicate) => (
          <PopupChip
            key={predicate.id}
            label={conditionLabel(predicate, fields, t)}
            renderPanel={({ titleId, onClose }) => (
              <RowConditionPanel
                titleId={titleId}
                predicate={predicate}
                fields={fields}
                onApply={onReplace}
                onRemove={() => onRemove(predicate.id)}
                onClose={onClose}
              />
            )}
          />
        ))}
        <ChipPopup
          titleId={addTitleId}
          isOpen={isAdding}
          onOpenChange={setIsAdding}
          panel={
            <RowConditionPanel
              titleId={addTitleId}
              fields={fields}
              onApply={(predicate) => onChange({ ...tree, children: [...tree.children, predicate] })}
              onClose={() => setIsAdding(false)}
            />
          }
        >
          <GhostButton
            iconBefore={<IconPlus {...BASE_BUTTON_ICON_PROPS} aria-hidden />}
            label={t(AnalyticsTableAccessI18nKey.Condition)}
          />
        </ChipPopup>
      </div>
    </div>
  );
};

export default RowConditions;
