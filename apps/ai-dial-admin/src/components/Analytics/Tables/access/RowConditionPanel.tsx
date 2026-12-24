'use client';

import { FC, useState } from 'react';

import ChipPopupPanel from '@/src/components/Analytics/QueryBuilder/Chips/ChipPopupPanel';
import RowConditionForm from '@/src/components/Analytics/Tables/access/RowConditionForm';
import {
  createCondition,
  isConditionComplete,
  toCondition,
  toConditionPredicate,
} from '@/src/components/Analytics/Tables/access/row-condition';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';
import { FilterPredicateNode } from '@/src/models/analytics/query-builder';

interface Props {
  titleId: string;
  predicate?: FilterPredicateNode;
  fields: AnalyticsEntityField[];
  onApply: (predicate: FilterPredicateNode) => void;
  onRemove?: () => void;
  onClose: () => void;
}

const RowConditionPanel: FC<Props> = ({ titleId, predicate, fields, onApply, onRemove, onClose }) => {
  const t = useI18n();
  const [values, setValues] = useState(() => (predicate ? toCondition(predicate) : createCondition()));

  const onApplyAndClose = () => {
    onApply(toConditionPredicate(values, fields, predicate));
    onClose();
  };

  return (
    <ChipPopupPanel
      titleId={titleId}
      title={t(predicate ? AnalyticsTableAccessI18nKey.Condition : AnalyticsTableAccessI18nKey.AddCondition)}
      isApplyDisabled={!isConditionComplete(values, fields)}
      onApply={onApplyAndClose}
      onCancel={onClose}
      onRemove={onRemove}
    >
      <RowConditionForm values={values} fields={fields} onChange={setValues} />
    </ChipPopupPanel>
  );
};

export default RowConditionPanel;
