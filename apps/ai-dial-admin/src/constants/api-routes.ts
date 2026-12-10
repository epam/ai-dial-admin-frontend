/**
 * Next.js API route paths. Use these instead of hardcoded strings for fetch, window.open, EventSource, etc.
 * For routes with dynamic segments or query params, append them when building the URL.
 */
export enum ApiRoute {
  AnalyticsQuery = '/api/analytics/query',
  AnalyticsQueryCsv = '/api/analytics/query/export-csv',
  AnalyticsQueryCsvStream = '/api/analytics/query/export-csv/stream',
  AuthMePicture = '/api/auth/me/picture',
  AuthSignin = '/api/auth/signin',
  DeploymentTryOut = '/api/deployments/try-out',
  Events = '/api/events',
  FilesDownload = '/api/files/download',
  FilesExternal = '/api/files/external',
  FilesImport = '/api/files/import',
  FilesPreview = '/api/files/preview',
  /** Lightweight Core existence check (metadata only — does not stream the file body). */
  FilesStat = '/api/files/stat',
  ProjectsDownload = '/api/projects/download',
  PromptsImport = '/api/prompts/import',
  RunsStatusStream = '/api/runs/status-stream',
  SkillsDownload = '/api/skills/download',
  SkillsPreview = '/api/skills/preview',
  Sse = '/api/sse',
  TestSuitesExport = '/api/test-suites/export',
  TestSuitesFilesDownload = '/api/test-suites/files/download',
  DatasetsExport = '/api/datasets/export',
  DatasetsFilesDownload = '/api/datasets/files/download',
  Themes = '/api/themes',
}
