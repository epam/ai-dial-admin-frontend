import { UPDATED_AT_COLUMN } from '@epam/ai-dial-react-file-manager';
import { ColDef } from 'ag-grid-community';

import { dateTimeColumn } from '@/src/constants/grid-columns/configs';
import { dateFilter } from '@/src/constants/grid-columns/filters';

export const getFileManagerDateColumn =
  (headerName: string, field = 'updatedAt') =>
  (dateLocale: Intl.LocalesArgument, dateOptions: Intl.DateTimeFormatOptions | undefined): ColDef => ({
    ...(UPDATED_AT_COLUMN(headerName)(dateLocale, dateOptions) as ColDef),
    colId: field,
    field,
    filterValueGetter: dateTimeColumn.filterValueGetter,
    ...dateFilter,
  });
