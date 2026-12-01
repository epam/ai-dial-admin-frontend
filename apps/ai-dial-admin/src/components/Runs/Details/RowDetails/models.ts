import { NumericGridFilter, TextGridFilter } from '@/src/components/Grid/Filter/models';
import { MetricDeltaKind } from '@/src/components/Runs/Compare/ExecutionResults/utils/metric-utils';

export type RowDetailFieldFilter = TextGridFilter;

export type RowDetailValueFilter = TextGridFilter;

export type RowDetailDeltaFilter = NumericGridFilter;

/**
 * What a metric's `metricInfos` entry says about one run's value for a field. `error` is the leaf's own message
 * (`metricInfos[group][leaf].error`), or the group-level one written beside the leaf entries when the leaf has none.
 * `details` is whatever else the leaf entry holds — the keys a metric defines for itself, such as Set Comparison's
 * `true_positives` — serialized as text.
 */
export interface MetricFieldInfo {
  reason: string | null;
  logs: string | null;
  error: string | null;
  details: string | null;
}

export interface RowDetailField {
  fieldKey: string;
  label: string;
  primaryRaw: string | null;
  secondaryRaw: string | null;
  primaryFailed?: boolean;
  secondaryFailed?: boolean;
  primaryInfo?: MetricFieldInfo;
  secondaryInfo?: MetricFieldInfo;
  /** Only the overall score row carries these: each run's snapshotted threshold, for the above/below icon. */
  primaryThreshold?: number | null;
  secondaryThreshold?: number | null;
  diffKind: MetricDeltaKind;
  isNumeric: boolean;
  isScoreIndicator: boolean;
  isMetric: boolean;
}

/** The snapshotted score threshold of the opened row's run, and of the compared run in a comparison. */
export interface RowDetailScoreThresholds {
  primary?: number | null;
  compared?: number | null;
}

export interface RowDetailSection {
  key: string;
  label: string;
  rows: RowDetailField[];
}

/** Run-wide field union used so the pivot matches the grid schema on every row. */
export interface RowDetailFieldSchema {
  metricValues?: Record<string, Record<string, unknown>>;
  testCaseData?: Record<string, unknown>;
  extractedColumns?: Record<string, unknown>;
}

export enum PivotColumnWidthTier {
  Status = 'status',
  RunNumber = 'runNumber',
  Http = 'http',
  Duration = 'duration',
  Score = 'score',
  Default = 'default',
  Text = 'text',
}

/** One scored text chunk of a metric's `highlight` leaf. */
export interface MetricHighlightChunk {
  text: string;
  score: number;
  title?: string;
}

/** One named source (e.g. `corpus`) inside a highlight value, or an unnamed bare array. */
export interface MetricHighlightSource {
  key: string | null;
  chunks: MetricHighlightChunk[];
}

/** Parsed shape of a metric `highlight` value: one or more chunk arrays under optional keys. */
export interface MetricHighlight {
  sources: MetricHighlightSource[];
}

/** Where a run cell's file reference resolves for preview and download. */
export enum RunFileRefKind {
  Core = 'core',
  External = 'external',
  /** Eval Framework short ref `@ef/datasets/{id}/{fileName}`. */
  Dataset = 'dataset',
  /** Eval Framework short ref `@ef/suites/{id}/{fileName}`. */
  Suite = 'suite',
}

/** One file reference extracted from a pivot value cell. */
export interface RunFileRef {
  /** Original path or URL, without a `#page=` fragment. */
  href: string;
  /** Basename used in the files list and as the canvas title. */
  fileName: string;
  /** Extension including the leading dot, lowercased (e.g. `.pdf`). */
  extension: string;
  kind: RunFileRefKind;
  /** Path passed to `/api/files/preview` and `/api/files/download` (no `files/` prefix). Only for core refs. */
  corePath?: string;
  /** Dataset or suite id for `@ef/datasets|suites/{id}/…` refs. */
  entityId?: string;
  /**
   * Unique 1-based pages from `#page=N` fragments for this path, in the order they first appeared
   * in the cell. Absent when no fragment was present.
   */
  pages?: number[];
}
