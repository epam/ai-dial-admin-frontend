import { describe, expect, test } from 'vitest';

import { ConnectSection } from '@/src/components/Analytics/Tables/ConnectPanel/models';
import {
  buildRowsTemplate,
  getConnectSections,
  getCurrentSection,
  getSectionPath,
  isReadOnlyTable,
  parseRowsJson,
} from '@/src/components/Analytics/Tables/ConnectPanel/utils';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { AnalyticsTable, AnalyticsTableType } from '@/src/models/analytics/table';

const table: AnalyticsTable = { name: 'widget_metrics', type: AnalyticsTableType.Source, columns: [] };

describe('isReadOnlyTable', () => {
  test('is false for a source table and true for a system or an enrichment table', () => {
    expect(isReadOnlyTable(table)).toBe(false);
    expect(isReadOnlyTable({ ...table, system: true })).toBe(true);
    expect(isReadOnlyTable({ ...table, type: AnalyticsTableType.Enrichment })).toBe(true);
  });
});

describe('getConnectSections', () => {
  test('orders authentication, read and write, with the manual insert last for a viewer who can write', () => {
    expect(getConnectSections(false, true)).toEqual([
      { id: ConnectSection.Authentication, children: [] },
      {
        id: ConnectSection.ReadData,
        children: [
          ConnectSection.ReadAccess,
          ConnectSection.ReadPython,
          ConnectSection.ReadCurl,
          ConnectSection.ReadFlight,
        ],
      },
      {
        id: ConnectSection.WriteData,
        children: [
          ConnectSection.WriteAccess,
          ConnectSection.WritePython,
          ConnectSection.WriteCurl,
          ConnectSection.WriteFormats,
          ConnectSection.WriteTroubleshooting,
          ConnectSection.WriteManualInsert,
        ],
      },
    ]);
  });

  test('drops only the manual insert for a viewer who cannot write', () => {
    expect(getConnectSections(false, false)[2].children).toEqual([
      ConnectSection.WriteAccess,
      ConnectSection.WritePython,
      ConnectSection.WriteCurl,
      ConnectSection.WriteFormats,
      ConnectSection.WriteTroubleshooting,
    ]);
  });

  test.each([
    ['system', { ...table, system: true }, true],
    ['system', { ...table, system: true }, false],
    ['enrichment', { ...table, type: AnalyticsTableType.Enrichment }, true],
    ['enrichment', { ...table, type: AnalyticsTableType.Enrichment }, false],
  ])('has no write group for a table of kind %s, whatever the permission', (_kind, readOnlyTable, canWrite) => {
    const groups = getConnectSections(isReadOnlyTable(readOnlyTable), canWrite);

    expect(groups.map((group) => group.id)).toEqual([ConnectSection.Authentication, ConnectSection.ReadData]);
  });
});

describe('getSectionPath', () => {
  test('leads a subsection with its group and leaves a group on its own', () => {
    expect(getSectionPath(ConnectSection.WriteCurl)).toEqual([ConnectSection.WriteData, ConnectSection.WriteCurl]);
    expect(getSectionPath(ConnectSection.Authentication)).toEqual([ConnectSection.Authentication]);
  });
});

describe('getCurrentSection', () => {
  const offsets = [
    { id: ConnectSection.Authentication, top: 0 },
    { id: ConnectSection.ReadData, top: 200 },
    { id: ConnectSection.ReadAccess, top: 900 },
  ];
  const at = (scrollTop: number) => getCurrentSection(offsets, { scrollTop, clientHeight: 300, scrollHeight: 1000 });

  test('is the first section at the top', () => {
    expect(at(0)).toBe(ConnectSection.Authentication);
  });

  test('is the last section whose heading has reached the top', () => {
    expect(at(198)).toBe(ConnectSection.Authentication);
    expect(at(199.5)).toBe(ConnectSection.ReadData);
    expect(at(600)).toBe(ConnectSection.ReadData);
  });

  test('is the last section at the bottom, even when its heading is below the top', () => {
    expect(at(700)).toBe(ConnectSection.ReadAccess);
  });

  test('stays on the first section when the content does not scroll', () => {
    expect(getCurrentSection(offsets, { scrollTop: 0, clientHeight: 1000, scrollHeight: 1000 })).toBe(
      ConnectSection.Authentication,
    );
  });

  test('falls back to the first section while no heading has reached the top', () => {
    const position = { scrollTop: 10, clientHeight: 100, scrollHeight: 900 };

    expect(getCurrentSection([{ id: ConnectSection.ReadData, top: 50 }], position)).toBe(ConnectSection.ReadData);
  });

  test('is undefined without sections', () => {
    expect(getCurrentSection([], { scrollTop: 0, clientHeight: 0, scrollHeight: 0 })).toBeUndefined();
  });
});

describe('buildRowsTemplate', () => {
  test.each([
    [AnalyticsFieldType.Uuid, ''],
    [AnalyticsFieldType.String, ''],
    [AnalyticsFieldType.Date, ''],
    [AnalyticsFieldType.Timestamp, ''],
    [AnalyticsFieldType.Enum, ''],
    [AnalyticsFieldType.Integer, 0],
    [AnalyticsFieldType.Long, 0],
    [AnalyticsFieldType.Decimal, 0],
    [AnalyticsFieldType.Boolean, false],
    [AnalyticsFieldType.Array, []],
    [AnalyticsFieldType.Object, {}],
    [AnalyticsFieldType.Map, {}],
  ])('gives a %s column its empty value', (type, value) => {
    const template = buildRowsTemplate({ ...table, columns: [{ source_name: 'field', name: 'field', type }] });

    expect(JSON.parse(template)).toEqual([{ field: value }]);
  });

  test('names columns by their source name and leaves platform columns out', () => {
    const template = buildRowsTemplate({
      ...table,
      columns: [
        { source_name: 'physical', name: 'exposed', type: AnalyticsFieldType.String },
        { source_name: '_ingested_at', name: '_ingested_at', type: AnalyticsFieldType.Timestamp },
      ],
    });

    expect(JSON.parse(template)).toEqual([{ physical: '' }]);
  });

  test('holds one empty row when the table declares no columns', () => {
    expect(JSON.parse(buildRowsTemplate({ ...table, columns: undefined }))).toEqual([{}]);
  });
});

describe('parseRowsJson', () => {
  test('returns the rows of a non-empty array of objects', () => {
    expect(parseRowsJson('[{"a":1},{"a":2}]')).toEqual([{ a: 1 }, { a: 2 }]);
  });

  test.each(['', '[', '{"a":1}', '[]', '[1]', '[null]', '[[]]', '[{"a":1},"b"]', 'null'])(
    'returns null for the text %j',
    (json) => {
      expect(parseRowsJson(json)).toBeNull();
    },
  );
});
