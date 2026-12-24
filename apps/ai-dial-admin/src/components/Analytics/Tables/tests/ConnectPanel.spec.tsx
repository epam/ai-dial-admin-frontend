import { notificationMock } from '@/test-mocks/notification';
import { render, screen, waitForElementToBeRemoved, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ComponentProps } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { getTableAccess } from '@/src/app/[lang]/tables/actions';
import ConnectPanel from '@/src/components/Analytics/Tables/ConnectPanel/ConnectPanel';
import { AnalyticsTableAccessI18nKey, AnalyticsTablesI18nKey, TabsI18nKey, ButtonsI18nKey } from '@/src/constants/i18n';
import { AnalyticsFieldType } from '@/src/models/analytics/entity';
import { AnalyticsTable, AnalyticsTableType, TableGrantKey } from '@/src/models/analytics/table';

vi.mock('@/src/app/[lang]/tables/actions');

const { showNotification } = notificationMock;

const table: AnalyticsTable = {
  name: 'widget_metrics',
  type: AnalyticsTableType.Source,
  ordering_key: ['event_id'],
  columns: [
    { source_name: 'event_id', name: 'event_id', type: AnalyticsFieldType.Uuid },
    { source_name: 'score', name: 'score', type: AnalyticsFieldType.Decimal },
  ],
};

const renderPanel = (props?: Partial<ComponentProps<typeof ConnectPanel>>) =>
  render(
    <ConnectPanel
      table={table}
      apiBaseUrl="https://analytics.example.com"
      flightUri="grpc://analytics.example.com:32010"
      canWrite={false}
      onClose={vi.fn()}
      {...props}
    />,
  );

const getNavigation = () => screen.getByRole('navigation', { name: AnalyticsTablesI18nKey.ConnectNavigation });

const getEntries = () =>
  within(getNavigation())
    .getAllByRole('button')
    .map((entry) => entry.textContent);

const getHeadings = () => screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);

const getSection = (group: AnalyticsTablesI18nKey) =>
  screen.getByRole('heading', { level: 3, name: group }).closest('section') as HTMLElement;

const getBlocks = () => Array.from(document.querySelectorAll('pre')).map((pre) => pre.textContent ?? '');

const READ_ENTRIES = [
  AnalyticsTablesI18nKey.ConnectAuth,
  AnalyticsTablesI18nKey.ConnectReadData,
  AnalyticsTablesI18nKey.ConnectAccess,
  AnalyticsTablesI18nKey.ConnectPython,
  AnalyticsTablesI18nKey.ConnectCurl,
  AnalyticsTablesI18nKey.ConnectFlight,
];

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getTableAccess).mockResolvedValue({
    success: true,
    response: {
      generation: 1,
      roles: {
        'analytics-writer': { privileges: [TableGrantKey.Write], rows: null, columns: null },
        'analytics-reader': { privileges: [TableGrantKey.Read], rows: null, columns: null },
      },
      ineffective_grants: [],
    },
  });
});

describe('ConnectPanel :: sections', () => {
  test('is a dialog holding every section at once, with reading above writing', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    expect(screen.getByRole('dialog', { name: AnalyticsTablesI18nKey.ConnectTitle })).toBeInTheDocument();
    expect(getHeadings()).toEqual([
      AnalyticsTablesI18nKey.ConnectAuth,
      AnalyticsTablesI18nKey.ConnectReadData,
      AnalyticsTablesI18nKey.ConnectWriteData,
    ]);
    expect(getEntries()).toEqual([
      ...READ_ENTRIES,
      AnalyticsTablesI18nKey.ConnectWriteData,
      AnalyticsTablesI18nKey.ConnectAccess,
      AnalyticsTablesI18nKey.ConnectPython,
      AnalyticsTablesI18nKey.ConnectCurl,
      AnalyticsTablesI18nKey.ConnectDataFormats,
      AnalyticsTablesI18nKey.ConnectTroubleshooting,
    ]);
  });

  test('gives every navigation entry a heading, in the same order', async () => {
    renderPanel({ canWrite: true });
    await screen.findByText('analytics-writer');

    const headings = [
      ...screen.getAllByRole('heading', { level: 3 }),
      ...screen.getAllByRole('heading', { level: 4 }),
    ].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    expect(headings.map((heading) => heading.textContent)).toEqual(getEntries());
  });

  test('opens with the first entry as the only current one', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    expect(screen.getAllByRole('button', { current: true }).map((entry) => entry.textContent)).toEqual([
      AnalyticsTablesI18nKey.ConnectAuth,
    ]);
  });

  test('keeps each authorization statement in its own group', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    const read = within(getSection(AnalyticsTablesI18nKey.ConnectReadData));
    const write = within(getSection(AnalyticsTablesI18nKey.ConnectWriteData));
    expect(read.getByText(AnalyticsTablesI18nKey.ConnectReadRolesHint)).toBeInTheDocument();
    expect(read.getByText('analytics-reader')).toBeInTheDocument();
    expect(read.getByText(AnalyticsTablesI18nKey.ConnectAdminReads)).toBeInTheDocument();
    expect(read.queryByText('analytics-writer')).not.toBeInTheDocument();
    expect(write.getByText(AnalyticsTablesI18nKey.ConnectWriteRolesHint)).toBeInTheDocument();
    expect(write.getByText('analytics-writer')).toBeInTheDocument();
    expect(write.queryByText('analytics-reader')).not.toBeInTheDocument();
  });

  test('offers Flight SQL under Read data only, since it cannot write', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    const read = within(getSection(AnalyticsTablesI18nKey.ConnectReadData));
    const write = within(getSection(AnalyticsTablesI18nKey.ConnectWriteData));
    expect(read.getByText(AnalyticsTablesI18nKey.ConnectFlightReadOnly)).toBeInTheDocument();
    expect(write.queryByText(AnalyticsTablesI18nKey.ConnectFlight)).not.toBeInTheDocument();
  });

  test('states the row limits under each read example and nowhere under Write data', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    const read = within(getSection(AnalyticsTablesI18nKey.ConnectReadData));
    const write = within(getSection(AnalyticsTablesI18nKey.ConnectWriteData));
    expect(read.getAllByText(AnalyticsTablesI18nKey.ConnectRestLimits)).toHaveLength(2);
    expect(read.getByText(AnalyticsTablesI18nKey.ConnectFlightLimits)).toBeInTheDocument();
    expect(write.queryByText(AnalyticsTablesI18nKey.ConnectRestLimits)).not.toBeInTheDocument();
  });

  test('offers the manual insert, last, only to a viewer who can write', async () => {
    renderPanel({ canWrite: true });
    await screen.findByText('analytics-writer');

    expect(getEntries().at(-1)).toBe(AnalyticsTablesI18nKey.ConnectManualInsert);
    expect(screen.getByRole('textbox', { name: AnalyticsTablesI18nKey.ConnectManualInsertField })).toBeInTheDocument();
  });

  test('leaves the manual insert out for a viewer who cannot write', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    expect(getEntries()).not.toContain(AnalyticsTablesI18nKey.ConnectManualInsert);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});

describe('ConnectPanel :: roles', () => {
  test('points at the Access tab for granting a role in both groups', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    expect(screen.getAllByText(AnalyticsTablesI18nKey.ConnectGrantRoles)).toHaveLength(2);
    expect(screen.getAllByText(TabsI18nKey.Access)).toHaveLength(2);
    expect(screen.getAllByText(AnalyticsTablesI18nKey.ConnectGrantRolesTab)).toHaveLength(2);
  });

  test('names the everyone grantee instead of its stored symbol', async () => {
    vi.mocked(getTableAccess).mockResolvedValue({
      success: true,
      response: {
        generation: 1,
        roles: { '*': { privileges: [TableGrantKey.Read], rows: null, columns: null } },
        ineffective_grants: [],
      },
    });
    renderPanel();

    expect(await screen.findByText(AnalyticsTableAccessI18nKey.EveryoneLabel)).toBeInTheDocument();
    expect(screen.queryByText('*')).not.toBeInTheDocument();
  });

  test('names the consequence when no role grants read access', async () => {
    vi.mocked(getTableAccess).mockResolvedValue({
      success: true,
      response: {
        generation: 1,
        roles: { 'analytics-writer': { privileges: [TableGrantKey.Write], rows: null, columns: null } },
        ineffective_grants: [],
      },
    });
    renderPanel();

    expect(await screen.findByText(AnalyticsTablesI18nKey.ConnectNoReadRoles)).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.ConnectReadRolesHint)).not.toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.ConnectAdminReads)).not.toBeInTheDocument();
  });

  test('shows a loading state while the access request is in flight', () => {
    vi.mocked(getTableAccess).mockReturnValue(new Promise(() => undefined));
    renderPanel();

    expect(screen.getAllByRole('img', { name: AnalyticsTablesI18nKey.ConnectRolesLoading })).toHaveLength(2);
  });

  test('names the consequence when no role grants write access', async () => {
    vi.mocked(getTableAccess).mockResolvedValue({
      success: true,
      response: {
        generation: 1,
        roles: { 'analytics-reader': { privileges: [TableGrantKey.Read], rows: null, columns: null } },
        ineffective_grants: [],
      },
    });
    renderPanel();

    expect(await screen.findByText(AnalyticsTablesI18nKey.ConnectNoWriteRoles)).toBeInTheDocument();
  });

  test('degrades quietly when access cannot be read, without an error notification', async () => {
    vi.mocked(getTableAccess).mockRejectedValue(new Error('403'));
    renderPanel();

    await waitForElementToBeRemoved(() =>
      screen.queryAllByRole('img', { name: AnalyticsTablesI18nKey.ConnectRolesLoading }),
    );
    expect(screen.queryByText('analytics-writer')).not.toBeInTheDocument();
    expect(screen.getByText(AnalyticsTablesI18nKey.ConnectReadRoleNeeded)).toBeInTheDocument();
    expect(screen.getByText(AnalyticsTablesI18nKey.ConnectWriteRoleNeeded)).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.ConnectNoWriteRoles)).not.toBeInTheDocument();
    expect(showNotification).not.toHaveBeenCalled();
    // The rest of the panel is unaffected — the snippets are the point of the panel, not the roles.
    expect(screen.getByRole('list', { name: AnalyticsTablesI18nKey.ConnectWriteData })).toBeInTheDocument();
  });

  test('renders no analytics-backend application-role constant', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    expect(document.body.textContent).not.toContain('FULL_ADMIN');
    expect(document.body.textContent).not.toContain('READ_ONLY_ADMIN');
  });
});

describe('ConnectPanel :: dismissal', () => {
  test('closes from its close control', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderPanel({ onClose });

    await user.click(await screen.findByRole('button', { name: ButtonsI18nKey.Close }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  test('closes on Escape', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderPanel({ onClose });
    await screen.findByText('analytics-writer');

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  test('closes on a press outside the dialog', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderPanel({ onClose });
    const dialog = await screen.findByRole('dialog');

    await user.click(dialog.parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe('ConnectPanel :: snippets', () => {
  test('generates snippets against this table', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    const blocks = getBlocks();
    expect(blocks.some((block) => block.includes('/v1/tables/{TABLE}/rows'))).toBe(true);
    expect(blocks.some((block) => block.includes('widget_metrics'))).toBe(true);
  });

  test('states the write formats this table actually carries, naming its columns', async () => {
    renderPanel();

    expect(await screen.findByText(AnalyticsTablesI18nKey.ConnectFormatDecimal)).toBeInTheDocument();
    // No timestamp column declared, so no timestamp rule is shown.
    expect(screen.queryByText(AnalyticsTablesI18nKey.ConnectFormatTimestamp)).not.toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.ConnectFormatMap)).not.toBeInTheDocument();
  });

  test('states the map format and writes a sample entry for a map column, while an object stays {}', async () => {
    renderPanel({
      table: {
        ...table,
        columns: [
          ...(table.columns ?? []),
          { source_name: 'attrs', name: 'attrs', type: AnalyticsFieldType.Map },
          { source_name: 'payload', name: 'payload', type: AnalyticsFieldType.Object },
        ],
      },
      flightUri: '',
    });

    expect(await screen.findByText(AnalyticsTablesI18nKey.ConnectFormatMap)).toBeInTheDocument();
    const blocks = getBlocks();
    const writeBlocks = blocks.filter((block) => block.includes('/rows'));
    expect(writeBlocks).toHaveLength(2);
    writeBlocks.forEach((block) => {
      expect(block).toContain('"attrs": {"key": "value"}');
      expect(block).toContain('"payload": {}');
    });
  });
});

describe('ConnectPanel :: code blocks', () => {
  test('labels a block with the language it holds', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    expect(screen.getAllByText(AnalyticsTablesI18nKey.ConnectShellBlock)).toHaveLength(6);
    expect(screen.getAllByText(AnalyticsTablesI18nKey.ConnectPythonBlock)).toHaveLength(3);
    expect(screen.getAllByText(AnalyticsTablesI18nKey.ConnectCurlBlock)).toHaveLength(2);
  });

  test('gives every copy action its own name', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    const names = screen
      .getAllByRole('button', { name: new RegExp(`^${ButtonsI18nKey.Copy}`) })
      .map((button) => button.getAttribute('aria-label'));
    expect(names).toHaveLength(11);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('ConnectPanel :: data formats', () => {
  test('states the batch limit even when no column carries a format rule', async () => {
    renderPanel({
      table: { ...table, columns: [{ source_name: 'label', name: 'label', type: AnalyticsFieldType.String }] },
    });
    await screen.findByText('analytics-writer');

    expect(screen.getByText(AnalyticsTablesI18nKey.ConnectBatchLimit)).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.ConnectFormatDecimal)).not.toBeInTheDocument();
  });

  test('renders every section for a table without columns', async () => {
    renderPanel({ table: { ...table, columns: undefined, ordering_key: undefined }, canWrite: true });
    await screen.findByText('analytics-writer');

    expect(getEntries()).toHaveLength(13);
  });
});

describe('ConnectPanel :: rejections', () => {
  test('states the forbidden rejection a key without a write role receives', async () => {
    renderPanel();

    expect(await screen.findByText(AnalyticsTablesI18nKey.ConnectForbidden)).toBeInTheDocument();
  });

  test('warns that non-nullable columns must be present when the table declares any', async () => {
    renderPanel();

    expect(await screen.findByText(AnalyticsTablesI18nKey.ConnectRequiredColumns)).toBeInTheDocument();
  });

  test('states no required-column rejection when every column is nullable', async () => {
    renderPanel({
      table: { ...table, columns: table.columns?.map((column) => ({ ...column, nullable: true })) },
      flightUri: '',
    });

    expect(await screen.findByText(AnalyticsTablesI18nKey.ConnectForbidden)).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.ConnectRequiredColumns)).not.toBeInTheDocument();
  });
});

describe('ConnectPanel :: unconfigured endpoint', () => {
  const renderUnconfiguredPanel = () => renderPanel({ apiBaseUrl: '', flightUri: '' });

  // The export block is repeated above every REST example, and `curl` is the one example that cannot
  // carry an inline default — so a reader working from any of them has to be told to replace the value.
  test('warns to replace the placeholder beside every setup block that carries one', async () => {
    renderUnconfiguredPanel();
    await screen.findByText('analytics-writer');

    const exports = getBlocks().filter((block) =>
      block.includes('export DIAL_ANALYTICS_BASE_URL=<analytics-base-url>'),
    );
    expect(exports).toHaveLength(4);
    expect(screen.getAllByText(AnalyticsTablesI18nKey.ConnectBaseUrlHint)).toHaveLength(4);
    expect(screen.getByText(AnalyticsTablesI18nKey.ConnectFlightUriHint)).toBeInTheDocument();
  });

  test('states nothing about replacing a value once the deployment configures one', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    expect(screen.queryByText(AnalyticsTablesI18nKey.ConnectBaseUrlHint)).not.toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.ConnectFlightUriHint)).not.toBeInTheDocument();
  });
});

describe('ConnectPanel :: read-only tables', () => {
  const enrichmentTable: AnalyticsTable = {
    name: 'widget_scores',
    type: AnalyticsTableType.Enrichment,
    source_table: 'widget_events',
    grain: { grain_key: 'event_id' },
    columns: [{ source_name: 'score', name: 'score', type: AnalyticsFieldType.Decimal }],
  };

  test.each([
    ['a system table', { ...table, system: true }, table.name],
    ['an enrichment', enrichmentTable, 'widget_events'],
  ])(
    'offers the read path only for %s, with the read roles of the table it is read through',
    async (_kind, readOnly, accessTable) => {
      renderPanel({ table: readOnly, canWrite: true });
      await screen.findByText('analytics-reader');

      expect(getEntries()).toEqual(READ_ENTRIES);
      expect(getHeadings()).toEqual([AnalyticsTablesI18nKey.ConnectAuth, AnalyticsTablesI18nKey.ConnectReadData]);
      expect(getBlocks().some((block) => block.includes('/rows'))).toBe(false);
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      expect(screen.queryByText('analytics-writer')).not.toBeInTheDocument();
      expect(getTableAccess).toHaveBeenCalledExactlyOnceWith(accessTable);
    },
  );

  test('sends the reader of an enrichment to the Access tab of its source table', async () => {
    renderPanel({ table: enrichmentTable });
    await screen.findByText('analytics-reader');

    expect(screen.getByText(AnalyticsTablesI18nKey.ConnectGrantRolesSourceTab)).toBeInTheDocument();
    expect(screen.queryByText(AnalyticsTablesI18nKey.ConnectGrantRolesTab)).not.toBeInTheDocument();
  });

  test('explains how the columns of an enrichment are addressed before the first read example', () => {
    renderPanel({ table: enrichmentTable });

    const note = screen.getByText(AnalyticsTablesI18nKey.ConnectEnrichmentColumns);
    const firstExample = Array.from(document.querySelectorAll('pre')).find((pre) =>
      pre.textContent?.includes('SELECT'),
    ) as HTMLElement;
    expect(note.compareDocumentPosition(firstExample) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('gives no such explanation for a source table', async () => {
    renderPanel();
    await screen.findByText('analytics-writer');

    expect(screen.queryByText(AnalyticsTablesI18nKey.ConnectEnrichmentColumns)).not.toBeInTheDocument();
  });

  test('generates snippets that read an enrichment through its source table', () => {
    renderPanel({ table: enrichmentTable });

    const blocks = getBlocks();
    expect(blocks.some((block) => block.includes('"widget_scores.score" FROM widget_events'))).toBe(true);
    expect(blocks.some((block) => block.includes('FROM widget_scores'))).toBe(false);
  });
});
