'use client';

import { FC } from 'react';

import { ICellRendererParams } from 'ag-grid-community';
import { IconCheck, IconShield } from '@tabler/icons-react';

import { ColumnMark } from '@/src/components/Analytics/Tables/models';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useI18n } from '@/src/locales/client';
import { AnalyticsTableColumn } from '@/src/models/analytics/table';

interface Props extends ICellRendererParams<AnalyticsTableColumn> {
  mark: ColumnMark;
}

const ColumnMarkCell: FC<Props> = ({ data, mark }) => {
  const t = useI18n();

  if (mark === ColumnMark.Nullable) {
    return data?.nullable ? (
      <span role="img" aria-label={t(AnalyticsTablesI18nKey.Nullable)} className="flex h-full items-center">
        <IconCheck {...BASE_BUTTON_ICON_PROPS} className="text-success" aria-hidden />
      </span>
    ) : null;
  }

  return data?.sensitive ? (
    <span role="img" aria-label={t(AnalyticsTablesI18nKey.Sensitive)} className="flex h-full items-center">
      <IconShield {...BASE_BUTTON_ICON_PROPS} className="text-warning-icon" aria-hidden />
    </span>
  ) : null;
};

export default ColumnMarkCell;
