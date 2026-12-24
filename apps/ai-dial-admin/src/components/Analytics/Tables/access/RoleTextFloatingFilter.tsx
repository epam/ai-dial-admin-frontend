'use client';

import { FC } from 'react';

import { IFloatingFilterParams, IFloatingFilterParent, TextFilterModel } from 'ag-grid-community';
import { CustomFloatingFilterDisplayProps } from 'ag-grid-react';

import { RoleRow } from '@/src/components/Analytics/Tables/access/models';
import FloatingFilter from '@/src/components/Grid/FloatingFilter/FloatingFilter';

type Props = CustomFloatingFilterDisplayProps<RoleRow, unknown, TextFilterModel>;

const RoleTextFloatingFilter: FC<Props> = ({ model, onModelChange, ...props }) => {
  const parentFilter: IFloatingFilterParent = {
    onFloatingFilterChanged: (type, filter) =>
      onModelChange(filter ? { filterType: 'text', type: type as TextFilterModel['type'], filter } : null),
  };
  const floatingFilterProps = {
    ...props,
    currentParentModel: () => model,
    parentFilterInstance: (callback: (instance: IFloatingFilterParent) => void) => callback(parentFilter),
  } as unknown as IFloatingFilterParams;

  return <FloatingFilter {...floatingFilterProps} />;
};

export default RoleTextFloatingFilter;
