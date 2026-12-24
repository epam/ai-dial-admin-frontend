'use client';

import { Dispatch, FC, SetStateAction, useCallback, useEffect, useMemo, useState } from 'react';

import { useRouter } from 'next/navigation';

import classNames from 'classnames';
import { ConfirmationPopupVariant, ConfirmationPopup, EllipsisTooltip } from '@epam/ai-dial-ui-kit';

import { IconPlugConnected } from '@tabler/icons-react';

import {
  defineTableSchema,
  deleteTable,
  getTable,
  getTables,
  saveTableSchemaDraft,
  updateTable,
  updateTableSchema,
} from '@/src/app/[lang]/tables/actions';
import IdentityTag from '@/src/components/Analytics/Common/IdentityTag';
import ClampedDescription from '@/src/components/Analytics/Tables/ClampedDescription';
import ConnectPanel from '@/src/components/Analytics/Tables/ConnectPanel/ConnectPanel';
import { isEnrichmentRead } from '@/src/components/Analytics/Tables/ConnectPanel/connect-snippets';
import {
  buildDraftDocument,
  formatDraftDocument,
  splitDraftDocument,
} from '@/src/components/Analytics/Tables/draft-document';
import AccessTab from '@/src/components/Analytics/Tables/access/AccessTab';
import RolePanel from '@/src/components/Analytics/Tables/access/RolePanel';
import { useRolePanel } from '@/src/components/Analytics/Tables/access/use-role-panel';
import { useTableAccess } from '@/src/components/Analytics/Tables/access/use-table-access';
import RestrictedBadge from '@/src/components/Analytics/Tables/RestrictedBadge';
import TableAudit from '@/src/components/Analytics/Tables/TableAudit';
import TableColumnPanel from '@/src/components/Analytics/Tables/TableColumnPanel';
import TableProperties from '@/src/components/Analytics/Tables/TableProperties';
import TableStatusBadge from '@/src/components/Analytics/Tables/TableStatusBadge';
import { TABLE_TYPE_LABEL } from '@/src/components/Analytics/Tables/constants';
import { KeyedEnrichments, RestrictionKind } from '@/src/components/Analytics/Tables/models';
import { useDraftSchemaForm } from '@/src/components/Analytics/Tables/use-draft-schema-form';
import { useLiveColumnsForm } from '@/src/components/Analytics/Tables/use-live-columns-form';
import {
  buildDraftSchemaDto,
  createDraftSchemaForm,
  getKeyedEnrichments,
} from '@/src/components/Analytics/Tables/utils';
import DetailPage from '@/src/components/Common/PageTemplates/DetailPage';
import CopyButton from '@/src/components/Common/CopyButton/CopyButton';
import AdaptiveHeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/AdaptiveHeaderActions';
import { AdaptiveHeaderAction } from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/models';
import ChangedEntityButtons from '@/src/components/EntityHeaderControls/Buttons/ChangedEntityButtons';
import { showEditorErrorNotifications } from '@/src/components/EntityHeaderControls/Buttons/utils';
import DetailHeader from '@/src/components/EntityHeaderControls/DetailHeader';
import JsonToggle from '@/src/components/EntityHeaderControls/JsonToggle/JsonToggle';
import HeaderTabs from '@/src/components/EntityHeaderControls/Tabs/HeaderTabs';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { useAnalyticsTablePermissions } from '@/src/hooks/use-analytics-table-permissions';
import { AnalyticsTablesI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useAppContext } from '@/src/context/AppContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useI18n } from '@/src/locales/client';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import {
  AnalyticsSchemaPatch,
  AnalyticsTable,
  AnalyticsTableColumn,
  AnalyticsTableType,
  DraftSchemaDto,
  DraftTableDocument,
  TableStatus,
} from '@/src/models/analytics/table';
import { ServerActionResponse } from '@/src/models/server-action';
import { ApplicationRoute } from '@/src/types/routes';
import { accessTab, auditTab, EntityViewTab, propertiesTab } from '@/src/utils/tabs/utils';
import { isEqualSkippingUndefined } from '@/src/utils/is-equals-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';

interface Props {
  name: string;
  initialTable: AnalyticsTable;
  // The endpoints an external client would call, from ANALYTICS_PUBLIC_URL and
  // ANALYTICS_FLIGHT_SQL_PUBLIC_URL; blank when unconfigured, which makes the generated snippets fall
  // back to a visible placeholder.
  apiBaseUrl: string;
  flightUri: string;
}

const TableDetailView: FC<Props> = ({ name, initialTable, apiBaseUrl, flightUri }) => {
  const t = useI18n();
  const router = useRouter();
  const { showNotification } = useNotification();
  // `/tables/[id]` has no feature-flag guard, so a bookmarked link reaches this view on an install with
  // analytics off. Gating the tab strip here is what keeps the Audit tab — and its activity request —
  // out of that install.
  const { featureFlags } = useAppContext();
  const { dispatch, jsonErrors } = useSaveValidationContext();

  const [table, setTable] = useState<AnalyticsTable>(initialTable);
  const [activeTab, setActiveTab] = useState<EntityViewTab>(EntityViewTab.Properties);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isPublishConfirmOpen, setIsPublishConfirmOpen] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const [sourceTable, setSourceTable] = useState<AnalyticsTable | null>(null);
  const [keyedEnrichments, setKeyedEnrichments] = useState<KeyedEnrichments>({});
  const [enrichments, setEnrichments] = useState<AnalyticsTable[]>([]);
  const [hasEnrichmentsFailed, setHasEnrichmentsFailed] = useState(false);
  const [isEditorEnabled, setIsEditorEnabled] = useState(false);
  const [draftDocument, setDraftDocument] = useState<DraftTableDocument | null>(null);

  const isSystem = Boolean(table.system);
  // An enrichment's rows come from the enrichment process, so the write half of Connect never applies
  // to one. The read half does: its columns are queryable as table-qualified fields on its source
  // table, which is why Connect needs that table to be named before it can offer anything.
  const isEnrichment = table.type === AnalyticsTableType.Enrichment;
  const canConnect = !isEnrichment || isEnrichmentRead(table);
  const isActive = table.status === TableStatus.Active;
  // While an ACTIVE table's definition is shown as JSON, the header offers only copying it and leaving the view.
  const isJsonViewOnly = isActive && isEditorEnabled;
  const { canDelete, canModify, canWrite, canManageRoles, isRowsRestricted, isColumnsRestricted } =
    useAnalyticsTablePermissions(table);
  // Read with the view: the tab's presence depends on it.
  const access = useTableAccess(name, canManageRoles && isActive && featureFlags.analyticsEnabled);
  const columns = useMemo(() => table.columns ?? [], [table.columns]);

  const draft = useDraftSchemaForm(table, sourceTable, t);
  const live = useLiveColumnsForm(table.columns);

  // The DTO the table's stored definition yields, turned into the same document shape the editor
  // seeds from — serves both as the document's unchanged baseline and as what Discard restores.
  const storedDocument = useMemo(() => buildDraftDocument(table, draft.baselineDto), [table, draft.baselineDto]);
  // Only meaningful once the document has been seeded; before that there is nothing to compare.
  const isDocumentChanged = Boolean(draftDocument) && !isEqualSkippingUndefined(draftDocument, storedDocument);
  // EntityJsonEditor forwards only a successful parse, so text the caller broke never reaches
  // draftDocument — without the markers there is no Discard to back out of it and no Save to be told
  // what is wrong.
  const hasJsonErrors = isEditorEnabled && Boolean(jsonErrors?.length);
  const isDraftChangeBarShown = !isActive && canModify && (draft.isChanged || isDocumentChanged || hasJsonErrors);
  const isLiveChangeBarShown = isActive && canModify && live.isChanged;
  const isChangeBarShown = isDraftChangeBarShown || isLiveChangeBarShown;

  // An enrichment's grain key is a column on its source table (draft: populates grain-key options;
  // active: backfills the pinned grain-key row's type/tag/display metadata, which the enrichment table's
  // own API response never exposes for that hidden column — see grainKeyRow below).
  useEffect(() => {
    if (table.type !== AnalyticsTableType.Enrichment || !table.source_table) {
      setSourceTable(null);
      return;
    }
    let cancelled = false;
    void getTable(table.source_table).then((read) => {
      if (!cancelled) setSourceTable(read?.response ?? null);
    });
    return () => {
      cancelled = true;
    };
  }, [table.type, table.source_table]);

  useEffect(() => {
    if (table.type !== AnalyticsTableType.Source || table.status !== TableStatus.Active) {
      setKeyedEnrichments({});
      setEnrichments([]);
      setHasEnrichmentsFailed(false);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const listing = await getTables();
        const names = (listing?.response ?? [])
          .filter((candidate) => candidate.type === AnalyticsTableType.Enrichment && candidate.source_table === name)
          .map((candidate) => candidate.name);
        const definitions = await Promise.all(names.map((enrichment) => getTable(enrichment)));
        if (!cancelled) {
          const read = definitions.flatMap((definition) => (definition?.response ? [definition.response] : []));
          setKeyedEnrichments(getKeyedEnrichments(name, read));
          setEnrichments(read);
          setHasEnrichmentsFailed(!listing?.success || read.length < names.length);
        }
      } catch {
        if (!cancelled) {
          setKeyedEnrichments({});
          setEnrichments([]);
          setHasEnrichmentsFailed(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [table.type, table.status, name]);

  const reload = useCallback(async (): Promise<AnalyticsTable | undefined> => {
    const read = await getTable(name);
    if (read?.response) setTable(read.response);
    return read?.response;
  }, [name]);

  const goToCatalog = () => router.push(ApplicationRoute.AnalyticsTables);

  const notifyFailed = useCallback(
    (res: ServerActionResponse) =>
      showNotification(getErrorNotification(t(AnalyticsTablesI18nKey.ActionFailed), res.errorMessage, res.requestId)),
    [showNotification, t],
  );

  const applyPatch = useCallback(
    async (patch: AnalyticsSchemaPatch): Promise<boolean> => {
      const res = await updateTableSchema(name, patch);
      if (res.success) {
        showNotification(getSuccessNotification(t(AnalyticsTablesI18nKey.SchemaUpdated)));
        await reload();
        return true;
      }
      notifyFailed(res);
      return false;
    },
    [name, reload, notifyFailed, showNotification, t],
  );

  const onDefineSchema = useCallback(
    async (dto: DraftSchemaDto): Promise<boolean> => {
      const res = await defineTableSchema(name, dto);
      if (res.success) {
        showNotification(getSuccessNotification(t(AnalyticsTablesI18nKey.TableActive)));
        // Before the reload, not after: the refreshed table reads ACTIVE, where the same toggle means
        // the read-only definition view, and an author who just materialized belongs on the live column
        // surface (design.md D1). Resetting first leaves no commit in which ACTIVE meets an open editor.
        setIsEditorEnabled(false);
        await reload();
        return true;
      }
      notifyFailed(res);
      return false;
    },
    [name, reload, notifyFailed, showNotification, t],
  );

  const onSubmitDefineSchema = () => {
    if (draft.canPublish) void onDefineSchema(draft.buildDto());
  };

  // The document carries catalog metadata the schema endpoint does not accept, so a save from the
  // editor is two requests in order: the metadata merge-patch first, and the schema only if it
  // succeeded — a schema call materializes the table, after which the metadata could still be edited
  // from the catalog, but a metadata failure hidden behind a materialized table could not.
  const onSubmitDocument = async (document: DraftTableDocument) => {
    const { update, schema } = splitDraftDocument(document);
    const res = await updateTable(name, update);
    if (!res.success) {
      notifyFailed(res);
      return;
    }
    await onDefineSchema(schema);
  };

  // After a save the table is what was stored, so the surface the author did not edit must follow it: it
  // still holds the stored state from before the save and would otherwise read as a change. The surface
  // the author edited keeps its own rows, ids and order.
  const syncSurfacesToSaved = (saved: AnalyticsTable) => {
    if (draftDocument)
      setDraftDocument(buildDraftDocument(saved, buildDraftSchemaDto(createDraftSchemaForm(saved), saved.type)));
    if (isEditorEnabled) draft.reset(saved);
  };

  const onSaveDraftSchema = async (dto: DraftSchemaDto): Promise<boolean> => {
    const res = await saveTableSchemaDraft(name, dto);
    if (!res.success) {
      notifyFailed(res);
      return false;
    }
    showNotification(getSuccessNotification(t(AnalyticsTablesI18nKey.DraftSaved)));
    const saved = await reload();
    if (saved) syncSurfacesToSaved(saved);
    return true;
  };

  const onSaveDraft = async () => {
    if (!isEditorEnabled) {
      if (draft.canSaveDraft) await onSaveDraftSchema(draft.buildDto());
      return;
    }
    if (jsonErrors?.length) {
      const errorNotifications = showEditorErrorNotifications(jsonErrors, showNotification, t);
      dispatch({ type: ValidationActionType.SetJsonEditorNotifications, errors: errorNotifications });
      return;
    }
    if (!draftDocument) return;
    const { update, schema } = splitDraftDocument(draftDocument);
    const res = await updateTable(name, update);
    if (!res.success) {
      notifyFailed(res);
      return;
    }
    await onSaveDraftSchema(schema);
  };

  // Editor mode's only client-side gate is that the document parses: EntityJsonEditor forwards a
  // successful parse only, so with markers present the stored document is the last good one and an
  // ungated publish would send stale content.
  const onTryToPublish = () => {
    if (isEditorEnabled && jsonErrors?.length) {
      const errorNotifications = showEditorErrorNotifications(jsonErrors, showNotification, t);
      dispatch({ type: ValidationActionType.SetJsonEditorNotifications, errors: errorNotifications });
      return;
    }
    setIsPublishConfirmOpen(true);
  };

  const onConfirmPublish = () => {
    setIsPublishConfirmOpen(false);
    if (!isEditorEnabled) {
      onSubmitDefineSchema();
      return;
    }
    if (draftDocument) void onSubmitDocument(draftDocument);
  };

  // Seeded on the first entry only. The document is the sole holder of hand-authored JSON — the column
  // form cannot represent `description`, `tag_order` or a pasted pass-through member — so re-seeding on
  // a later entry would silently discard it. An ACTIVE table's view reads `storedDocument` and never
  // `draftDocument`, so seeding there would only be dead state for `isDocumentChanged` to compare.
  const onToggleEditor = () => {
    if (!isActive && !draftDocument) setDraftDocument(buildDraftDocument(table, draft.buildDto()));
    setIsEditorEnabled((prev) => !prev);
  };

  // The dispatch has to precede the two resets: EntityJsonEditor keeps its editor id across the remount,
  // so a stale marker would otherwise hold the changed header up on its own. The active surface does not change: discarding while the editor is open leaves the
  // author in the editor, looking at the restored document.
  const onDiscard = () => {
    dispatch({ type: ValidationActionType.Reset });
    draft.reset();
    if (draftDocument) setDraftDocument(storedDocument);
  };

  const onSaveColumns = async () => {
    if (live.patch) await applyPatch(live.patch);
  };

  const onConfirmDelete = async () => {
    setConfirmOpen(false);
    const res = await deleteTable(name);
    if (res.success) {
      showNotification(getSuccessNotification(t(AnalyticsTablesI18nKey.Deleted)));
      goToCatalog();
    } else {
      notifyFailed(res);
    }
  };

  // The enrichment grain key is a hidden physical column (never part of `table.columns`, and the API
  // never exposes its type/tag/display metadata directly) — shown pinned to the top of the grid for
  // visibility, but it isn't a real editable column: it can't be renamed or dropped here. The backend
  // creates it with the same name and type as the matching column on the source table, so we backfill
  // its metadata from there; a source column later renamed/dropped just falls back to a bare name row.
  const grainKeyRow = useMemo<AnalyticsTableColumn | null>(() => {
    if (table.type !== AnalyticsTableType.Enrichment || !table.grain?.grain_key) return null;
    const grainKey = table.grain.grain_key;
    const sourceColumn = sourceTable?.columns?.find((c) => c.source_name === grainKey);
    return sourceColumn
      ? { ...sourceColumn, source_name: grainKey, name: grainKey }
      : { source_name: grainKey, name: grainKey, type: '' as AnalyticsFieldType };
  }, [table.type, table.grain, sourceTable]);

  // Audit is offered only on an active table: a table that was never materialized has no columns and no
  // recorded activities, so the tab could only ever be empty (design.md D12). FAILED and an unreported
  // status take the same branch as a draft — the branch that already renders the draft schema editor.
  // On an active table it needs no permission the detail view does not already require.
  const tabs = useMemo(
    () => [propertiesTab(t), ...(access.isTabOffered ? [accessTab(t)] : []), auditTab(t)],
    [t, access.isTabOffered],
  );
  // The selected tab can stop being offered (the access read was refused on a reload).
  const selectedTab = tabs.some((tab) => tab.id === activeTab) ? activeTab : EntityViewTab.Properties;

  const rolePanel = useRolePanel(isActive && selectedTab === EntityViewTab.Access && !isEditorEnabled);

  // `entity` is handed the document object exactly as EntityJsonEditor last produced it, and stored by
  // reference: the component keeps that same object in `lastEntityFromEditorRef` and skips its reseeding
  // effect while `entity` is identical to it. Deriving, cloning or normalizing the object here would make
  // every accepted keystroke a new reference, remounting Monaco and resetting the cursor — jsdom mocks
  // Monaco away, so no test in this repo can catch that (design.md D2).
  const draftEditor = (
    <div className="detail-page-json-editor flex min-h-0 flex-1 flex-col overflow-auto">
      {/* The cast is the shared component's own shape: `entity` is nullable but `setSelectedEntity` is
          not, and the editor only ever calls it with a parsed object, never with an updater. */}
      <EntityJsonEditor
        entity={draftDocument}
        setSelectedEntity={setDraftDocument as Dispatch<SetStateAction<DraftTableDocument>>}
      />
    </div>
  );

  const properties = (
    <TableProperties
      table={table}
      grainKeyRow={grainKeyRow}
      draft={draft}
      live={live}
      keyedEnrichments={keyedEnrichments}
      canModify={canModify}
    />
  );

  // The draft's two authoring surfaces are mutually exclusive: the toggle swaps the column-by-column
  // surface for the editable document and back.
  const draftSurface = isEditorEnabled ? draftEditor : properties;

  // The same object the memo at the top produced, handed over by reference: EntityJsonEditor keeps the
  // last `entity` it saw and remounts Monaco for any object that is not identical to it, so a
  // re-derivation, a clone or a spread here would remount on every parent render (design.md D3).
  // Read-only here is a rule, not a structure: `setDraftDocument` is in scope at this call site, so
  // nothing but discipline stops a writer prop being added. `readonly` alone is not enough — passing
  // `setSelectedEntity`, `setIsChanged` or `onChangeText` would make this surface editable (design.md D5).
  const definitionJson = (
    <div className="detail-page-json-editor flex min-h-0 flex-1 flex-col overflow-auto">
      <EntityJsonEditor entity={storedDocument} readonly />
    </div>
  );

  // A full JSON.stringify of the definition, re-derived only when the memoized document itself
  // changes — not on every one of this view's many unrelated re-renders (design.md D6).
  const copyValue = useMemo(() => formatDraftDocument(storedDocument), [storedDocument]);

  const tabbedBody = (
    <>
      {selectedTab === EntityViewTab.Properties && properties}
      {selectedTab === EntityViewTab.Access && (
        <div className="flex min-h-0 flex-1 flex-col">
          <AccessTab
            tableName={name}
            columns={columns}
            sourceTable={isEnrichment ? (table.source_table ?? '') : undefined}
            enrichments={enrichments}
            access={access}
            panel={rolePanel}
          />
        </div>
      )}
      {selectedTab === EntityViewTab.Audit && (
        <div className="flex min-h-0 flex-1 flex-col">
          <TableAudit table={table} />
        </div>
      )}
    </>
  );

  // With analytics disabled the Properties content is the whole body — no tab strip, and no Audit tab to
  // issue an analytics activity request from.
  const activeBody = featureFlags.analyticsEnabled ? tabbedBody : properties;
  // The read-only document takes over the whole body, tab strip included, so nothing of the page is left
  // reachable behind it. `activeTab` is untouched, which is what brings the reader back to the tab they
  // were on when the toggle goes off.
  const activeSurface = isEditorEnabled ? definitionJson : activeBody;
  const isColumnPanelShown =
    isActive && canModify && live.panel != null && !isEditorEnabled && selectedTab === EntityViewTab.Properties;

  const standingActions: AdaptiveHeaderAction[] = [];
  // Not permission-gated: a reader who cannot yet write is the one who needs to learn which role to ask
  // for. An enrichment gets the read-only panel — see canConnect.
  if (isActive && canConnect) {
    standingActions.push({
      id: 'connect',
      label: t(AnalyticsTablesI18nKey.Connect),
      icon: <IconPlugConnected {...BASE_BUTTON_ICON_PROPS} aria-hidden />,
      onClick: () => setConnectOpen(true),
      appearance: 'primary',
    });
  }
  if (!isActive && canModify) {
    standingActions.push({
      id: 'publish',
      label: t(ButtonsI18nKey.Publish),
      onClick: onTryToPublish,
      disabled: !isEditorEnabled && !draft.canPublish,
      appearance: 'primary',
    });
  }

  return (
    <DetailPage
      bodyClassName={classNames('flex flex-col', (isColumnPanelShown || rolePanel.target) && 'rounded-tr-xl')}
      header={
        <>
          <DetailHeader
            statusBadges={
              <>
                <TableStatusBadge status={table.status} />
                {isRowsRestricted && <RestrictedBadge kind={RestrictionKind.Rows} hasTooltip />}
                {isColumnsRestricted && <RestrictedBadge kind={RestrictionKind.Columns} hasTooltip />}
                <IdentityTag label={t(TABLE_TYPE_LABEL[table.type])} />
                {isSystem && <IdentityTag label={t(AnalyticsTablesI18nKey.SystemReadOnly)} />}
              </>
            }
          >
            {/* `isActive` alone, not `isActive && canConnect`: on an active table the JSON-editor toggle
            is always in the container, so an enrichment with no source table viewed by a caller with
            no permissions still gets actions. Every other child keeps its own gate. */}
            {(isActive || canDelete || canModify) && (
              <>
                {isDraftChangeBarShown && (
                  <ChangedEntityButtons
                    saveLabel={t(AnalyticsTablesI18nKey.SaveAsDraft)}
                    disableSave={!isEditorEnabled && !draft.canSaveDraft}
                    onDiscard={onDiscard}
                    onSave={onSaveDraft}
                  />
                )}
                {isLiveChangeBarShown && (
                  <ChangedEntityButtons
                    saveLabel={t(ButtonsI18nKey.Save)}
                    disableSave={false}
                    onDiscard={live.reset}
                    onSave={onSaveColumns}
                  />
                )}
                {isJsonViewOnly && (
                  <>
                    <CopyButton
                      buttonLabel={t(ButtonsI18nKey.Copy)}
                      valueLabel={t(AnalyticsTablesI18nKey.JsonDefinition)}
                      value={copyValue}
                    />
                    <JsonToggle isEditorEnabled={isEditorEnabled} onToggleEditor={onToggleEditor} />
                  </>
                )}
                {!isChangeBarShown && !isJsonViewOnly && (
                  <>
                    <AdaptiveHeaderActions
                      actions={{ trailing: standingActions }}
                      deleteAction={
                        canDelete
                          ? {
                              id: 'delete',
                              label: t(AnalyticsTablesI18nKey.DeleteTable),
                              onClick: () => setConfirmOpen(true),
                              appearance: 'danger',
                            }
                          : undefined
                      }
                    />
                    {/* Not permission-gated on an active table: it opens a read-only view of the stored
                      definition and writes nothing, and a system table is the one whose definition is most
                      often read as a document. */}
                    {(isActive || canModify) && (
                      <JsonToggle isEditorEnabled={isEditorEnabled} onToggleEditor={onToggleEditor} />
                    )}
                  </>
                )}
              </>
            )}
          </DetailHeader>
          {isActive && featureFlags.analyticsEnabled && (
            <div className="flex min-w-0">
              <HeaderTabs
                isEditorEnabled={isEditorEnabled}
                tabs={tabs}
                activeTab={selectedTab}
                onChangeActiveTab={setActiveTab}
              />
            </div>
          )}
        </>
      }
      aside={
        <>
          {isColumnPanelShown && (
            <TableColumnPanel table={table} live={live} keyedEnrichments={keyedEnrichments} canModify={canModify} />
          )}
          {rolePanel.target && (
            <RolePanel
              key={rolePanel.target.id}
              tableName={name}
              columns={columns}
              isSystem={isSystem}
              isEnrichment={isEnrichment}
              enrichments={enrichments}
              hasEnrichmentsFailed={hasEnrichmentsFailed}
              access={access}
              role={rolePanel.target.role}
              onStored={rolePanel.onStored}
              onDelete={rolePanel.requestRemoval}
              onClose={rolePanel.close}
            />
          )}
        </>
      }
      modals={
        <>
          {confirmOpen && (
            <ConfirmationPopup
              open={confirmOpen}
              variant={ConfirmationPopupVariant.Danger}
              header={t(AnalyticsTablesI18nKey.DeleteConfirmTitle)}
              description={
                <div className="flex flex-col gap-y-2">
                  <span>{t(AnalyticsTablesI18nKey.DeleteConfirmDescription)}</span>
                  <div className="flex flex-row items-center gap-x-1 text-primary dial-small-text">
                    <span className="text-secondary shrink-0">{t(AnalyticsTablesI18nKey.Name)}:</span>
                    <EllipsisTooltip text={name} />
                  </div>
                </div>
              }
              confirmLabel={t(AnalyticsTablesI18nKey.DeleteTable)}
              onConfirm={() => void onConfirmDelete()}
              onClose={() => setConfirmOpen(false)}
            />
          )}
          {isPublishConfirmOpen && (
            <ConfirmationPopup
              open={isPublishConfirmOpen}
              variant={ConfirmationPopupVariant.Info}
              header={t(AnalyticsTablesI18nKey.PublishConfirmTitle)}
              description={
                <div className="flex flex-col gap-y-2">
                  <span>{t(AnalyticsTablesI18nKey.PublishConfirmDescription)}</span>
                  <div className="flex flex-row items-center gap-x-1 text-primary dial-small-text">
                    <span className="text-secondary shrink-0">{t(AnalyticsTablesI18nKey.Name)}:</span>
                    <EllipsisTooltip text={name} />
                  </div>
                </div>
              }
              confirmLabel={t(ButtonsI18nKey.Publish)}
              onConfirm={onConfirmPublish}
              onClose={() => setIsPublishConfirmOpen(false)}
            />
          )}
          {connectOpen && (
            <ConnectPanel
              table={table}
              apiBaseUrl={apiBaseUrl}
              flightUri={flightUri}
              canWrite={canWrite}
              onClose={() => setConnectOpen(false)}
            />
          )}
        </>
      }
    >
      {/* Clamped rather than ellipsised: a description is written to be read, and a tooltip asks for a
              hover no keyboard can give. */}
      {table.description && !isActive && !isEditorEnabled && (
        <ClampedDescription text={table.description} className="mb-6 text-primary dial-small-text" />
      )}
      {isActive ? activeSurface : draftSurface}
    </DetailPage>
  );
};

export default TableDetailView;
