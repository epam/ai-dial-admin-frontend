'use client';

import { FC } from 'react';

import LimitDetails from '@/src/components/Analytics/Tables/access/LimitDetails';
import { RoleRow } from '@/src/components/Analytics/Tables/access/models';
import { columnsPolicyText } from '@/src/components/Analytics/Tables/access/utils';
import TagsCellRenderer from '@/src/components/Grid/CellRenderers/TagsCellRenderer';
import { AnalyticsTableAccessI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface Props {
  row: RoleRow;
}

const ColumnsAccessCell: FC<Props> = ({ row: { columns, isReader } }) => {
  const t = useI18n();

  if (!columns) return <span className="text-secondary">—</span>;
  if (!isReader) {
    return (
      <LimitDetails
        className="text-secondary"
        label={`— ${t(AnalyticsTableAccessI18nKey.LimitKept)}`}
        details={columnsPolicyText(columns, t)}
      />
    );
  }

  return Array.isArray(columns) ? <TagsCellRenderer items={columns} /> : <span>{columnsPolicyText(columns, t)}</span>;
};

export default ColumnsAccessCell;
