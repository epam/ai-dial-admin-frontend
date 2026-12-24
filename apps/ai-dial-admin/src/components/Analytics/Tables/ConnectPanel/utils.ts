import { PLATFORM_COLUMN_PREFIX } from '@/src/components/Analytics/Tables/ConnectPanel/constants';
import {
  ConnectScrollPosition,
  ConnectSection,
  ConnectSectionGroup,
  ConnectSectionOffset,
} from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { AnalyticsTable, AnalyticsTableType } from '@/src/models/analytics/table';

const SCROLL_TOLERANCE = 1;

const READ_SECTIONS = [
  ConnectSection.ReadAccess,
  ConnectSection.ReadPython,
  ConnectSection.ReadCurl,
  ConnectSection.ReadFlight,
];

const WRITE_SECTIONS = [
  ConnectSection.WriteAccess,
  ConnectSection.WritePython,
  ConnectSection.WriteCurl,
  ConnectSection.WriteFormats,
  ConnectSection.WriteTroubleshooting,
];

export const isReadOnlyTable = (table: AnalyticsTable): boolean =>
  Boolean(table.system) || table.type === AnalyticsTableType.Enrichment;

export const getConnectSections = (isReadOnly: boolean, canWrite: boolean): ConnectSectionGroup[] => {
  const groups: ConnectSectionGroup[] = [
    { id: ConnectSection.Authentication, children: [] },
    { id: ConnectSection.ReadData, children: READ_SECTIONS },
  ];
  if (isReadOnly) return groups;

  const children = canWrite ? [...WRITE_SECTIONS, ConnectSection.WriteManualInsert] : WRITE_SECTIONS;
  return [...groups, { id: ConnectSection.WriteData, children }];
};

export const getSectionPath = (section: ConnectSection): ConnectSection[] => {
  const group = getConnectSections(false, true).find(({ children }) => children.includes(section));
  return group ? [group.id, section] : [section];
};

export const getCurrentSection = (
  offsets: ConnectSectionOffset[],
  { scrollTop, clientHeight, scrollHeight }: ConnectScrollPosition,
): ConnectSection | undefined => {
  const isAtBottom = scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - SCROLL_TOLERANCE;
  if (isAtBottom) return offsets.at(-1)?.id;

  const reached = offsets.filter(({ top }) => top <= scrollTop + SCROLL_TOLERANCE);
  return (reached.at(-1) ?? offsets[0])?.id;
};

const getEmptyValue = (type: AnalyticsFieldType): unknown => {
  switch (type) {
    case AnalyticsFieldType.Integer:
    case AnalyticsFieldType.Long:
    case AnalyticsFieldType.Decimal:
      return 0;
    case AnalyticsFieldType.Boolean:
      return false;
    case AnalyticsFieldType.Object:
    case AnalyticsFieldType.Map:
      return {};
    case AnalyticsFieldType.Array:
      return [];
    default:
      return '';
  }
};

export const buildRowsTemplate = (table: AnalyticsTable): string => {
  const entries = (table.columns ?? [])
    .filter((column) => !column.source_name.startsWith(PLATFORM_COLUMN_PREFIX))
    .map((column) => [column.source_name, getEmptyValue(column.type)]);
  return JSON.stringify([Object.fromEntries(entries)], null, 2);
};

const isRow = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const parseRowsJson = (json: string): Record<string, unknown>[] | null => {
  try {
    const parsed: unknown = JSON.parse(json);
    return Array.isArray(parsed) && parsed.length > 0 && parsed.every(isRow) ? parsed : null;
  } catch {
    return null;
  }
};
