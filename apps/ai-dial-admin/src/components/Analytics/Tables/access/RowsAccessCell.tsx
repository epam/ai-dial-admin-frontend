'use client';

import { FC } from 'react';

import LimitDetails from '@/src/components/Analytics/Tables/access/LimitDetails';
import { RoleRow, RowsCellKind } from '@/src/components/Analytics/Tables/access/models';
import { conditionCount, rowsCellKind, summarizeFilter } from '@/src/components/Analytics/Tables/access/row-limit';
import TagsCellRenderer from '@/src/components/Grid/CellRenderers/TagsCellRenderer';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';

interface Props {
  row: RoleRow;
  fields: AnalyticsEntityField[];
}

const RowsAccessCell: FC<Props> = ({ row: { filter, isReader }, fields }) => {
  const t = useI18n();

  if (!filter) {
    return isReader ? <span>{t(AnalyticsTableAccessI18nKey.AllRows)}</span> : <span className="text-secondary">—</span>;
  }

  const details = summarizeFilter(filter, fields, t);
  if (!isReader) {
    return (
      <LimitDetails
        className="text-secondary"
        label={`— ${t(AnalyticsTableAccessI18nKey.LimitKept)}`}
        details={details}
      />
    );
  }

  const kind = rowsCellKind(filter);
  if (kind === RowsCellKind.Condition) return <TagsCellRenderer items={[details]} tagClassName="max-w-full" />;

  return (
    <LimitDetails
      label={
        kind === RowsCellKind.Conditions
          ? t(AnalyticsTableAccessI18nKey.ConditionsCount, { count: conditionCount(filter) })
          : t(AnalyticsTableAccessI18nKey.CustomCondition)
      }
      details={details}
    />
  );
};

export default RowsAccessCell;
