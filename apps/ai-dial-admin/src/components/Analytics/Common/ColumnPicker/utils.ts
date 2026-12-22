import { TableColumnTree } from '@/src/components/Analytics/Common/ColumnPicker/models';
import { AnalyticsEntityField } from '@/src/models/analytics/entity';

export const groupColumnsByTag = (fields: AnalyticsEntityField[], tagOrder: string[] = []): TableColumnTree => {
  const byTag = new Map<string, AnalyticsEntityField[]>();
  const untagged: AnalyticsEntityField[] = [];

  fields.forEach((field) => {
    if (!field.tag) {
      untagged.push(field);
      return;
    }
    const bucket = byTag.get(field.tag);
    if (bucket) bucket.push(field);
    else byTag.set(field.tag, [field]);
  });

  const ordered = tagOrder.filter((tag) => byTag.has(tag));
  const rest = [...byTag.keys()].filter((tag) => !ordered.includes(tag));

  return {
    groups: [...ordered, ...rest].map((tag) => ({ tag, fields: byTag.get(tag) ?? [] })),
    untagged,
  };
};

export const toggledColumns = (selected: string[], names: string[], isSelected: boolean): string[] => {
  const targets = new Set(names);
  const kept = selected.filter((name) => !targets.has(name));
  return isSelected ? [...kept, ...names] : kept;
};

export const selectedCount = (selected: string[], fields: AnalyticsEntityField[]): number =>
  fields.filter((field) => selected.includes(field.name)).length;
