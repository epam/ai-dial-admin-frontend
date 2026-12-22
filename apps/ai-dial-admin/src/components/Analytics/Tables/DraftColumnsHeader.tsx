'use client';

import { FC } from 'react';

import { Label } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';

import ReadOnlyAfterPublishMarker from '@/src/components/Analytics/Tables/ReadOnlyAfterPublishMarker';
import { DRAFT_COLUMN_CELL_CLASS } from '@/src/components/Analytics/Tables/constants';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';

interface CellProps {
  className: string;
  label: string;
  isRequired?: boolean;
  isMarked?: boolean;
  isCentered?: boolean;
}

const HeaderCell: FC<CellProps> = ({ className, label, isRequired, isMarked, isCentered }) => (
  <div className={classNames('flex items-center gap-1', isCentered && 'justify-center', className)}>
    <Label label={label} required={isRequired} />
    {isMarked && <ReadOnlyAfterPublishMarker />}
  </div>
);

const DraftColumnsHeader: FC = () => {
  const t = useI18n();

  return (
    <div className="flex items-center gap-2">
      <div className={DRAFT_COLUMN_CELL_CLASS.handle} />
      <HeaderCell className={DRAFT_COLUMN_CELL_CLASS.name} label={t(AnalyticsTablesI18nKey.ColumnName)} isRequired />
      <HeaderCell className={DRAFT_COLUMN_CELL_CLASS.displayName} label={t(AnalyticsTablesI18nKey.DisplayName)} />
      <HeaderCell className={DRAFT_COLUMN_CELL_CLASS.description} label={t(AnalyticsTablesI18nKey.Description)} />
      <HeaderCell className={DRAFT_COLUMN_CELL_CLASS.type} label={t(AnalyticsTablesI18nKey.Type)} isMarked />
      <HeaderCell
        className={DRAFT_COLUMN_CELL_CLASS.value}
        label={t(AnalyticsTablesI18nKey.ValueColumn)}
        isRequired
        isMarked
      />
      <HeaderCell className={DRAFT_COLUMN_CELL_CLASS.tag} label={t(AnalyticsTablesI18nKey.Tag)} />
      <HeaderCell
        className={DRAFT_COLUMN_CELL_CLASS.toggle}
        label={t(AnalyticsTablesI18nKey.Nullable)}
        isMarked
        isCentered
      />
      <HeaderCell className={DRAFT_COLUMN_CELL_CLASS.toggle} label={t(AnalyticsTablesI18nKey.Sensitive)} isCentered />
      <div className={DRAFT_COLUMN_CELL_CLASS.remove} />
    </div>
  );
};

export default DraftColumnsHeader;
