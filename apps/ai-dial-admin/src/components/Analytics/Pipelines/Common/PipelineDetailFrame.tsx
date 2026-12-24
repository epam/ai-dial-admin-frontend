'use client';

import { FC, ReactNode, useCallback, useEffect, useMemo, useState } from 'react';

import { ConfirmationPopup, ConfirmationPopupVariant } from '@epam/ai-dial-ui-kit';
import classNames from 'classnames';
import { IconAlertTriangleFilled } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';

import { deletePipeline, updatePipeline } from '@/src/app/[lang]/pipelines/actions';
import DetailPage from '@/src/components/Common/PageTemplates/DetailPage';
import BackfillDrawer from '@/src/components/Analytics/Common/BackfillSidebar/BackfillDrawer';
import PipelineBackfillBanner from '@/src/components/Analytics/Pipelines/Backfill/PipelineBackfillBanner';
import PipelineBackfillSidebar from '@/src/components/Analytics/Pipelines/Backfill/PipelineBackfillSidebar';
import { usePipelineBackfillEntry } from '@/src/components/Analytics/Pipelines/Backfill/use-pipeline-backfill-entry';
import PipelineAudit from '@/src/components/Analytics/Pipelines/PipelineAudit';
import PipelinePreview from '@/src/components/Analytics/Pipelines/Preview/PipelinePreview';
import { PREVIEW_SECTION_ANCHORS } from '@/src/components/Analytics/Pipelines/Preview/constants';
import { PreviewSection } from '@/src/components/Analytics/Pipelines/Preview/models';
import { usePipelinePreview } from '@/src/components/Analytics/Pipelines/Preview/use-pipeline-preview';
import PipelineGroups from '@/src/components/Analytics/Pipelines/Groups/PipelineGroups';
import PipelineRuntime from '@/src/components/Analytics/Pipelines/PipelineRuntime';
import DeletePipelinePopup from '@/src/components/Analytics/Pipelines/Common/DeletePipelinePopup';
import PipelineEnabledBadge from '@/src/components/Analytics/Pipelines/Common/PipelineEnabledBadge';
import PipelineReadOnlyFacts from '@/src/components/Analytics/Pipelines/Common/PipelineReadOnlyFacts';
import PipelinePauseBanner from '@/src/components/Analytics/Pipelines/Common/PipelinePauseBanner';
import PipelineRuntimeAlerts from '@/src/components/Analytics/Pipelines/Common/PipelineRuntimeAlerts';
import PipelineRuntimeBadge from '@/src/components/Analytics/Pipelines/Common/PipelineRuntimeBadge';
import { isRunnerDriven } from '@/src/components/Analytics/Pipelines/Common/use-paused-pipelines';
import {
  isGenerationBehind,
  pauseOf,
  runtimeStatusOfView,
} from '@/src/components/Analytics/Pipelines/Common/runtime-view';
import { usePipelineRuntimeView } from '@/src/components/Analytics/Pipelines/Common/use-pipeline-runtime-view';
import { hasDeadLetters } from '@/src/components/Analytics/Pipelines/Failures/failures';
import { usePipelineFailures } from '@/src/components/Analytics/Pipelines/Failures/use-pipeline-failures';
import { usePipelineResume } from '@/src/components/Analytics/Pipelines/Common/use-pipeline-resume';
import { PipelineFormState } from '@/src/components/Analytics/Pipelines/Common/use-pipeline-form';
import AdaptiveHeaderActions from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/AdaptiveHeaderActions';
import { AdaptiveHeaderAction } from '@/src/components/EntityHeaderControls/AdaptiveHeaderActions/models';
import ChangedEntityButtons from '@/src/components/EntityHeaderControls/Buttons/ChangedEntityButtons';
import DetailHeader from '@/src/components/EntityHeaderControls/DetailHeader';
import JsonToggle from '@/src/components/EntityHeaderControls/JsonToggle/JsonToggle';
import { showEditorErrorNotifications } from '@/src/components/EntityHeaderControls/Buttons/utils';
import HeaderTabs from '@/src/components/EntityHeaderControls/Tabs/HeaderTabs';
import EntityJsonEditor from '@/src/components/EntityTabs/JsonEditor/JsonEditor';
import { AnalyticsPipelinesI18nKey, BackfillI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { BASE_BUTTON_ICON_PROPS } from '@/src/constants/main-layout';
import { useAppContext } from '@/src/context/AppContext';
import { useNotification } from '@/src/context/NotificationContext';
import { useSaveValidationContext, ValidationActionType } from '@/src/context/SaveValidationContext';
import { useI18n } from '@/src/locales/client';
import { PipelineDraft } from '@/src/models/analytics/pipeline-ui';
import { ServerActionResponse } from '@/src/models/server-action';
import { Pipeline, TriggerKind } from '@/src/models/analytics/pipeline';
import { PipelineRuntimeStatus, RuntimeReadOutcome } from '@/src/models/analytics/pipeline-runtime';
import { ApplicationRoute } from '@/src/types/routes';
import { auditTab, EntityViewTab, groupsTab, previewTab, propertiesTab, runtimeTab } from '@/src/utils/tabs/utils';
import { isEqualSkippingUndefined } from '@/src/utils/is-equals-entity';
import { getErrorNotification, getSuccessNotification } from '@/src/utils/notification';
import { shouldShowPipelineBackfillBanner } from '@/src/utils/analytics/backfill';
import { buildPipelineDto, toPipelineDraft } from '@/src/utils/analytics/pipeline-dto';

type PipelineFormLike = PipelineFormState & { hasFieldErrors: boolean };

interface Props {
  pipeline: Pipeline;
  form: PipelineFormLike;
  children: ReactNode;
  /** Whether the runner tracks any group for the pipeline; see the detail page for why it is decided there. */
  hasGroups?: boolean;
}

// A predicate naming a sensitive column fails with 403 rather than the 422 a bad expression gets, and the
// two have different remedies — so the heading says which happened instead of reading as a rejected
// expression.
const FORBIDDEN = 403;

const PipelineDetailFrame: FC<Props> = ({ pipeline, form, children, hasGroups = false }) => {
  const t = useI18n();
  const router = useRouter();
  const { isFullAdmin, featureFlags } = useAppContext();
  const { showNotification } = useNotification();
  const { dispatch, jsonErrors } = useSaveValidationContext();

  const { draft, reset, buildDto, target } = form;

  const [isSaving, setIsSaving] = useState(false);
  const [isTogglePromptOpen, setIsTogglePromptOpen] = useState(false);
  const [isDeletePromptOpen, setIsDeletePromptOpen] = useState(false);
  const [isEditorEnabled, setIsEditorEnabled] = useState(false);
  const [documentSeed, setDocumentSeed] = useState<Pipeline | PipelineDraft | null>(null);
  const [activeTab, setActiveTab] = useState<EntityViewTab>(EntityViewTab.Properties);

  // The runner is a second upstream, read only for a caller who can act on it: it authorizes every one
  // of its endpoints on full-admin rights, so for anyone else there is nothing to present read-only.
  //
  // One read, not two. The pipeline's own runtime view states its state and carries the pause it is
  // under, where the page used to look itself up in two global listings — which the listing page still
  // reads, because it asks the same question about every row at once.
  const isRunnerRead = isRunnerDriven(pipeline.kind) && !!featureFlags.analyticsEnabled;
  const runtime = usePipelineRuntimeView(pipeline.name, isRunnerRead);
  const resume = usePipelineResume(pipeline.name, runtime.reload);

  // Read by the frame rather than by the tab, because the tab label carries the count: a reader on
  // `Properties` has to see that there is something to act on without opening `Runtime` first.
  //
  // Only where there is something to read. A SQL enrichment and an aggregate are all-or-nothing, so
  // they dead-letter nothing; and with analytics off neither the tab strip nor the Runtime tab is
  // rendered at all, so the request would be answered into a surface nobody can open.
  const canDeadLetter = hasDeadLetters(pipeline.kind, pipeline.transform?.type);
  const failures = usePipelineFailures(pipeline.name, canDeadLetter && !!featureFlags.analyticsEnabled);
  const failureCount = failures.counts.total;

  // Held here, not by the tab: a result has to survive the reader switching to another tab and back, and a
  // preview must never start by being looked at. The hook issues nothing until a run is asked for.
  const preview = usePipelinePreview(pipeline.name, pipeline.generation);

  const pausedEntry = pauseOf(runtime.view?.status);
  const runtimeStatus = runtimeStatusOfView(runtime, pipeline.enabled, pipeline.kind);
  const isBehind = isGenerationBehind(runtime.view, pipeline.generation);

  // A backfill is the runner's, so it is offered where the runtime is: to a full admin, for a pipeline the
  // runner drives, once the runner has answered and is not absent. `NotHeld` still offers it — the runner's
  // refusal to start is worth showing, and the history of earlier runs is still there to read.
  const isBackfillAvailable =
    isFullAdmin &&
    isRunnerRead &&
    runtime.outcome !== RuntimeReadOutcome.Unavailable &&
    runtime.outcome !== RuntimeReadOutcome.Pending;
  const backfill = usePipelineBackfillEntry({ pipelineName: pipeline.name, isAvailable: isBackfillAvailable });

  // A mark rather than a number. The kit's count badge is drawn in the accent, which reads as a
  // quantity worth noticing rather than as something broken, and it carries no hook to re-colour: its
  // span has only utility classes, so tinting it would mean a positional selector into the kit's own
  // markup. Severity is what this badge is for; how many have failed is one click away.
  //
  // The kit wraps a tab's icon in an `aria-hidden` span, so the mark is decorative by construction
  // whatever is put on it. The count is therefore stated in text beside the strip — see the status
  // line below — because a fault signalled by colour alone is signalled to nobody.
  const tabs = useMemo(() => {
    if (!isFullAdmin) return [propertiesTab(t), auditTab(t)];

    const runtime = failureCount
      ? {
          ...runtimeTab(t),
          icon: <IconAlertTriangleFilled {...BASE_BUTTON_ICON_PROPS} className="text-error" />,
        }
      : runtimeTab(t);

    return hasGroups
      ? [propertiesTab(t), previewTab(t), runtime, groupsTab(t), auditTab(t)]
      : [propertiesTab(t), previewTab(t), runtime, auditTab(t)];
  }, [t, isFullAdmin, failureCount, hasGroups]);

  const assemblyContext = useMemo(
    () => ({ grainKey: form.grainKey, sourceTable: target?.source_table }),
    [form.grainKey, target?.source_table],
  );

  const storedDocument = useMemo(
    () => buildPipelineDto(toPipelineDraft(pipeline), assemblyContext),
    [pipeline, assemblyContext],
  );

  const draftDocument = useMemo(() => buildPipelineDto(draft, assemblyContext), [draft, assemblyContext]);

  const isChanged = !isEqualSkippingUndefined(draftDocument, storedDocument);

  const shouldCheckFields = !isEditorEnabled;
  // The save is barred only when there is nothing to send as `group_by`. The target's grain key is the
  // default, not the requirement: where the read source reaches that key through an enrichment, the value
  // is the qualified spelling the author chose, and a target the page could not resolve must not withhold
  // a save from a declaration that already carries one.
  const isGroupKeyMissing =
    draft.trigger?.kind === TriggerKind.Group && !draft.trigger?.group_by?.trim() && !form.grainKey;

  const hasJsonErrors = isEditorEnabled && Boolean(jsonErrors?.length);
  const isChangeBarShown = isFullAdmin && (isChanged || hasJsonErrors);

  // The document is what the service holds, not what a save would send: every member of the response is
  // shown, the resolved ones included. What may be sent back is decided on save, by `buildDto`, which
  // drops the read-only members — so nothing here is hidden to keep a request valid.
  useEffect(() => {
    reset(pipeline);
    setDocumentSeed((seed) => (seed ? pipeline : seed));
  }, [pipeline, reset]);

  // Both upstreams at once. The page's own refresh brings a fresh `state` with the pipeline; the
  // runner is a separate read this frame owns, and `router.refresh()` does not re-run its effect.
  const onReloadRuntime = useCallback(() => {
    router.refresh();
    void runtime.reload();
    void failures.reload();
  }, [router, runtime, failures]);

  const onDiscard = useCallback(() => {
    dispatch({ type: ValidationActionType.Reset });
    reset(pipeline);
    setDocumentSeed(pipeline);
  }, [dispatch, pipeline, reset]);

  const onToggleEditor = useCallback(() => {
    // Entering the editor is barred while anything is unsaved, so the stored object is also the draft.
    if (!isEditorEnabled) setDocumentSeed(pipeline);
    // The strip is withdrawn with the rest of the body while the document is on screen, so leaving
    // the editor has to bring it back on Properties rather than on whatever was selected before.
    setActiveTab(EntityViewTab.Properties);
    setIsEditorEnabled((prev) => !prev);
  }, [isEditorEnabled, pipeline]);

  const saveFailureHeader = useCallback(
    (res: ServerActionResponse) =>
      res.status === FORBIDDEN ? t(AnalyticsPipelinesI18nKey.SaveForbidden) : t(AnalyticsPipelinesI18nKey.SaveFailed),
    [t],
  );

  const onSave = useCallback(async () => {
    if ((shouldCheckFields && form.hasFieldErrors) || isGroupKeyMissing || isSaving) return;

    setIsSaving(true);
    const res = await updatePipeline(pipeline.name, buildDto());
    setIsSaving(false);

    if (res.success) {
      showNotification(getSuccessNotification(t(AnalyticsPipelinesI18nKey.Saved)));
      router.refresh();
      return;
    }

    showNotification(getErrorNotification(saveFailureHeader(res), res.errorMessage, res.requestId));
  }, [
    shouldCheckFields,
    form.hasFieldErrors,
    isGroupKeyMissing,
    isSaving,
    pipeline.name,
    buildDto,
    saveFailureHeader,
    showNotification,
    t,
    router,
  ]);

  const onOpenRuntime = useCallback(() => setActiveTab(EntityViewTab.Runtime), []);

  // The declaration's sections live on `Properties`, which mounts on the next commit, so the section is looked up
  // after it. Scrolling and focus only: what the section holds, and any edit in it, is left as it is.
  const onOpenSection = useCallback((section: PreviewSection) => {
    setActiveTab(EntityViewTab.Properties);

    if (section === PreviewSection.Properties) return;

    requestAnimationFrame(() => {
      const anchor = document.getElementById(PREVIEW_SECTION_ANCHORS[section]);
      anchor?.scrollIntoView({ block: 'start' });
      anchor?.focus({ preventScroll: true });
    });
  }, []);

  const onTryToSave = useCallback(() => {
    if (isEditorEnabled && jsonErrors?.length) {
      const errorNotifications = showEditorErrorNotifications(jsonErrors, showNotification, t);
      dispatch({ type: ValidationActionType.SetJsonEditorNotifications, errors: errorNotifications });
      return;
    }

    void onSave();
  }, [isEditorEnabled, jsonErrors, showNotification, t, dispatch, onSave]);

  const onToggleEnabled = useCallback(async () => {
    setIsTogglePromptOpen(false);
    setIsSaving(true);
    // Only the flag: a body carrying any declaration member re-declares the pipeline, which a running
    // aggregate one answers 409 for, and re-validates and bumps the change token for every other kind.
    const res = await updatePipeline(pipeline.name, { enabled: !pipeline.enabled });
    setIsSaving(false);

    if (res.success) {
      showNotification(getSuccessNotification(t(AnalyticsPipelinesI18nKey.EnabledChanged)));
      router.refresh();
      return;
    }

    showNotification(getErrorNotification(saveFailureHeader(res), res.errorMessage, res.requestId));
  }, [pipeline, saveFailureHeader, showNotification, t, router]);

  // The page it acted on is gone, so this returns to the listing rather than refreshing.
  const onConfirmDelete = useCallback(async () => {
    if (isSaving) return;

    setIsSaving(true);
    const res = await deletePipeline(pipeline.name);

    if (res.success) {
      showNotification(getSuccessNotification(t(AnalyticsPipelinesI18nKey.Deleted)));
      router.push(ApplicationRoute.AnalyticsPipelines);
      return;
    }

    setIsSaving(false);
    setIsDeletePromptOpen(false);
    showNotification(getErrorNotification(t(AnalyticsPipelinesI18nKey.ActionFailed), res.errorMessage, res.requestId));
  }, [isSaving, pipeline.name, showNotification, t, router]);

  const toggleLabel = t(
    pipeline.enabled ? AnalyticsPipelinesI18nKey.DisablePipeline : AnalyticsPipelinesI18nKey.EnablePipeline,
  );

  // Disabling stops a pipeline; deleting destroys it. Only the second is destructive, so only the second
  // is drawn in danger — two red buttons side by side said they were the same weight.
  const enabledToggle: AdaptiveHeaderAction = {
    id: 'toggle-enabled',
    label: toggleLabel,
    disabled: isChanged || isSaving,
    onClick: () => setIsTogglePromptOpen(true),
    appearance: pipeline.enabled ? 'tonal' : 'primary',
  };

  // One fallback for both conditions: with analytics disabled, or while the JSON editor holds the
  // view, the Properties body is everything below the identity row — no strip, and no Audit tab to
  // issue an analytics activity request from. There is no pipeline-status condition: `enabled` is a
  // runtime toggle, and gating on it would hide the history of the toggle itself.
  const isTabStripShown = !!featureFlags.analyticsEnabled && !isEditorEnabled;
  const isAuditShown = isTabStripShown && activeTab === EntityViewTab.Audit;
  const isPreviewShown = isTabStripShown && isFullAdmin && activeTab === EntityViewTab.Preview;
  const isRuntimeShown = isTabStripShown && isFullAdmin && activeTab === EntityViewTab.Runtime;
  const isGroupsShown = isTabStripShown && isFullAdmin && hasGroups && activeTab === EntityViewTab.Groups;

  const properties = (
    <>
      <PipelineReadOnlyFacts pipeline={pipeline} grainKey={form.grainKey} />
      <div className="flex flex-col gap-y-6 pt-6">{children}</div>
    </>
  );

  return (
    <DetailPage
      bodyClassName="flex flex-col gap-4"
      header={
        <>
          <DetailHeader
            statusBadges={
              // Two axes, not one: `enabled` is the declaration and the runtime chip is what the runner is
              // doing with it, so a breaker-paused pipeline still reads as enabled.
              !isEditorEnabled && (
                <>
                  <PipelineEnabledBadge enabled={pipeline.enabled} />
                  <PipelineRuntimeBadge status={runtimeStatus} />
                </>
              )
            }
          >
            {/* The page's standing actions step aside for the change bar: neither can be used while edits
              are pending, and four buttons in a row read as a choice between them. They keep their space
              while they do — removed from the flow, they dragged the JSON toggle left and back on every
              keystroke that raised or cleared the bar. `inert` rather than `aria-hidden`, so nothing
              focusable stays reachable behind the hidden row. */}
            {isFullAdmin && !isEditorEnabled && (
              <div
                className={classNames('flex min-w-0 flex-row items-center gap-3', isChangeBarShown && 'invisible')}
                inert={isChangeBarShown}
              >
                <AdaptiveHeaderActions
                  actions={{
                    leading: isBackfillAvailable
                      ? [
                          {
                            id: 'backfill',
                            label: t(BackfillI18nKey.Title),
                            onClick: backfill.open,
                            appearance: 'tonal',
                          },
                        ]
                      : [],
                    trailing: [enabledToggle],
                  }}
                  deleteAction={{
                    id: 'delete',
                    label: t(AnalyticsPipelinesI18nKey.DeletePipeline),
                    onClick: () => setIsDeletePromptOpen(true),
                    appearance: 'danger',
                  }}
                />
              </div>
            )}
            {/* After the actions, so it lands where they were rather than pushing the row left. */}
            {isChangeBarShown && (
              <ChangedEntityButtons
                disableSave={(shouldCheckFields && form.hasFieldErrors) || isGroupKeyMissing || isSaving}
                onDiscard={onDiscard}
                onSave={onTryToSave}
              />
            )}
            {!isChangeBarShown && <JsonToggle isEditorEnabled={isEditorEnabled} onToggleEditor={onToggleEditor} />}
          </DetailHeader>

          {isDeletePromptOpen && (
            <DeletePipelinePopup
              name={pipeline.name}
              kind={pipeline.kind}
              onConfirm={() => void onConfirmDelete()}
              onClose={() => setIsDeletePromptOpen(false)}
            />
          )}

          <BackfillDrawer isOpen={backfill.isOpen} onClose={backfill.close} title={t(BackfillI18nKey.Title)}>
            <PipelineBackfillSidebar
              pipelineName={pipeline.name}
              // From the stored declaration, not the draft: a finished run reads Queued by what the pipeline is, and an
              // unsaved edit does not change what the run did.
              isGroupTrigger={pipeline.trigger?.kind === TriggerKind.Group}
              // Read live, so resuming or enabling the pipeline offers Resume on a paused run without reopening the drawer.
              isPipelinePaused={Boolean(pausedEntry)}
              isPipelineEnabled={pipeline.enabled}
              onRunsChange={backfill.onRunsChange}
            />
          </BackfillDrawer>

          {isTogglePromptOpen && (
            <ConfirmationPopup
              open
              variant={ConfirmationPopupVariant.Danger}
              header={t(
                pipeline.enabled
                  ? AnalyticsPipelinesI18nKey.DisableConfirmTitle
                  : AnalyticsPipelinesI18nKey.EnableConfirmTitle,
              )}
              description={t(
                pipeline.enabled
                  ? AnalyticsPipelinesI18nKey.DisableConfirmDescription
                  : AnalyticsPipelinesI18nKey.EnableConfirmDescription,
              )}
              confirmLabel={toggleLabel}
              cancelLabel={t(ButtonsI18nKey.Cancel)}
              onConfirm={() => void onToggleEnabled()}
              onClose={() => setIsTogglePromptOpen(false)}
              onCancel={() => setIsTogglePromptOpen(false)}
            />
          )}

          {isTabStripShown && (
            <div className="flex min-w-0">
              <HeaderTabs tabs={tabs} activeTab={activeTab} onChangeActiveTab={setActiveTab} />
            </div>
          )}
        </>
      }
    >
      {/* At the top of the content, so a held or failing pipeline says so whichever tab is in view — and withdrawn
          with everything else below the identity row while the document is on screen. */}
      {!isEditorEnabled && pipeline.enabled && pausedEntry && (
        <PipelinePauseBanner pause={pausedEntry} isResuming={resume.isBusy} onResume={() => void resume.resume()} />
      )}

      {/* Beside the pause banner, and quiet where that one already explains: a run paused with its pipeline. */}
      {!isEditorEnabled && backfill.activeRun && shouldShowPipelineBackfillBanner(backfill.activeRun) && (
        <PipelineBackfillBanner run={backfill.activeRun} onOpen={backfill.open} />
      )}

      {!isEditorEnabled && <PipelineRuntimeAlerts pipeline={pipeline} />}

      {/* What the red mark on the `Runtime` tab means, for a reader who cannot see it. */}
      {isTabStripShown && failureCount > 0 && (
        <span role="status" aria-live="polite" className="sr-only">
          {t(AnalyticsPipelinesI18nKey.FailuresBadge, { count: failureCount })}
        </span>
      )}

      {/* The padding, given back by the negative margin, is room for the focus outline ui-kit draws outside
          a control's border box: without it the scroll edge clipped the outline of anything touching it.
          `relative` makes this the containing block of the absolutely positioned `sr-only` inputs of
          checkboxes and radios; otherwise focusing one scrolls the `overflow-hidden` ancestor instead. */}
      <div
        className={classNames(
          'relative flex-1 overflow-auto min-h-0 flex flex-col -m-1 p-1',
          isEditorEnabled && 'detail-page-json-editor',
        )}
      >
        {isEditorEnabled && (
          <EntityJsonEditor
            entity={documentSeed as PipelineDraft | null}
            setSelectedEntity={form.replaceDraft}
            readonly={!isFullAdmin}
          />
        )}
        {isPreviewShown && (
          <PipelinePreview
            pipeline={pipeline}
            preview={preview}
            hasUnsavedEdits={isChanged}
            isRunnerAvailable={isBackfillAvailable}
            onOpenSection={onOpenSection}
            onOpenRuntime={onOpenRuntime}
          />
        )}
        {isRuntimeShown && (
          <PipelineRuntime
            pipeline={pipeline}
            runtime={runtime}
            isGenerationBehind={isBehind}
            failures={failures}
            canDeadLetter={canDeadLetter}
            isPaused={Boolean(pausedEntry)}
            isNotTracked={runtimeStatus === PipelineRuntimeStatus.NotTracked}
            onReload={onReloadRuntime}
          />
        )}
        {isGroupsShown && (
          <PipelineGroups pipeline={pipeline} isPaused={Boolean(pausedEntry)} isGenerationBehind={isBehind} />
        )}
        {isAuditShown && (
          <div className="flex min-h-0 flex-1 flex-col">
            <PipelineAudit pipeline={pipeline} />
          </div>
        )}
        {!isEditorEnabled && !isAuditShown && !isPreviewShown && !isRuntimeShown && !isGroupsShown && properties}
      </div>
    </DetailPage>
  );
};

export default PipelineDetailFrame;
