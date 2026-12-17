import { appContextMock } from '@/test-mocks/app-context';
import { navigationMock } from '@/test-mocks/navigation';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  getPipelineRuntimeView,
  getTable,
  getTables,
  listPipelineBackfills,
  updatePipeline,
} from '@/src/app/[lang]/pipelines/actions';
import PipelineDetailView from '@/src/components/Analytics/Pipelines/PipelineDetailView';
import { AnalyticsPipelinesI18nKey, ButtonsI18nKey, TabsI18nKey } from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { Pipeline, PipelineKind, TriggerKind, TransformType } from '@/src/models/analytics/pipeline';
import { AnalyticsTable, AnalyticsTableType } from '@/src/models/analytics/table';
import { ApplicationRoute } from '@/src/types/routes';

vi.mock('@/src/app/[lang]/pipelines/actions');
const backfillSidebar = vi.hoisted(() => ({ showSidebar: vi.fn(), closeSidebar: vi.fn() }));
// The global AppContext mock in test-setup.tsx carries `featureFlags: { deploymentsEnabled: true }`,
// so the strip is off in every shipped pipeline spec; this file is the one that turns it on.
const context = { analyticsEnabled: true, isFullAdmin: true };
beforeEach(() => {
  appContextMock.use(() => ({
    isFullAdmin: context.isFullAdmin,
    isReadOnlyAdmin: !context.isFullAdmin,
    isEnableAuth: true,
    featureFlags: { analyticsEnabled: context.analyticsEnabled },
    sidebar: backfillSidebar,
  }));
});

// PipelineAudit's own contract is covered in PipelineAudit.spec.tsx; here it stands in for "the
// activities list rendered", and its absence for "no analytics activity request issued".
const auditPropsSpy = vi.fn();
vi.mock('@/src/components/Analytics/Pipelines/PipelineAudit', () => ({
  default: (props: { pipeline: Pipeline }) => {
    auditPropsSpy(props);
    return <div>pipeline-audit</div>;
  },
}));

// The Groups tab's own contract is covered under Groups/tests; here it only marks that the tab body rendered.
vi.mock('@/src/components/Analytics/Pipelines/Groups/PipelineGroups', () => ({
  default: () => <div>pipeline-groups</div>,
}));

// Monaco is heavy and meaningless in jsdom — the editor only has to occupy the body here.
vi.mock('@/src/components/EntityTabs/JsonEditor/JsonEditor', () => ({
  default: () => <div role="application" aria-label="JSON editor" />,
}));

const enrichment: AnalyticsTable = {
  name: 'turn_feedback',
  type: AnalyticsTableType.Enrichment,
  source_table: 'dial_usage_log',
  grain: { grain_key: 'response_id' },
  columns: [{ source_name: 'rate_event_count', name: 'rate_event_count', type: AnalyticsFieldType.Long }],
};

const sourceTable: AnalyticsTable = { name: 'dial_usage_log', type: AnalyticsTableType.Source, columns: [] };

const rule: Pipeline = {
  name: 'feedback-live',
  kind: PipelineKind.Enrich,
  transform: { type: TransformType.Sql, outputs: { rate_event_count: 'count(*)' } },
  target: 'turn_feedback',
  trigger: { kind: TriggerKind.Schedule },
  enabled: true,
  grain_key: 'response_id',
  version_column: 'ingested_at',
  generation: 7,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-02-01T00:00:00Z',
  // Carried so the facts row reports a running pipeline. Neither member raises an alert, which keeps the
  // alerts out of the way of the tests here that count what the page presents.
  state: { lag_seconds: 12, has_more: false },
};

const renderView = (override?: Partial<Pipeline>, hasGroups = false) =>
  render(
    <PipelineDetailView pipeline={{ ...rule, ...override }} takenTargets={['turn_feedback']} hasGroups={hasGroups} />,
  );

const auditTab = () => screen.getByRole('tab', { name: TabsI18nKey.Audit });
const propertiesTab = () => screen.getByRole('tab', { name: TabsI18nKey.Properties });
const facts = () => screen.queryByRole('region', { name: AnalyticsPipelinesI18nKey.ReadOnlyFacts });
const jsonToggle = () => screen.getByRole('switch');
// The read filter's SQL view is the plainest editable member: an unvalidated textarea bound straight to
// the draft, so what it presents after a tab switch is what the draft still holds.
const filterField = () => screen.getByRole('textbox', { name: AnalyticsPipelinesI18nKey.Filter });
const editFilter = async (user: ReturnType<typeof userEvent.setup>, value: string) => {
  await user.click(await screen.findByRole('radio', { name: AnalyticsPipelinesI18nKey.FilterViewSql }));
  await user.clear(filterField());
  await user.type(filterField(), value);
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(listPipelineBackfills).mockResolvedValue({ success: true, response: [] });
  context.analyticsEnabled = true;
  context.isFullAdmin = true;
  vi.mocked(getTables).mockResolvedValue([enrichment, sourceTable]);
  vi.mocked(getTable).mockImplementation(
    async (name) => [enrichment, sourceTable].find((table) => table.name === name) ?? null,
  );
  vi.mocked(updatePipeline).mockResolvedValue({ success: true });
  // This spec is about the Properties and Audit tabs, not the runtime. An unread runner is the
  // quietest default: the strip states nothing, and the automocked action still returns a promise.
  vi.mocked(getPipelineRuntimeView).mockResolvedValue({ success: false });
});

describe('PipelineDetailFrame — the Properties and Audit tabs', () => {
  test('opens on Properties, with the read-only facts above the form', () => {
    renderView();

    expect(propertiesTab()).toBeInTheDocument();
    expect(auditTab()).toBeInTheDocument();
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(TabsI18nKey.Properties);
    expect(facts()).toBeInTheDocument();
    expect(screen.queryByText('pipeline-audit')).not.toBeInTheDocument();
  });

  test('replaces the Properties body with the activities list when Audit is selected', async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(auditTab());

    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(TabsI18nKey.Audit);
    expect(screen.getByText('pipeline-audit')).toBeInTheDocument();
    expect(auditPropsSpy).toHaveBeenCalledWith({ pipeline: expect.objectContaining({ name: 'feedback-live' }) });
    expect(facts()).toBeNull();
  });

  test('keeps the badge, the name and the enable/disable control above the strip on the Audit tab', async () => {
    const user = userEvent.setup();
    navigationMock.setPathname(`${ApplicationRoute.AnalyticsPipelines}/feedback-live`);
    renderView();

    await user.click(auditTab());

    const header = screen.getByRole('banner');
    const name = within(header).getByText('feedback-live');
    const disableControl = within(header).getByRole('button', { name: AnalyticsPipelinesI18nKey.DisablePipeline });
    expect(within(header).getByText(AnalyticsPipelinesI18nKey.StatusEnabled)).toBeInTheDocument();
    // `DOCUMENT_POSITION_FOLLOWING` on the strip means the header precedes it in the document.
    expect(name.compareDocumentPosition(auditTab()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(disableControl.compareDocumentPosition(auditTab()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // The strip follows the header directly, so an alert heads the content below it and stays there on every tab.
  test('keeps a runtime alert at the top of the content and in view on the Audit tab', async () => {
    const user = userEvent.setup();
    renderView({
      state: { rebuild_required: { enrichment: 'usage_client_identity', rederived_at: '2026-02-02T00:00:00Z' } },
    });

    const alert = screen.getByRole('status');
    expect(auditTab().compareDocumentPosition(alert) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await user.click(auditTab());

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText(AnalyticsPipelinesI18nKey.RebuildRequiredTitle)).toBeInTheDocument();
  });

  // The editor takes everything below the identity row, the alerts included: they describe the pipeline
  // the document is being edited against, and left up they would sit over a draft that contradicts them.
  test('withdraws the runtime alert while the JSON editor holds the view', async () => {
    const user = userEvent.setup();
    renderView({
      state: { rebuild_required: { enrichment: 'usage_client_identity', rederived_at: '2026-02-02T00:00:00Z' } },
    });

    await user.click(jsonToggle());
    expect(screen.queryByRole('status')).toBeNull();

    await user.click(jsonToggle());
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  test('offers the strip and a selectable Audit tab on a disabled pipeline', async () => {
    const user = userEvent.setup();
    renderView({ enabled: false });

    expect(screen.getByText(AnalyticsPipelinesI18nKey.StatusDisabled)).toBeInTheDocument();

    await user.click(auditTab());

    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(TabsI18nKey.Audit);
    expect(screen.getByText('pipeline-audit')).toBeInTheDocument();
  });

  test('offers the Audit tab to a caller who is not a full admin', async () => {
    context.isFullAdmin = false;
    const user = userEvent.setup();
    renderView();

    expect(screen.queryByRole('button', { name: AnalyticsPipelinesI18nKey.DisablePipeline })).toBeNull();

    await user.click(auditTab());

    expect(screen.getByText('pipeline-audit')).toBeInTheDocument();
  });

  test('keeps a pending field edit and its change bar across a switch to Audit and back', async () => {
    const user = userEvent.setup();
    renderView();

    await editFilter(user, 'score > 0.5');
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeInTheDocument();

    await user.click(auditTab());
    expect(screen.getByText('pipeline-audit')).toBeInTheDocument();
    // The change bar belongs to the identity row, so it stays offered while the history is on screen.
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Discard })).toBeInTheDocument();

    await user.click(propertiesTab());

    expect(filterField()).toHaveValue('score > 0.5');
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Save })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ButtonsI18nKey.Discard })).toBeInTheDocument();
  });

  test('withdraws the strip while the JSON editor holds the view and restores it on Properties', async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(auditTab());
    await user.click(jsonToggle());

    expect(screen.getByRole('application', { name: 'JSON editor' })).toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByText('pipeline-audit')).not.toBeInTheDocument();

    await user.click(jsonToggle());

    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(TabsI18nKey.Properties);
    expect(facts()).toBeInTheDocument();
  });

  test('renders no strip, no Audit tab and no activity request with analytics disabled', () => {
    context.analyticsEnabled = false;
    renderView();

    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: TabsI18nKey.Audit })).toBeNull();
    expect(screen.queryByText('pipeline-audit')).not.toBeInTheDocument();
    expect(auditPropsSpy).not.toHaveBeenCalled();
    expect(facts()).toBeInTheDocument();
  });
});

describe('PipelineDetailFrame — the Groups tab', () => {
  const tabNames = () => screen.getAllByRole('tab').map((tab) => tab.textContent);

  test('sits between Runtime and Audit when the runner holds groups', () => {
    renderView({ trigger: { kind: TriggerKind.Group, group_by: 'response_id', ready_when: { idle: '10m' } } }, true);

    expect(tabNames()).toEqual([
      TabsI18nKey.Properties,
      TabsI18nKey.Preview,
      TabsI18nKey.Runtime,
      TabsI18nKey.Groups,
      TabsI18nKey.Audit,
    ]);
  });

  test('is absent when the page found no groups', () => {
    renderView({ trigger: { kind: TriggerKind.Group, group_by: 'response_id', ready_when: { idle: '10m' } } });

    expect(screen.queryByRole('tab', { name: TabsI18nKey.Groups })).toBeNull();
  });

  test('is withheld from a caller who is not a full admin', () => {
    context.isFullAdmin = false;
    renderView({ trigger: { kind: TriggerKind.Group, group_by: 'response_id', ready_when: { idle: '10m' } } }, true);

    expect(screen.queryByRole('tab', { name: TabsI18nKey.Groups })).toBeNull();
  });

  test('replaces the Properties body with the groups when selected', async () => {
    const user = userEvent.setup();
    renderView({ trigger: { kind: TriggerKind.Group, group_by: 'response_id', ready_when: { idle: '10m' } } }, true);

    await user.click(screen.getByRole('tab', { name: TabsI18nKey.Groups }));

    expect(screen.getByText('pipeline-groups')).toBeInTheDocument();
    expect(facts()).toBeNull();
  });
});
