import { ConnectFormatRule, ConnectSection, SnippetValue } from '@/src/components/Analytics/Tables/ConnectPanel/models';
import { AnalyticsTablesI18nKey } from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';

// Shown in place of the endpoint when the deployment configures no public Analytics URL. Deliberately
// not a plausible host: a copied snippet should fail on an obviously unreplaced placeholder rather than
// on a DNS lookup the reader has to diagnose.
export const ANALYTICS_BASE_URL_PLACEHOLDER = '<analytics-base-url>';

// The Flight endpoint cannot be derived from the REST one: different scheme, a separately exposed
// port, and usually a different host.
export const ANALYTICS_FLIGHT_SQL_URL_PLACEHOLDER = 'grpc://<analytics-host>:32010';

export const DIAL_ANALYTICS_BASE_URL_ENV = 'DIAL_ANALYTICS_BASE_URL';
export const DIAL_API_KEY_ENV = 'DIAL_API_KEY';
export const DIAL_ANALYTICS_FLIGHT_SQL_URL_ENV = 'DIAL_ANALYTICS_FLIGHT_SQL_URL';

// The row limit the generated read snippets carry. The REST surface applies this same value when a
// query omits a limit, so an explicit one changes nothing but shows the reader where to raise it.
export const READ_SNIPPET_LIMIT = 100;

// Mock literals, one per column type, chosen so a copied row is valid input for that type.
// Three are not the obvious choice and are load-bearing:
//   Decimal   — a string, so the digits reach the store intact rather than through a JSON float.
//   Timestamp — ISO-8601 with a `T` separator and an explicit zone; the insert path rejects a space
//               separator, a missing zone, a bare date, and an epoch number.
//   Enum      — unreachable in practice, and deliberately not a plausible value: an enum column's sample
//               comes from its own declared domain (see `sampleFor`), because no fixed literal can be
//               inside a domain the column chooses. This entry exists because the map is exhaustive over
//               the type enum, and is reached only by a column declaring no values at all.
export const ANALYTICS_FIELD_TYPE_SAMPLE: Record<AnalyticsFieldType, SnippetValue> = {
  [AnalyticsFieldType.Uuid]: '8f14e45f-ceea-4d1b-a1c0-9c1e6d3b7a52',
  [AnalyticsFieldType.String]: 'example',
  [AnalyticsFieldType.Integer]: 42,
  [AnalyticsFieldType.Long]: 42,
  [AnalyticsFieldType.Decimal]: '94.25',
  [AnalyticsFieldType.Boolean]: true,
  [AnalyticsFieldType.Date]: '2026-01-15',
  [AnalyticsFieldType.Timestamp]: '2026-01-15T10:00:00.000Z',
  [AnalyticsFieldType.Object]: {},
  [AnalyticsFieldType.Array]: [],
  [AnalyticsFieldType.Enum]: 'example',
  // One entry rather than none, so the snippet shows the bag's shape: string keys to string values.
  [AnalyticsFieldType.Map]: { key: 'value' },
};

// The column types that carry a value-format rule worth stating. A type absent from this map produces
// no guidance, which is what keeps a table of strings and integers free of format prose.
export const ANALYTICS_FIELD_TYPE_FORMAT_RULE: Partial<Record<AnalyticsFieldType, ConnectFormatRule>> = {
  [AnalyticsFieldType.Timestamp]: ConnectFormatRule.Timestamp,
  [AnalyticsFieldType.Date]: ConnectFormatRule.Date,
  [AnalyticsFieldType.Decimal]: ConnectFormatRule.Decimal,
  [AnalyticsFieldType.Array]: ConnectFormatRule.Array,
  [AnalyticsFieldType.Map]: ConnectFormatRule.Map,
};

// Order the notes render in, independent of column order, so two tables with the same types read the
// same way.
export const CONNECT_FORMAT_RULE_ORDER: ConnectFormatRule[] = [
  ConnectFormatRule.Timestamp,
  ConnectFormatRule.Date,
  ConnectFormatRule.Decimal,
  ConnectFormatRule.Array,
  ConnectFormatRule.Map,
];

// Platform-owned columns: the backend fills them and rejects a row that names one.
export const PLATFORM_COLUMN_PREFIX = '_';

export const CONNECT_SECTION_TITLE_KEY: Record<ConnectSection, AnalyticsTablesI18nKey> = {
  [ConnectSection.Authentication]: AnalyticsTablesI18nKey.ConnectAuth,
  [ConnectSection.ReadData]: AnalyticsTablesI18nKey.ConnectReadData,
  [ConnectSection.ReadAccess]: AnalyticsTablesI18nKey.ConnectAccess,
  [ConnectSection.ReadPython]: AnalyticsTablesI18nKey.ConnectPython,
  [ConnectSection.ReadCurl]: AnalyticsTablesI18nKey.ConnectCurl,
  [ConnectSection.ReadFlight]: AnalyticsTablesI18nKey.ConnectFlight,
  [ConnectSection.WriteData]: AnalyticsTablesI18nKey.ConnectWriteData,
  [ConnectSection.WriteAccess]: AnalyticsTablesI18nKey.ConnectAccess,
  [ConnectSection.WritePython]: AnalyticsTablesI18nKey.ConnectPython,
  [ConnectSection.WriteCurl]: AnalyticsTablesI18nKey.ConnectCurl,
  [ConnectSection.WriteFormats]: AnalyticsTablesI18nKey.ConnectDataFormats,
  [ConnectSection.WriteTroubleshooting]: AnalyticsTablesI18nKey.ConnectTroubleshooting,
  [ConnectSection.WriteManualInsert]: AnalyticsTablesI18nKey.ConnectManualInsert,
};
