'use client';

import { FC } from 'react';

import ColumnPicker from '@/src/components/Analytics/Common/ColumnPicker/ColumnPicker';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';

interface Props {
  selected: string[];
  fields: AnalyticsEntityField[];
  onChange: (selected: string[]) => void;
}

const ColumnsForm: FC<Props> = ({ selected, fields, onChange }) => (
  <ColumnPicker isMultiple hasBulkSelect fields={fields} selected={selected} onChange={onChange} />
);

export default ColumnsForm;
