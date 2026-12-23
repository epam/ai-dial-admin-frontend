import { AnalyticsEntityField } from '@/src/models/analytics/entity';

export const inSchemaOrder = (selected: string[], fields: AnalyticsEntityField[]): string[] =>
  fields.filter((field) => selected.includes(field.name)).map((field) => field.name);
