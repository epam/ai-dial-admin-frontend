import { NAME_COLUMN, SIZE_COLUMN } from '@epam/ai-dial-react-file-manager';
import { ColDef } from 'ag-grid-community';

import { getFileManagerDateColumn } from '@/src/components/Common/FileManager/date-columns';

export const FILES_GRID_COLUMNS: ColDef[] = [
  NAME_COLUMN('Display name') as ColDef,
  getFileManagerDateColumn('Updated time') as unknown as ColDef,
  SIZE_COLUMN('Size') as ColDef,
];
