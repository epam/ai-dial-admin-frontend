import { AnalyticsTable } from '@/src/models/analytics/table';

export enum ConnectSection {
  Authentication = 'authentication',
  ReadData = 'read-data',
  ReadAccess = 'read-access',
  ReadPython = 'read-python',
  ReadCurl = 'read-curl',
  ReadFlight = 'read-flight',
  WriteData = 'write-data',
  WriteAccess = 'write-access',
  WritePython = 'write-python',
  WriteCurl = 'write-curl',
  WriteFormats = 'write-formats',
  WriteTroubleshooting = 'write-troubleshooting',
  WriteManualInsert = 'write-manual-insert',
}

export interface ConnectSectionGroup {
  id: ConnectSection;
  children: ConnectSection[];
}

export interface ConnectSectionOffset {
  id: ConnectSection;
  top: number;
}

export interface ConnectScrollPosition {
  scrollTop: number;
  clientHeight: number;
  scrollHeight: number;
}

export type RegisterHeading = (id: ConnectSection, heading: HTMLElement | null) => void;

// The two tables an enrichment's read note has to name apart: the enrichment whose page this is, and
// the table its query actually reads. Naming both is what keeps the note free of an ambiguous "that
// table".
export interface ConnectEnrichmentRead {
  name: string;
  sourceTable: string;
}

// An enrichment whose payload names the source table its query has to read. Narrowing to it is what
// keeps `source_table` from having to be re-checked — or interpolated as `undefined` — downstream.
export type EnrichmentReadTable = AnalyticsTable & { source_table: string };

// A value-format rule the panel states against the columns it applies to. Which rules exist is fixed;
// which appear for a given table is derived from its declared column types.
export enum ConnectFormatRule {
  Timestamp = 'timestamp',
  Date = 'date',
  Decimal = 'decimal',
  Array = 'array',
  Map = 'map',
}

// A row value in a generated snippet, before it is serialized into a language's literal syntax.
export type SnippetValue = string | number | boolean | SnippetValue[] | Record<string, string>;

export type SnippetRow = Record<string, SnippetValue>;

export interface ConnectFormatNote {
  rule: ConnectFormatRule;
  columns: string[];
}

// The endpoints a copied snippet points at. Kept as one object so the two URLs cannot be swapped at a
// call site; they are unrelated addresses — different scheme, port, and often host.
export interface ConnectEndpoints {
  baseUrl: string;
  flightUri: string;
}

export interface ConnectSnippets {
  auth: string;
  restEndpoint: string;
  pythonWrite: string;
  curlWrite: string;
  pythonRead: string;
  curlRead: string;
  flightInstall: string;
  flightRead: string;
}
