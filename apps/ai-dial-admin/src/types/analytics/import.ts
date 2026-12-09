/** How an Analytics import treats an object that already exists. */
export enum CatalogResolutionPolicy {
  FAIL_IF_EXISTS = 'FAIL_IF_EXISTS',
  SKIP_IF_EXISTS = 'SKIP_IF_EXISTS',
  OVERWRITE = 'OVERWRITE',
}

export enum CatalogImportAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  SKIP = 'SKIP',
  FAIL = 'FAIL',
}

export enum CatalogAccessImportAction {
  CREATE = 'CREATE',
  REPLACE = 'REPLACE',
  SKIP = 'SKIP',
  FAIL = 'FAIL',
}

export enum CatalogAccessImportStatus {
  CREATED = 'created',
  REPLACED = 'replaced',
  SKIPPED = 'skipped',
  ROLLED_BACK = 'rolled_back',
}

export enum CatalogImportOutcome {
  COMPLETED = 'completed',
  ROLLED_BACK = 'rolled_back',
  ROLLBACK_FAILED = 'rollback_failed',
}

export enum CatalogImportStatus {
  CREATED = 'created',
  UPDATED = 'updated',
  SKIPPED = 'skipped',
  ROLLED_BACK = 'rolled_back',
  ROLLBACK_FAILED = 'rollback_failed',
  FAILED = 'failed',
}

export enum CatalogPlannedChangeOp {
  UPDATE_TABLE = 'update_table',
  ADD_COLUMN = 'add_column',
  UPDATE_COLUMN = 'update_column',
  DISABLE = 'disable',
  REDECLARE = 'redeclare',
}

export enum CatalogNotAppliedKind {
  EXTRA_COLUMN = 'extra_column',
  COLUMN_ORDER = 'column_order',
  SENSITIVE_LOOSENING = 'sensitive_loosening',
  TARGET_OWNED = 'target_owned',
}

export enum CatalogImportEffectKind {
  GENERATION_BUMP = 'generation_bump',
  REBUILD_FROM_ZERO = 'rebuild_from_zero',
  REARM_REQUIRED = 'rearm_required',
  EXISTING_ROWS_NOT_REDERIVED = 'existing_rows_not_rederived',
}

export enum AnalyticsImportPreviewTab {
  TABLES = 'tables',
  PIPELINES = 'pipelines',
  REQUIRED_SYSTEM_TABLES = 'required-system-tables',
  ACCESS = 'access',
}
