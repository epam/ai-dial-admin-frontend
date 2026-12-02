import { TabItem, TabStatus } from '@epam/ai-dial-ui-kit';
import { ColDef, GridApi, GridOptions, ICellRendererParams, IRowNode, RowClassParams } from 'ag-grid-community';

import {
  getActionClassName,
  getComponentActionColumn,
} from '@/src/components/ImportConfig/ConfigurationPreview/ConfigurationPreview.utils';
import FormattedValueCellRenderer from '@/src/components/Grid/CellRenderers/FormattedValueCellRenderer';
import {
  AnalyticsImportEffectItem,
  AnalyticsImportRow,
} from '@/src/components/ImportConfig/ConfigurationPreview/models';
import { ACTION_COLUMN } from '@/src/constants/ag-grid';
import { getCompareChangesOperation } from '@/src/constants/grid-columns/actions';
import { BasicI18nKey, ImportI18nKey } from '@/src/constants/i18n';
import {
  CatalogAccessImportEntry,
  CatalogImportEffect,
  CatalogImportEntry,
  CatalogImportPreview,
  CatalogImportResult,
} from '@/src/models/analytics/catalog-import';
import { ActivityAuditResourceType } from '@/src/types/activity-audit';
import {
  AnalyticsImportPreviewTab,
  CatalogAccessImportAction,
  CatalogAccessImportStatus,
  CatalogImportAction,
  CatalogImportEffectKind,
  CatalogImportStatus,
  CatalogNotAppliedKind,
  CatalogPlannedChangeOp,
} from '@/src/types/analytics/import';
import { ImportConfigurationAction } from '@/src/types/import';
import { getTabStatusProps } from '@/src/utils/tabs/utils';

const TAB_LABEL_KEYS: Record<AnalyticsImportPreviewTab, string> = {
  [AnalyticsImportPreviewTab.TABLES]: ImportI18nKey.AnalyticsTables,
  [AnalyticsImportPreviewTab.PIPELINES]: ImportI18nKey.AnalyticsPipelines,
  [AnalyticsImportPreviewTab.REQUIRED_SYSTEM_TABLES]: ImportI18nKey.AnalyticsRequiredSystemTables,
  [AnalyticsImportPreviewTab.ACCESS]: ImportI18nKey.AnalyticsAccess,
};

export const ANALYTICS_IMPORT_TAB_RESOURCE: Record<AnalyticsImportPreviewTab, ActivityAuditResourceType> = {
  [AnalyticsImportPreviewTab.TABLES]: ActivityAuditResourceType.TABLE,
  [AnalyticsImportPreviewTab.PIPELINES]: ActivityAuditResourceType.PIPELINE,
  [AnalyticsImportPreviewTab.REQUIRED_SYSTEM_TABLES]: ActivityAuditResourceType.TABLE,
  [AnalyticsImportPreviewTab.ACCESS]: ActivityAuditResourceType.TABLE,
};

// Create and Skip reuse the admin action column's title-case values and its styling; Fail is styled here.
const FAIL_ACTION_LABEL = 'Fail';

const ACTION_LABELS: Record<CatalogImportAction, string> = {
  [CatalogImportAction.CREATE]: ImportConfigurationAction.CREATE,
  [CatalogImportAction.UPDATE]: ImportConfigurationAction.UPDATE,
  [CatalogImportAction.SKIP]: ImportConfigurationAction.SKIP,
  [CatalogImportAction.FAIL]: FAIL_ACTION_LABEL,
};

const ACCESS_ACTION_LABELS: Record<CatalogAccessImportAction, string> = {
  [CatalogAccessImportAction.CREATE]: ImportConfigurationAction.CREATE,
  [CatalogAccessImportAction.REPLACE]: ImportConfigurationAction.UPDATE,
  [CatalogAccessImportAction.SKIP]: ImportConfigurationAction.SKIP,
  [CatalogAccessImportAction.FAIL]: FAIL_ACTION_LABEL,
};

const ACCESS_STATUS_LABEL_KEYS: Record<CatalogAccessImportStatus, string> = {
  [CatalogAccessImportStatus.CREATED]: ImportI18nKey.AnalyticsStatusCreated,
  [CatalogAccessImportStatus.REPLACED]: ImportI18nKey.AnalyticsStatusReplaced,
  [CatalogAccessImportStatus.SKIPPED]: ImportI18nKey.AnalyticsStatusSkipped,
  [CatalogAccessImportStatus.ROLLED_BACK]: ImportI18nKey.AnalyticsStatusRolledBack,
};

const STATUS_LABEL_KEYS: Record<CatalogImportStatus, string> = {
  [CatalogImportStatus.CREATED]: ImportI18nKey.AnalyticsStatusCreated,
  [CatalogImportStatus.UPDATED]: ImportI18nKey.AnalyticsStatusUpdated,
  [CatalogImportStatus.SKIPPED]: ImportI18nKey.AnalyticsStatusSkipped,
  [CatalogImportStatus.ROLLED_BACK]: ImportI18nKey.AnalyticsStatusRolledBack,
  [CatalogImportStatus.ROLLBACK_FAILED]: ImportI18nKey.AnalyticsStatusRollbackFailed,
  [CatalogImportStatus.FAILED]: ImportI18nKey.AnalyticsStatusFailed,
};

const CHANGE_OP_LABEL_KEYS: Record<CatalogPlannedChangeOp, string> = {
  [CatalogPlannedChangeOp.UPDATE_TABLE]: ImportI18nKey.AnalyticsChangeUpdateTable,
  [CatalogPlannedChangeOp.ADD_COLUMN]: ImportI18nKey.AnalyticsChangeAddColumn,
  [CatalogPlannedChangeOp.UPDATE_COLUMN]: ImportI18nKey.AnalyticsChangeUpdateColumn,
  [CatalogPlannedChangeOp.DISABLE]: ImportI18nKey.AnalyticsChangeDisable,
  [CatalogPlannedChangeOp.REDECLARE]: ImportI18nKey.AnalyticsChangeRedeclare,
};

const NOT_APPLIED_LABEL_KEYS: Record<CatalogNotAppliedKind, string> = {
  [CatalogNotAppliedKind.EXTRA_COLUMN]: ImportI18nKey.AnalyticsKeptExtraColumn,
  [CatalogNotAppliedKind.COLUMN_ORDER]: ImportI18nKey.AnalyticsKeptColumnOrder,
  [CatalogNotAppliedKind.SENSITIVE_LOOSENING]: ImportI18nKey.AnalyticsKeptSensitiveLoosening,
  [CatalogNotAppliedKind.TARGET_OWNED]: ImportI18nKey.AnalyticsKeptTargetOwned,
};

const EFFECT_LABEL_KEYS: Record<CatalogImportEffectKind, string> = {
  [CatalogImportEffectKind.GENERATION_BUMP]: ImportI18nKey.AnalyticsEffectGenerationBump,
  [CatalogImportEffectKind.REBUILD_FROM_ZERO]: ImportI18nKey.AnalyticsEffectRebuildFromZero,
  [CatalogImportEffectKind.REARM_REQUIRED]: ImportI18nKey.AnalyticsEffectRearmRequired,
  [CatalogImportEffectKind.EXISTING_ROWS_NOT_REDERIVED]: ImportI18nKey.AnalyticsEffectExistingRowsNotRederived,
};

const translateOrRaw = <K extends string>(keys: Record<K, string>, value: K, t: (key: string) => string): string => {
  const key = keys[value];
  return key ? t(key) : value;
};

type AnalyticsImportObjectTab = Exclude<AnalyticsImportPreviewTab, AnalyticsImportPreviewTab.ACCESS>;

const getEntries = (
  source: CatalogImportPreview | CatalogImportResult,
): Record<AnalyticsImportObjectTab, CatalogImportEntry[]> => ({
  [AnalyticsImportPreviewTab.TABLES]: source.tables ?? [],
  [AnalyticsImportPreviewTab.PIPELINES]: source.pipelines ?? [],
  [AnalyticsImportPreviewTab.REQUIRED_SYSTEM_TABLES]: source.required_system_tables ?? [],
});

const getDiffersLabel = (entry: CatalogImportEntry, t: (key: string) => string): string | undefined => {
  if (entry.metadata_only) return t(ImportI18nKey.AnalyticsMetadataOnly);
  if (entry.differs) return t(ImportI18nKey.AnalyticsDiffers);
  return void 0;
};

const getCanEnableLabel = (entry: CatalogImportEntry, t: (key: string) => string): string | undefined => {
  if (entry.armable == null) return void 0;
  const label = t(entry.armable ? BasicI18nKey.Yes : BasicI18nKey.No);
  return entry.arm_problems?.length ? `${label}: ${entry.arm_problems.join('; ')}` : label;
};

const getStatusLabel = (entry: CatalogImportEntry, t: (key: string) => string): string | undefined => {
  if (!entry.status) return void 0;
  const key = STATUS_LABEL_KEYS[entry.status];
  return key ? t(key) : entry.status;
};

const getChangesLabel = (entry: CatalogImportEntry, t: (key: string) => string): string =>
  (entry.changes ?? [])
    .map(({ op, name, fields }) =>
      [translateOrRaw(CHANGE_OP_LABEL_KEYS, op, t), name, (fields ?? []).join(', ')].filter(Boolean).join(' '),
    )
    .join('; ');

const getKeptLabel = (entry: CatalogImportEntry, t: (key: string) => string): string =>
  (entry.not_applied ?? [])
    .map(({ kind, name, reason }) => {
      const label = `${translateOrRaw(NOT_APPLIED_LABEL_KEYS, kind, t)} ${name}`;
      return reason ? `${label}: ${reason}` : label;
    })
    .join('; ');

const toRow = (entry: CatalogImportEntry, t: (key: string) => string): AnalyticsImportRow => ({
  name: entry.name,
  action: ACTION_LABELS[entry.import_action] ?? entry.import_action,
  problems: (entry.problems ?? []).join('; '),
  canEnable: getCanEnableLabel(entry, t),
  differs: getDiffersLabel(entry, t),
  changes: getChangesLabel(entry, t),
  kept: getKeptLabel(entry, t),
  status: getStatusLabel(entry, t),
  isInvalid: entry.import_action === CatalogImportAction.FAIL || !!entry.problems?.length,
  entry,
});

const getAccessStatusLabel = (entry: CatalogAccessImportEntry, t: (key: string) => string): string | undefined => {
  if (!entry.status) return void 0;
  const key = ACCESS_STATUS_LABEL_KEYS[entry.status];
  return key ? t(key) : entry.status;
};

const toAccessRow = (entry: CatalogAccessImportEntry, t: (key: string) => string): AnalyticsImportRow => ({
  name: `${entry.table} / ${entry.role}`,
  table: entry.table,
  role: entry.role,
  action: ACCESS_ACTION_LABELS[entry.import_action] ?? entry.import_action,
  problems: (entry.problems ?? []).join('; '),
  ineffectiveGrants: (entry.ineffective_grants ?? []).map((grant) => grant.message).join('; '),
  status: getAccessStatusLabel(entry, t),
  isInvalid: entry.import_action === CatalogAccessImportAction.FAIL || !!entry.problems?.length,
  entry,
});

export const getAnalyticsImportRows = (
  source: CatalogImportPreview | CatalogImportResult,
  t: (key: string) => string,
): Record<AnalyticsImportPreviewTab, AnalyticsImportRow[]> => {
  const entries = getEntries(source);
  return {
    [AnalyticsImportPreviewTab.ACCESS]: (source.access ?? []).map((e) => toAccessRow(e, t)),
    [AnalyticsImportPreviewTab.TABLES]: entries[AnalyticsImportPreviewTab.TABLES].map((e) => toRow(e, t)),
    [AnalyticsImportPreviewTab.PIPELINES]: entries[AnalyticsImportPreviewTab.PIPELINES].map((e) => toRow(e, t)),
    [AnalyticsImportPreviewTab.REQUIRED_SYSTEM_TABLES]: entries[AnalyticsImportPreviewTab.REQUIRED_SYSTEM_TABLES].map(
      (e) => toRow(e, t),
    ),
  };
};

export const getAnalyticsImportTabs = (
  rows: Record<AnalyticsImportPreviewTab, AnalyticsImportRow[]>,
  t: (key: string) => string,
): TabItem[] =>
  Object.values(AnalyticsImportPreviewTab)
    .filter((id) => id !== AnalyticsImportPreviewTab.ACCESS || rows[id].length > 0)
    .map((id) => ({
      id,
      label: t(TAB_LABEL_KEYS[id]),
      ...getTabStatusProps(t, rows[id].some((row) => row.isInvalid) ? TabStatus.Error : undefined),
    }));

const column = (field: string, headerName: string): ColDef => ({ field, colId: field, headerName });

const textColumn = (field: string, headerName: string): ColDef => ({
  ...column(field, headerName),
  cellRenderer: FormattedValueCellRenderer,
});

const ACTION_COLUMN_DEF: ColDef = {
  ...getComponentActionColumn(),
  cellRendererParams: (params: ICellRendererParams) => ({
    statusClassName: params.value === FAIL_ACTION_LABEL ? 'bg-control-error' : getActionClassName(params.value),
  }),
};

export const getAnalyticsImportColDefs = (
  tab: AnalyticsImportPreviewTab,
  t: (key: string) => string,
  onCompare: (row?: AnalyticsImportRow) => void,
  hasResult: boolean,
): ColDef[] => {
  const columns: ColDef[] =
    tab === AnalyticsImportPreviewTab.ACCESS
      ? [
          ACTION_COLUMN_DEF,
          column('table', t(ImportI18nKey.AnalyticsTable)),
          column('role', t(ImportI18nKey.AnalyticsRole)),
          column('problems', t(ImportI18nKey.AnalyticsProblems)),
          column('ineffectiveGrants', t(ImportI18nKey.AnalyticsIneffectiveGrants)),
        ]
      : [
          ACTION_COLUMN_DEF,
          column('name', t(ImportI18nKey.AnalyticsName)),
          column('problems', t(ImportI18nKey.AnalyticsProblems)),
        ];
  if (tab === AnalyticsImportPreviewTab.PIPELINES) {
    columns.push(column('canEnable', t(ImportI18nKey.AnalyticsCanEnable)));
  }
  if (tab === AnalyticsImportPreviewTab.TABLES || tab === AnalyticsImportPreviewTab.PIPELINES) {
    columns.push(
      column('differs', t(ImportI18nKey.AnalyticsDiffers)),
      textColumn('changes', t(ImportI18nKey.AnalyticsChanges)),
      textColumn('kept', t(ImportI18nKey.AnalyticsKept)),
    );
  }
  if (hasResult) {
    columns.push(column('status', t(ImportI18nKey.AnalyticsStatus)));
  }
  // Compare needs an existing object to compare against; a row the import would create has none.
  const compare = {
    ...getCompareChangesOperation(onCompare),
    hidden: (_: GridApi, node: IRowNode) => !(node.data as AnalyticsImportRow | undefined)?.entry.prev,
  };
  return [...columns, ACTION_COLUMN([compare])];
};

export const ANALYTICS_IMPORT_GRID_OPTIONS: GridOptions = {
  getRowClass: (params: RowClassParams) =>
    (params.data as AnalyticsImportRow | undefined)?.isInvalid ? 'ag-error-row' : void 0,
};

export const isAnalyticsImportBlocked = (
  preview: CatalogImportPreview | undefined,
  isReusedNamesAcknowledged: boolean,
): boolean => {
  if (!preview) return true;
  if (preview.validation_errors?.length) return true;
  const entries = Object.values(getEntries(preview)).flat();
  if (entries.some((entry) => entry.import_action === CatalogImportAction.FAIL)) return true;
  if (preview.access?.some((entry) => entry.import_action === CatalogAccessImportAction.FAIL)) return true;
  return entries.some((entry) => entry.reused_name) && !isReusedNamesAcknowledged;
};

export const getReusedNames = (preview: CatalogImportPreview | undefined): string[] =>
  preview
    ? Object.values(getEntries(preview))
        .flat()
        .filter((e) => e.reused_name)
        .map((e) => e.name)
    : [];

export const hasFailRow = (preview: CatalogImportPreview | undefined): boolean =>
  !!preview &&
  Object.values(getEntries(preview))
    .flat()
    .some((e) => e.import_action === CatalogImportAction.FAIL);

export const hasNoTablesOrPipelines = (preview: CatalogImportPreview): boolean =>
  !preview.tables?.length && !preview.pipelines?.length;

export const hasPlannedChanges = (preview: CatalogImportPreview | undefined): boolean =>
  !!preview &&
  Object.values(getEntries(preview))
    .flat()
    .some((e) => !!e.changes?.length);

export const getAnalyticsImportEffects = (
  source: CatalogImportPreview | CatalogImportResult | undefined,
  t: (key: string) => string,
): AnalyticsImportEffectItem[] => {
  if (!source) return [];
  const unique = new Map<string, CatalogImportEffect>();
  Object.values(getEntries(source))
    .flat()
    .flatMap((e) => e.effects ?? [])
    .forEach((effect) => unique.set(`${effect.pipeline}:${effect.kind}`, effect));
  return [...unique.values()].map(({ pipeline, kind }) => ({
    pipeline,
    label: translateOrRaw(EFFECT_LABEL_KEYS, kind, t),
  }));
};
