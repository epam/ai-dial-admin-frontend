'use client';

import { FC } from 'react';

import ColumnTagGroup from '@/src/components/Analytics/Common/ColumnPicker/ColumnTagGroup';
import { ColumnGroup } from '@/src/components/Analytics/Common/ColumnPicker/models';
import ColumnRow from '@/src/components/Analytics/QueryBuilder/SourcePanel/ColumnRow';
import { useSourcePanel } from '@/src/components/Analytics/QueryBuilder/SourcePanel/context';
import { getGroupKey } from '@/src/components/Analytics/QueryBuilder/SourcePanel/utils/source-panel';

interface Props {
  tableName: string;
  group: ColumnGroup;
}

const TagGroup: FC<Props> = ({ tableName, group }) => {
  const { collapsedGroups, onToggleGroup } = useSourcePanel();

  const key = getGroupKey(tableName, group.tag);

  return (
    <ColumnTagGroup
      tag={group.tag}
      isExpanded={!collapsedGroups.includes(key)}
      toggleLabel={group.tag}
      headerClassName="pl-8 pr-3"
      trailing={group.fields.length}
      onToggle={() => onToggleGroup(key)}
    >
      {group.fields.map((field) => (
        <ColumnRow key={field.name} field={field} isNested />
      ))}
    </ColumnTagGroup>
  );
};

export default TagGroup;
