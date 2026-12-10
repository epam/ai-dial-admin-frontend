import type { AnalyticsOperations, SDKRequestInit } from '@epam/ai-dial-typescript-sdk';

export type AnalyticsSdkParseAs = 'text' | 'blob' | 'stream';

export type AnalyticsSdkCallInit = Omit<SDKRequestInit, 'body' | 'params'> & {
  headers: Record<string, string>;
  parseAs: AnalyticsSdkParseAs;
  signal?: AbortSignal;
};

export interface AnalyticsSdkResult {
  data?: unknown;
  error?: unknown;
  response: Response;
}

export type AnalyticsSdkCall = (init: AnalyticsSdkCallInit) => Promise<AnalyticsSdkResult>;

export interface AnalyticsSdkSuccess {
  data: unknown;
  response: Response;
  etag: string | undefined;
}

export type Wire<T> = T extends string
  ? `${T}`
  : T extends readonly (infer Item)[]
    ? Wire<Item>[]
    : T extends object
      ? { [Key in keyof T]: Wire<T[Key]> }
      : T;

export type PipelinesListQuery = NonNullable<AnalyticsOperations['listPipelines']['parameters']['query']>;

export type IngestFailuresQuery = NonNullable<AnalyticsOperations['listDataSyncFailures']['parameters']['query']>;

export type CatalogImportQuery = AnalyticsOperations['importCatalog']['parameters']['query'];
