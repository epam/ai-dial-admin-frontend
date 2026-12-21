import { appContextMock } from '@/test-mocks/app-context';
import { notificationMock } from '@/test-mocks/notification';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ReactNode, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  ColDef,
  GridOptions,
  GridReadyEvent,
  IDatasource,
  IGetRowsParams,
  ValueFormatterParams,
} from 'ag-grid-community';

const featureFlagsMock = { deploymentsEnabled: true, analyticsEnabled: false };
beforeEach(() => {
  appContextMock.use(() => ({ featureFlags: featureFlagsMock }));
});

const { showNotification: showNotificationMock } = notificationMock;

// Mutable so tests can select the anchored `Since Creation` id without the real hook resolving it.
let timePeriodMock = 'last_7_days';
vi.mock('@/src/hooks/use-time-filter', () => ({
  useTimeFilter: () => ({
    timePeriod: timePeriodMock,
    timeRange: { startDate: new Date(0), endDate: new Date(0) },
    isCustom: false,
    onTimePeriodChange: vi.fn(),
    onTimeRangeChange: vi.fn(),
  }),
}));

// Captures the whole props object (not just `onTimePeriodChange`) so a test can assert the option
// list `List.tsx` builds and passes down, while keeping the `change-period` button other tests click.
const timeFilterPropsMock = vi.fn();
vi.mock('@/src/components/Common/TimeFilter/TimeFilter', () => ({
  __esModule: true,
  default: (props: { onTimePeriodChange: (period: string) => void }) => {
    timeFilterPropsMock(props);
    return <button onClick={() => props.onTimePeriodChange('last_24_hours')}>change-period</button>;
  },
}));

vi.mock('@/src/components/ListView/Header/ResetFiltersButton', () => ({
  __esModule: true,
  default: () => <button>ResetFilters</button>,
}));

interface ListViewMockProps {
  children?: ReactNode;
  toolbar?: ReactNode;
  listLabel?: ReactNode;
  columnDefs?: ColDef[];
  additionalGridOptions?: GridOptions;
  storageKey?: string;
  onGridReady?: (event: GridReadyEvent) => void;
  isListingPage?: boolean;
  isGridUnchanged?: boolean;
}

const gridApiMock = {
  setGridOption: vi.fn(),
  setFilterModel: vi.fn(),
};

const listViewPropsMock = vi.fn();
vi.mock('@/src/components/ListView/List', () => ({
  __esModule: true,
  default: (props: ListViewMockProps) => {
    listViewPropsMock(props);
    useEffect(() => {
      props.onGridReady?.({ api: gridApiMock } as unknown as GridReadyEvent);
      // The real grid reports readiness once; re-running it here would reset the datasource
      // captured by these tests.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return (
      <div>
        {/* The real shell renders its children only inside the titled header. */}
        {props.listLabel && (
          <div>
            <h1>{props.listLabel}</h1>
            {props.children}
          </div>
        )}
        {props.toolbar}
      </div>
    );
  },
}));

vi.mock('@/src/components/ActivityAudit/Modals/Details', () => ({
  __esModule: true,
  default: () => null,
}));

const emptyPage = { data: [], total: 0, totalPages: 0 };
const getActivitiesMock = vi.fn().mockResolvedValue(emptyPage);
const getDeploymentActivitiesMock = vi.fn().mockResolvedValue(emptyPage);
const getAnalyticsActivitiesMock = vi.fn().mockResolvedValue(emptyPage);
vi.mock('@/src/app/[lang]/activity-audit/actions', () => ({
  getActivities: (...args: unknown[]) => getActivitiesMock(...args),
  getDeploymentActivities: (...args: unknown[]) => getDeploymentActivitiesMock(...args),
  // The fetcher gets the server action's result; the tests above and below stage plain pages, and a staged
  // `{ errorHeader }` stands for a refused request.
  getAnalyticsActivities: async (...args: unknown[]) => {
    const page = await getAnalyticsActivitiesMock(...args);
    return page && 'errorHeader' in page ? { success: false, ...page } : { success: true, response: page };
  },
}));

vi.mock('@epam/ai-dial-ui-kit', async (importOriginal) => {
  const actual = (await importOriginal()) as Record<string, unknown>;
  return {
    ...actual,
    ConfirmationPopup: ({ children }: { children: ReactNode }) => <div>{children}</div>,
    GhostButton: ({ label }: { label: string }) => <button>{label}</button>,
    OutlinedButton: ({ label }: { label: string }) => <button>{label}</button>,
    Tooltip: ({ children }: { children: ReactNode }) => <>{children}</>,
    Select: ({
      options,
      value,
      onChange,
    }: {
      options: { value: string; label: string; disabled?: boolean }[];
      value: string;
      onChange: (v: string) => void;
    }) => (
      <select aria-label="View" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
    ),
  };
});

import ActivityAuditList, { getParentActivityHref, getResourceHref } from '@/src/components/ActivityAudit/List/List';
import { ACTIONS_COLUMN_CEL_ID, EXPANDER_COLUMN_CEL_ID, PAGE_SIZE } from '@/src/constants/ag-grid';
import {
  ActionMenuOperationI18nKey,
  ButtonsI18nKey,
  EntitiesI18nKey,
  MenuI18nKey,
  RollbackI18nKey,
  TelemetryI18nKey,
} from '@/src/constants/i18n';
import {
  SINCE_CREATION_PERIOD_ID,
  TimeFilterOption,
  timePeriodOptionsConfig,
} from '@/src/constants/global-time-filter';
import { DialActivity } from '@/src/models/activity-audit';
import { BaseEntity } from '@/src/models/dial/base-entity';
import { FilterDto } from '@/src/models/request';
import { ActivityAuditResourceType, ActivityAuditType, ActivityAuditView } from '@/src/types/activity-audit';
import { FilterOperatorDto } from '@/src/types/request';
import { AUDIT_LIST_PRESELECT_STORAGE_KEY } from '@/src/constants/audit-list-preselect';
import { AuditListPreselect } from '@/src/types/audit-list-preselect';

const RESOURCE_ID_FIELD = 'resourceId';
const RESOURCE_TYPE_FIELD = 'resourceType';

const lastListViewProps = (): ListViewMockProps =>
  listViewPropsMock.mock.calls[listViewPropsMock.mock.calls.length - 1][0] as ListViewMockProps;

const lastColumnDefs = (): ColDef[] => lastListViewProps().columnDefs ?? [];

const rowActionIds = (): string[] => {
  const actionColumn = lastColumnDefs().find((column) => column.field === ACTIONS_COLUMN_CEL_ID);
  const { items } = (actionColumn?.cellRendererParams ?? {}) as { items: { id: string }[] };
  return items.map((item) => item.id);
};

const lastDatasource = (): IDatasource => {
  const call = [...gridApiMock.setGridOption.mock.calls].reverse().find(([option]) => option === 'datasource');
  return call?.[1] as IDatasource;
};

const requestRows = async (startRow = 0, endRow = PAGE_SIZE, filterModel: Record<string, unknown> = {}) => {
  const successCallback = vi.fn();
  const failCallback = vi.fn();
  const params = {
    startRow,
    endRow,
    successCallback,
    failCallback,
    sortModel: [],
    filterModel,
    context: void 0,
  } as unknown as IGetRowsParams;

  await act(async () => {
    await lastDatasource().getRows(params);
  });

  return { successCallback, failCallback };
};

const activity = (overrides: Partial<DialActivity> = {}): DialActivity =>
  ({
    activityId: 'abc-123',
    activityType: ActivityAuditType.Update,
    resourceType: ActivityAuditResourceType.TABLE,
    resourceId: 'orders',
    epochTimestampMs: 1,
    ...overrides,
  }) as DialActivity;

const onePage = (data: DialActivity[]) => ({ data, total: data.length, totalPages: 1 });

const renderAnalyticsTab = () =>
  render(
    <ActivityAuditList
      entity={{ name: 'orders' } as BaseEntity}
      entityType={ActivityAuditResourceType.TABLE}
      viewMode={ActivityAuditView.Analytics}
    />,
  );

beforeEach(() => {
  // The preselect is read from session storage on mount in every test, not only in the
  // preselect block, so a value left behind by one test would reach the next one.
  sessionStorage.clear();
  appContextMock.set({ isReadOnlyAdmin: false });
  timePeriodMock = 'last_7_days';
  featureFlagsMock.analyticsEnabled = false;
  showNotificationMock.mockClear();
  listViewPropsMock.mockClear();
  timeFilterPropsMock.mockClear();
  gridApiMock.setGridOption.mockClear();
  gridApiMock.setFilterModel.mockClear();
  getActivitiesMock.mockClear().mockResolvedValue(emptyPage);
  getDeploymentActivitiesMock.mockClear().mockResolvedValue(emptyPage);
  getAnalyticsActivitiesMock.mockClear().mockResolvedValue(emptyPage);
});

describe('ActivityAuditList :: view-aware behavior', () => {
  test('shows the list title as a heading on the page, with the view select in the toolbar', () => {
    render(<ActivityAuditList />);

    expect(screen.getByRole('heading', { name: MenuI18nKey.ActivityAudit })).toBeInTheDocument();
    expect(listViewPropsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ isListingPage: true, isGridUnchanged: false }),
    );
    expect(screen.getByLabelText('View')).toBeInTheDocument();
  });

  test('keeps Analytics audit grid styling and sizing unchanged', () => {
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);

    expect(listViewPropsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({ isListingPage: true, isGridUnchanged: true }),
    );
  });

  test('renders no heading or view select when embedded in an entity, but keeps reset and refresh', () => {
    render(<ActivityAuditList entity={{ name: 'm' } as BaseEntity} entityType={ActivityAuditResourceType.MODEL} />);

    expect(screen.queryByRole('heading')).toBeNull();
    expect(listViewPropsMock).toHaveBeenLastCalledWith(expect.objectContaining({ isListingPage: false }));
    expect(screen.queryByLabelText('View')).toBeNull();
    expect(screen.getByRole('button', { name: 'ResetFilters' })).toBeInTheDocument();
    expect(screen.getByText(ButtonsI18nKey.Refresh)).toBeInTheDocument();
  });

  test('renders Rollback button by default (Config view)', () => {
    render(<ActivityAuditList />);
    expect(screen.getByText(RollbackI18nKey.Rollback)).toBeInTheDocument();
  });

  test('hides Rollback button after switching to Deployments view', () => {
    render(<ActivityAuditList />);
    act(() => {
      fireEvent.change(screen.getByLabelText('View'), { target: { value: 'Deployments' } });
    });
    expect(screen.queryByText(RollbackI18nKey.Rollback)).not.toBeInTheDocument();
  });

  test('restores Rollback button when switching back to Config view', () => {
    render(<ActivityAuditList />);
    act(() => {
      fireEvent.change(screen.getByLabelText('View'), { target: { value: 'Deployments' } });
    });
    act(() => {
      fireEvent.change(screen.getByLabelText('View'), { target: { value: 'Config' } });
    });
    expect(screen.getByText(RollbackI18nKey.Rollback)).toBeInTheDocument();
  });

  test('renders the Deployments view option and Refresh control', () => {
    render(<ActivityAuditList />);
    const options = Array.from(screen.getByLabelText('View').querySelectorAll('option'));
    const values = options.map((o) => (o as HTMLOptionElement).value);
    expect(values).toEqual(['Config', 'Deployments']);
    expect(screen.getByText(ButtonsI18nKey.Refresh)).toBeInTheDocument();
    expect(screen.getByText(TelemetryI18nKey.ActivityViewDeployments)).toBeInTheDocument();
  });

  test('hides the View dropdown when viewMode is provided', () => {
    render(<ActivityAuditList viewMode={ActivityAuditView.Deployments} />);
    expect(screen.queryByLabelText('View')).not.toBeInTheDocument();
  });

  test('hides the Rollback button when viewMode forces Deployments', () => {
    render(<ActivityAuditList viewMode={ActivityAuditView.Deployments} />);
    expect(screen.queryByText(RollbackI18nKey.Rollback)).not.toBeInTheDocument();
  });

  test('still renders the Rollback button when viewMode forces Config', () => {
    render(<ActivityAuditList viewMode={ActivityAuditView.Config} />);
    expect(screen.getByText(RollbackI18nKey.Rollback)).toBeInTheDocument();
  });
});

describe('ActivityAuditList :: audit-list-preselect', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  test('without preselect, default view is Config', () => {
    render(<ActivityAuditList />);
    expect((screen.getByLabelText('View') as HTMLSelectElement).value).toBe('Config');
  });

  test('with preselect "global-firewall", initial view is Deployments', () => {
    sessionStorage.setItem(AUDIT_LIST_PRESELECT_STORAGE_KEY, AuditListPreselect.GlobalFirewall);
    render(<ActivityAuditList />);
    expect((screen.getByLabelText('View') as HTMLSelectElement).value).toBe('Deployments');
  });

  test('preselect is ignored when an entity is provided', () => {
    sessionStorage.setItem(AUDIT_LIST_PRESELECT_STORAGE_KEY, AuditListPreselect.GlobalFirewall);
    render(<ActivityAuditList entity={{ name: 'm' } as never} entityType="Model" />);
    expect(sessionStorage.getItem(AUDIT_LIST_PRESELECT_STORAGE_KEY)).toBe(AuditListPreselect.GlobalFirewall);
  });

  test('unknown preselect value is ignored without corrupting state (and not cleared)', () => {
    sessionStorage.setItem(AUDIT_LIST_PRESELECT_STORAGE_KEY, 'something-else');
    render(<ActivityAuditList />);
    expect((screen.getByLabelText('View') as HTMLSelectElement).value).toBe('Config');
    expect(sessionStorage.getItem(AUDIT_LIST_PRESELECT_STORAGE_KEY)).toBe('something-else');
  });
});

describe('ActivityAuditList :: Analytics view option', () => {
  const viewOptions = () => Array.from(screen.getByLabelText('View').querySelectorAll('option')) as HTMLOptionElement[];

  test('omits the Analytics option and issues no analytics request when the feature is disabled', async () => {
    render(<ActivityAuditList />);
    await requestRows();

    expect(viewOptions().map((option) => option.value)).toEqual([
      ActivityAuditView.Config,
      ActivityAuditView.Deployments,
    ]);
    expect(getAnalyticsActivitiesMock).not.toHaveBeenCalled();
  });

  test('lists Config, Deployments and Analytics when the analytics feature is enabled', () => {
    featureFlagsMock.analyticsEnabled = true;
    render(<ActivityAuditList />);

    expect(viewOptions().map((option) => option.value)).toEqual([
      ActivityAuditView.Config,
      ActivityAuditView.Deployments,
      ActivityAuditView.Analytics,
    ]);
    expect(screen.getByText(TelemetryI18nKey.ActivityViewAnalytics)).toBeInTheDocument();
    expect((screen.getByLabelText('View') as HTMLSelectElement).value).toBe(ActivityAuditView.Config);
  });

  test('offers every view option as selectable to a read-only admin', () => {
    appContextMock.set({ isReadOnlyAdmin: true });
    featureFlagsMock.analyticsEnabled = true;
    render(<ActivityAuditList />);

    expect(viewOptions().every((option) => !option.disabled)).toBe(true);
  });
});

describe('ActivityAuditList :: per-view fetcher', () => {
  test('invokes getActivities on the default Config view', async () => {
    render(<ActivityAuditList />);
    await requestRows();

    expect(getActivitiesMock).toHaveBeenCalled();
    expect(getDeploymentActivitiesMock).not.toHaveBeenCalled();
    expect(getAnalyticsActivitiesMock).not.toHaveBeenCalled();
  });

  test('invokes getDeploymentActivities when viewMode forces the Deployments view', async () => {
    render(<ActivityAuditList viewMode={ActivityAuditView.Deployments} />);
    await requestRows();

    expect(getDeploymentActivitiesMock).toHaveBeenCalled();
    expect(getActivitiesMock).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('View')).toBeNull();
  });

  test('invokes getAnalyticsActivities when viewMode forces the Analytics view', async () => {
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    await requestRows();

    expect(getAnalyticsActivitiesMock).toHaveBeenCalledWith(PAGE_SIZE, 0, [], expect.any(Array));
    expect(getActivitiesMock).not.toHaveBeenCalled();
    expect(getDeploymentActivitiesMock).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('View')).toBeNull();
  });

  test('switches to the analytics fetcher when the user selects the Analytics option', async () => {
    featureFlagsMock.analyticsEnabled = true;
    render(<ActivityAuditList />);
    act(() => {
      fireEvent.change(screen.getByLabelText('View'), { target: { value: ActivityAuditView.Analytics } });
    });
    await requestRows();

    expect(getAnalyticsActivitiesMock).toHaveBeenCalled();
  });
});

describe('ActivityAuditList :: hidden resource types', () => {
  const nim = (activityId: string) => activity({ activityId, resourceType: 'NimDeployment' as never });
  const shown = (activityId: string) =>
    activity({ activityId, resourceType: ActivityAuditResourceType.MCP_DEPLOYMENT });
  const listedIds = (successCallback: ReturnType<typeof vi.fn>) =>
    (successCallback.mock.calls[0][0] as DialActivity[]).map((row) => row.activityId);

  test('does not list NimDeployment rows', async () => {
    getDeploymentActivitiesMock.mockResolvedValue(onePage([shown('a'), nim('n1'), shown('b')]));
    render(<ActivityAuditList viewMode={ActivityAuditView.Deployments} />);
    const { successCallback } = await requestRows();

    expect(listedIds(successCallback)).toEqual(['a', 'b']);
  });

  test('keeps fetching past a page made only of hidden rows', async () => {
    getDeploymentActivitiesMock.mockImplementation((...args: unknown[]) =>
      Promise.resolve(
        args[1] === 0
          ? { data: [nim('n1'), nim('n2')], total: 3, totalPages: 2 }
          : { data: [shown('a')], total: 3, totalPages: 2 },
      ),
    );
    render(<ActivityAuditList viewMode={ActivityAuditView.Deployments} />);
    const { successCallback } = await requestRows();

    expect(listedIds(successCallback)).toEqual(['a']);
  });
});

describe('ActivityAuditList :: Analytics view rows', () => {
  test('renders a row for every resource type the analytics feed returns', async () => {
    getAnalyticsActivitiesMock.mockResolvedValue(
      onePage([
        activity({ activityId: 't', resourceType: ActivityAuditResourceType.TABLE }),
        activity({ activityId: 'c', resourceType: ActivityAuditResourceType.TABLE_COLUMN }),
        activity({ activityId: 'p', resourceType: ActivityAuditResourceType.PIPELINE }),
        activity({ activityId: 'q', resourceType: ActivityAuditResourceType.SAVED_QUERY }),
      ]),
    );
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    const { successCallback } = await requestRows();

    const [rows] = successCallback.mock.calls[0] as [DialActivity[]];
    expect(rows.map((row) => row.resourceType)).toEqual([
      ActivityAuditResourceType.TABLE,
      ActivityAuditResourceType.TABLE_COLUMN,
      ActivityAuditResourceType.PIPELINE,
      ActivityAuditResourceType.SAVED_QUERY,
    ]);
  });

  test('labels a pipeline and a saved-query row through the analytics Resource type column', async () => {
    getAnalyticsActivitiesMock.mockResolvedValue(
      onePage([
        activity({ activityId: 'p', resourceType: ActivityAuditResourceType.PIPELINE, resourceId: 'daily_rollup' }),
        activity({ activityId: 'q', resourceType: ActivityAuditResourceType.SAVED_QUERY, resourceId: 'q1' }),
      ]),
    );
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    const { successCallback } = await requestRows();

    const [rows] = successCallback.mock.calls[0] as [DialActivity[]];
    const resourceType = lastColumnDefs().find((column) => column.field === RESOURCE_TYPE_FIELD);
    const formatResourceType = resourceType?.valueFormatter as (params: ValueFormatterParams) => string;

    // The two halves this joins: the rows reach the grid, and the analytics column set is what
    // formats them. The local analytics feed carries neither type, so nothing else can prove it.
    expect(rows.map((row) => formatResourceType({ value: row.resourceType } as ValueFormatterParams))).toEqual([
      EntitiesI18nKey.AnalyticsPipeline,
      EntitiesI18nKey.AnalyticsSavedQuery,
    ]);
  });

  test('renders analytics rows flat, keeping the parent activity identifier', async () => {
    getAnalyticsActivitiesMock.mockResolvedValue(
      onePage([
        activity({ activityId: 'parent-1', resourceType: ActivityAuditResourceType.TABLE }),
        activity({
          activityId: 'child-1',
          resourceType: ActivityAuditResourceType.TABLE_COLUMN,
          parentActivityId: 'parent-1',
        }),
      ]),
    );
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    const { successCallback } = await requestRows();

    const [rows] = successCallback.mock.calls[0] as [(DialActivity & { children?: DialActivity[] })[]];
    expect(rows.map((row) => row.activityId)).toEqual(['parent-1', 'child-1']);
    expect(rows.every((row) => row.children === undefined)).toBe(true);
    expect(rows[1].parentActivityId).toBe('parent-1');
    // A single page of the feed is asked for exactly once — no child lookup is issued.
    expect(getAnalyticsActivitiesMock).toHaveBeenCalledOnce();
  });

  test('renders the expander column for import groups and no Version column', () => {
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);

    const fields = lastColumnDefs().map((column) => column.field);
    expect(fields).toContain('expanderColumn');
    expect(fields).not.toContain('version');
    expect(fields).toContain(RESOURCE_ID_FIELD);
  });

  test('persists analytics column state under its own storage key', () => {
    featureFlagsMock.analyticsEnabled = true;
    render(<ActivityAuditList />);
    expect(lastListViewProps().storageKey).toBe('/activity-audit:config');

    act(() => {
      fireEvent.change(screen.getByLabelText('View'), { target: { value: ActivityAuditView.Analytics } });
    });
    expect(lastListViewProps().storageKey).toBe('/activity-audit:analytics');
  });

  test('renders no page-level Rollback button on the Analytics view', () => {
    featureFlagsMock.analyticsEnabled = true;
    render(<ActivityAuditList />);
    act(() => {
      fireEvent.change(screen.getByLabelText('View'), { target: { value: ActivityAuditView.Analytics } });
    });

    expect(screen.queryByText(RollbackI18nKey.Rollback)).toBeNull();
  });

  test('offers no Rollback row action on the Analytics view', () => {
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);

    expect(rowActionIds()).toEqual([ActionMenuOperationI18nKey.Open_in_new_tab]);
  });

  test('links the activity id, placed first, to the global detail page in a new tab', () => {
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);

    const columns = lastColumnDefs();
    const idColumn = columns.find((column) => column.field === 'activityId');
    const firstDataColumn = columns.find((column) => column.field !== EXPANDER_COLUMN_CEL_ID);
    const params = idColumn?.cellRendererParams as { getHref: (row: unknown) => string; isNewTab: boolean };

    expect(firstDataColumn?.field).toBe('activityId');
    expect(params.isNewTab).toBe(true);
    expect(params.getHref(activity())).toBe('/activity-audit/abc-123');
    expect(lastListViewProps().additionalGridOptions?.onCellClicked).toBeUndefined();
  });

  test('opens the global detail page in a new tab from the row action', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);

    const actionColumn = lastColumnDefs().find((column) => column.field === ACTIONS_COLUMN_CEL_ID);
    const { items } = (actionColumn?.cellRendererParams ?? {}) as {
      items: { id: string; onClick: (row?: DialActivity) => void }[];
    };
    items[0].onClick(activity());

    expect(openSpy).toHaveBeenCalledWith('/activity-audit/abc-123', '_blank');
    openSpy.mockRestore();
  });
});

describe('ActivityAuditList :: Analytics deleted-table child suppression', () => {
  const ACTIVITY_ID_FIELD = 'activityId';

  const tableDelete = (activityId: string, resourceId: string) =>
    activity({
      activityId,
      resourceId,
      resourceType: ActivityAuditResourceType.TABLE,
      activityType: ActivityAuditType.Delete,
    });

  const columnDelete = (activityId: string, resourceId: string, parentActivityId: string) =>
    activity({
      activityId,
      resourceId,
      parentActivityId,
      resourceType: ActivityAuditResourceType.TABLE_COLUMN,
      activityType: ActivityAuditType.Delete,
    });

  const parentLookupCalls = (fetchMock: typeof getAnalyticsActivitiesMock) =>
    fetchMock.mock.calls.filter((call) =>
      ((call[3] ?? []) as FilterDto[]).some((filter) => filter.column === ACTIVITY_ID_FIELD),
    );

  const listedIds = (successCallback: ReturnType<typeof vi.fn>) =>
    (successCallback.mock.calls[0][0] as DialActivity[]).map((row) => row.activityId);

  // The feed and the parent lookup are the same server action, so the mock answers by what a
  // call asks for rather than by call order: a lookup the component never issues then leaves no
  // queued answer behind to reach the next test.
  const mockFeedAndLookup = (feed: DialActivity[], onLookup: () => Promise<unknown>) =>
    getAnalyticsActivitiesMock.mockImplementation((...args: unknown[]) =>
      ((args[3] ?? []) as FilterDto[]).some((filter) => filter.column === ACTIVITY_ID_FIELD)
        ? onLookup()
        : Promise.resolve(onePage(feed)),
    );

  test('lists a table Delete without any of the column activities it recorded', async () => {
    getAnalyticsActivitiesMock.mockResolvedValue(
      onePage([
        tableDelete('parent-delete', 'chat_ratings'),
        columnDelete('col-1', 'chat_ratings:id', 'parent-delete'),
        columnDelete('col-2', 'chat_ratings:rating', 'parent-delete'),
        columnDelete('col-3', 'chat_ratings:chat_id', 'parent-delete'),
      ]),
    );
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    const { successCallback } = await requestRows();

    expect(listedIds(successCallback)).toEqual(['parent-delete']);
    // The parent arrived in the same page, so it costs no request to resolve.
    expect(parentLookupCalls(getAnalyticsActivitiesMock)).toHaveLength(0);
  });

  test('lists a column dropped from a living table with its parent identifier intact', async () => {
    getAnalyticsActivitiesMock.mockResolvedValue(
      onePage([
        activity({
          activityId: 'parent-update',
          resourceId: 'test_new_flow',
          resourceType: ActivityAuditResourceType.TABLE,
          activityType: ActivityAuditType.Update,
        }),
        columnDelete('dropped-column', 'test_new_flow:gate_probe_col', 'parent-update'),
      ]),
    );
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    const { successCallback } = await requestRows();

    const [rows] = successCallback.mock.calls[0] as [DialActivity[]];
    expect(rows.map((row) => row.activityId)).toEqual(['parent-update', 'dropped-column']);
    expect(rows[1].parentActivityId).toBe('parent-update');
  });

  test('issues no resolution request for a page whose rows name no parent', async () => {
    getAnalyticsActivitiesMock.mockResolvedValue(
      onePage([tableDelete('t1', 'orders'), activity({ activityId: 't2', resourceId: 'daily_rollup' })]),
    );
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    const { successCallback } = await requestRows();

    expect(getAnalyticsActivitiesMock).toHaveBeenCalledOnce();
    expect(listedIds(successCallback)).toEqual(['t1', 't2']);
  });

  test('resolves a parent absent from the page in one unfiltered lookup and suppresses its children', async () => {
    mockFeedAndLookup(
      [
        columnDelete('col-1', 'chat_ratings:id', 'parent-delete'),
        columnDelete('col-2', 'chat_ratings:rating', 'parent-delete'),
      ],
      () => Promise.resolve(onePage([tableDelete('parent-delete', 'chat_ratings')])),
    );
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    const { successCallback } = await requestRows();

    // One request for the whole page, carrying the parent identifiers and nothing else: a
    // resource-type or time filter here would hide the very parent being resolved.
    expect(getAnalyticsActivitiesMock).toHaveBeenNthCalledWith(
      2,
      PAGE_SIZE,
      0,
      [],
      [{ column: ACTIVITY_ID_FIELD, value: 'parent-delete', operator: FilterOperatorDto.INCLUDES }],
    );
    expect(parentLookupCalls(getAnalyticsActivitiesMock)).toHaveLength(1);
    expect(listedIds(successCallback)).toEqual([]);
  });

  test('lists a child whose parent the resolution does not answer for', async () => {
    mockFeedAndLookup([columnDelete('orphan', 'orders:total', 'never-answered')], () => Promise.resolve(onePage([])));
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    const { successCallback, failCallback } = await requestRows();

    expect(parentLookupCalls(getAnalyticsActivitiesMock)).toHaveLength(1);
    expect(listedIds(successCallback)).toEqual(['orphan']);
    expect(failCallback).not.toHaveBeenCalled();
  });

  test('lists the page and raises nothing when the parent lookup itself fails', async () => {
    mockFeedAndLookup([columnDelete('col-1', 'chat_ratings:id', 'parent-delete')], () =>
      Promise.reject(new Error('lookup unavailable')),
    );
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    const { successCallback, failCallback } = await requestRows();

    expect(parentLookupCalls(getAnalyticsActivitiesMock)).toHaveLength(1);
    expect(listedIds(successCallback)).toEqual(['col-1']);
    expect(failCallback).not.toHaveBeenCalled();
    expect(showNotificationMock).not.toHaveBeenCalled();
  });

  test('resolves no parent and suppresses no row on the Config view', async () => {
    const parent = tableDelete('parent-delete', 'chat_ratings');
    const child = columnDelete('col-1', 'chat_ratings:id', 'parent-delete');
    getActivitiesMock.mockResolvedValueOnce(onePage([parent, child])).mockResolvedValueOnce(onePage([child]));

    render(<ActivityAuditList />);
    const { successCallback } = await requestRows();

    expect(listedIds(successCallback)).toEqual(['parent-delete', 'col-1']);
    expect(parentLookupCalls(getActivitiesMock)).toHaveLength(0);
  });

  test('resolves no parent and suppresses no row on the Deployments view', async () => {
    getDeploymentActivitiesMock.mockResolvedValue(
      onePage([
        tableDelete('parent-delete', 'chat_ratings'),
        columnDelete('col-1', 'chat_ratings:id', 'parent-delete'),
      ]),
    );

    render(<ActivityAuditList viewMode={ActivityAuditView.Deployments} />);
    const { successCallback } = await requestRows();

    expect(listedIds(successCallback)).toEqual(['parent-delete', 'col-1']);
    expect(getDeploymentActivitiesMock).toHaveBeenCalledOnce();
    expect(parentLookupCalls(getDeploymentActivitiesMock)).toHaveLength(0);
  });
});

describe('ActivityAuditList :: Analytics entity audit tab', () => {
  test('requests the analytics feed with the resource-type in and resource-id co filter pair', async () => {
    renderAnalyticsTab();
    await requestRows();

    expect(getAnalyticsActivitiesMock).toHaveBeenCalledWith(
      PAGE_SIZE,
      0,
      [],
      expect.arrayContaining([
        { column: RESOURCE_TYPE_FIELD, value: 'Table,TableColumn', operator: FilterOperatorDto.INCLUDES },
        { column: RESOURCE_ID_FIELD, value: 'orders', operator: FilterOperatorDto.CONTAINS },
      ]),
    );
  });

  test('excludes an activity that belongs to a similarly named table', async () => {
    getAnalyticsActivitiesMock.mockResolvedValue(
      onePage([
        activity({ activityId: 'own-table', resourceId: 'orders' }),
        activity({
          activityId: 'own-column',
          resourceId: 'orders:total',
          resourceType: ActivityAuditResourceType.TABLE_COLUMN,
        }),
        activity({
          activityId: 'other-column',
          resourceId: 'my_orders:total',
          resourceType: ActivityAuditResourceType.TABLE_COLUMN,
        }),
      ]),
    );
    renderAnalyticsTab();
    const { successCallback } = await requestRows();

    const [rows] = successCallback.mock.calls[0] as [DialActivity[]];
    expect(rows.map((row) => row.resourceId)).toEqual(['orders', 'orders:total']);
  });

  test('keeps the Resource type and Resource identifier columns so a column activity names its column', () => {
    renderAnalyticsTab();

    const columns = lastColumnDefs();
    const resourceType = columns.find((column) => column.field === RESOURCE_TYPE_FIELD);
    const resourceId = columns.find((column) => column.field === RESOURCE_ID_FIELD);

    const formatResourceType = resourceType?.valueFormatter as (params: ValueFormatterParams) => string;

    expect(resourceId?.headerName).toBe('Resource identifier');
    expect(formatResourceType({ value: ActivityAuditResourceType.TABLE_COLUMN } as ValueFormatterParams)).toBe(
      EntitiesI18nKey.AnalyticsTableColumn,
    );
  });

  test('offers no Rollback row action', () => {
    renderAnalyticsTab();

    expect(rowActionIds()).toEqual([ActionMenuOperationI18nKey.Open_in_new_tab]);
    expect(rowActionIds()).not.toContain(ActionMenuOperationI18nKey.Resource_rollback);
  });

  test('gives no link to a rollback or import activity', () => {
    renderAnalyticsTab();

    const { getHref } = lastListViewProps() as { getHref: (row: unknown) => string | undefined };

    expect(getHref(activity({ activityType: ActivityAuditType.Rollback }))).toBeUndefined();
    expect(getHref(activity({ activityType: ActivityAuditType.Import }))).toBeUndefined();
  });

  test('links the activity id to the global detail page rather than an entity-namespaced route', () => {
    renderAnalyticsTab();

    const href = (lastListViewProps() as { getHref: (row: unknown) => string | undefined }).getHref(activity());

    expect(href).toBe('/activity-audit/abc-123');
    expect(lastListViewProps().additionalGridOptions?.onCellClicked).toBeUndefined();
  });

  test('reports an empty grid without a notification when the table has no recorded history', async () => {
    renderAnalyticsTab();
    const { successCallback, failCallback } = await requestRows();

    expect(successCallback).toHaveBeenCalledWith([], 0);
    expect(failCallback).not.toHaveBeenCalled();
    expect(showNotificationMock).not.toHaveBeenCalled();
  });

  test('shows the error the service gave when it refuses the feed request, and lists no rows', async () => {
    getAnalyticsActivitiesMock.mockResolvedValue({
      errorHeader: 'invalid_filter_value',
      errorMessage: "filter on column 'resourceType' expects one of [Table]",
      requestId: 'req-1',
    });
    renderAnalyticsTab();
    const { successCallback, failCallback } = await requestRows();

    expect(failCallback).toHaveBeenCalled();
    expect(successCallback).not.toHaveBeenCalled();
    expect(showNotificationMock).toHaveBeenCalledOnce();
    expect(JSON.stringify(showNotificationMock.mock.calls[0][0])).toContain('invalid_filter_value');
  });

  test('shows the failure message when the feed request is rejected', async () => {
    getAnalyticsActivitiesMock.mockRejectedValue(new Error('feed unavailable'));
    renderAnalyticsTab();
    const { successCallback, failCallback } = await requestRows();

    expect(failCallback).toHaveBeenCalled();
    expect(successCallback).not.toHaveBeenCalled();
    expect(JSON.stringify(showNotificationMock.mock.calls[0][0])).toContain('feed unavailable');
  });

  test('does not notify when a Config feed request fails', async () => {
    getActivitiesMock.mockRejectedValue(new Error('feed unavailable'));
    render(<ActivityAuditList entity={{ name: 'gpt-4' } as BaseEntity} entityType={ActivityAuditResourceType.MODEL} />);
    const { failCallback } = await requestRows();

    expect(failCallback).toHaveBeenCalled();
    expect(showNotificationMock).not.toHaveBeenCalled();
  });

  test('sends a picked Resource type list as it is, with the in operator', async () => {
    renderAnalyticsTab();
    await requestRows(0, PAGE_SIZE, {
      resourceType: { filter: 'Table,TableColumn', type: 'in', filterType: 'in' },
    });

    expect(getAnalyticsActivitiesMock.mock.calls[0][3]).toEqual(
      expect.arrayContaining([
        { column: 'resourceType', operator: FilterOperatorDto.INCLUDES, value: 'Table,TableColumn' },
      ]),
    );
  });

  test('lists no rows and sends no request for an Activity ID that is not a UUID', async () => {
    renderAnalyticsTab();
    const { successCallback } = await requestRows(0, PAGE_SIZE, {
      activityId: { filter: 'abc', type: 'equals', filterType: 'text' },
    });

    expect(successCallback).toHaveBeenCalledWith([], 0);
    expect(getAnalyticsActivitiesMock).not.toHaveBeenCalled();
  });

  test('sends an Activity ID that is a UUID with the equals operator', async () => {
    const id = '0190a0b0-1c2d-7e3f-8a4b-5c6d7e8f9a0b';
    renderAnalyticsTab();
    await requestRows(0, PAGE_SIZE, { activityId: { filter: id, type: 'equals', filterType: 'text' } });

    expect(getAnalyticsActivitiesMock.mock.calls[0][3]).toEqual(
      expect.arrayContaining([{ column: 'activityId', operator: FilterOperatorDto.EQUALS, value: id }]),
    );
  });

  test('re-requests the list with the time-range filters when the time period changes', async () => {
    renderAnalyticsTab();
    getAnalyticsActivitiesMock.mockClear();

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'change-period' }));
    });
    await requestRows();

    expect(getAnalyticsActivitiesMock).toHaveBeenCalledWith(
      PAGE_SIZE,
      0,
      [],
      expect.arrayContaining([
        expect.objectContaining({
          column: 'epochTimestampMs',
          operator: FilterOperatorDto.GREATER_THAN_OR_EQUAL,
        }),
        expect.objectContaining({ column: 'epochTimestampMs', operator: FilterOperatorDto.LESS_THAN_OR_EQUAL }),
      ]),
    );
  });
});

describe('ActivityAuditList :: Analytics pipeline audit tab', () => {
  const PIPELINE_NAME = 'daily_rollup';

  const renderPipelineTab = () =>
    render(
      <ActivityAuditList
        entity={{ name: PIPELINE_NAME } as BaseEntity}
        entityType={ActivityAuditResourceType.PIPELINE}
        viewMode={ActivityAuditView.Analytics}
      />,
    );

  const pipelineActivity = (overrides: Partial<DialActivity> = {}) =>
    activity({ resourceType: ActivityAuditResourceType.PIPELINE, resourceId: PIPELINE_NAME, ...overrides });

  const lastFeedFilters = (): FilterDto[] =>
    (getAnalyticsActivitiesMock.mock.calls[getAnalyticsActivitiesMock.mock.calls.length - 1][3] ?? []) as FilterDto[];

  test('requests the analytics feed with the exact resource-type and resource-id pair', async () => {
    renderPipelineTab();
    await requestRows();

    expect(getAnalyticsActivitiesMock).toHaveBeenCalledWith(
      PAGE_SIZE,
      0,
      [],
      expect.arrayContaining([
        {
          column: RESOURCE_ID_FIELD,
          value: PIPELINE_NAME,
          operator: FilterOperatorDto.EQUALS,
        },
        {
          column: RESOURCE_TYPE_FIELD,
          value: ActivityAuditResourceType.PIPELINE,
          operator: FilterOperatorDto.EQUALS,
        },
      ]),
    );
  });

  test('sends neither a substring nor a resource-type inclusion filter', async () => {
    renderPipelineTab();
    await requestRows();

    const operators = lastFeedFilters().map((filter) => filter.operator);
    expect(operators).not.toContain(FilterOperatorDto.CONTAINS);
    expect(operators).not.toContain(FilterOperatorDto.INCLUDES);
  });

  test('lists every activity the feed answers with, dropping none client-side', async () => {
    getAnalyticsActivitiesMock.mockResolvedValue(
      onePage([
        pipelineActivity({ activityId: 'created', activityType: ActivityAuditType.Create }),
        pipelineActivity({ activityId: 'updated', activityType: ActivityAuditType.Update }),
        pipelineActivity({ activityId: 'deleted', activityType: ActivityAuditType.Delete }),
      ]),
    );
    renderPipelineTab();
    const { successCallback } = await requestRows();

    const [rows] = successCallback.mock.calls[0] as [DialActivity[]];
    expect(rows.map((row) => row.activityId)).toEqual(['created', 'updated', 'deleted']);
  });

  test('renders the single-entity column set, with neither resource column nor Version nor an expander', () => {
    renderPipelineTab();

    const fields = lastColumnDefs().map((column) => column.field);
    expect(fields).not.toContain(RESOURCE_TYPE_FIELD);
    expect(fields).not.toContain(RESOURCE_ID_FIELD);
    expect(fields).not.toContain('version');
    expect(fields).not.toContain('expanderColumn');
    expect(fields).toContain('activityType');
    expect(fields).toContain('epochTimestampMs');
    expect(fields).toContain('initiatedEmail');
    expect(fields).toContain('activityId');
    expect(fields).toContain('parentActivityId');
  });

  test('lists a bulk-bumped update with the parent identifier the backend supplied', async () => {
    const tableUpdate = activity({
      activityId: 'table-update',
      resourceId: 'orders',
      resourceType: ActivityAuditResourceType.TABLE,
      activityType: ActivityAuditType.Update,
    });
    getAnalyticsActivitiesMock.mockImplementation((...args: unknown[]) =>
      ((args[3] ?? []) as FilterDto[]).some((filter) => filter.column === 'activityId')
        ? Promise.resolve(onePage([tableUpdate]))
        : Promise.resolve(onePage([pipelineActivity({ activityId: 'bumped', parentActivityId: 'table-update' })])),
    );
    renderPipelineTab();
    const { successCallback } = await requestRows();

    const [rows] = successCallback.mock.calls[0] as [DialActivity[]];
    expect(rows.map((row) => row.activityId)).toEqual(['bumped']);
    expect(rows[0].parentActivityId).toBe('table-update');
  });

  test('lists a Delete recorded by the target table deletion, which carries no parent', async () => {
    getAnalyticsActivitiesMock.mockResolvedValue(
      onePage([pipelineActivity({ activityId: 'target-dropped', activityType: ActivityAuditType.Delete })]),
    );
    renderPipelineTab();
    const { successCallback } = await requestRows();

    const [rows] = successCallback.mock.calls[0] as [DialActivity[]];
    expect(rows.map((row) => row.activityId)).toEqual(['target-dropped']);
    expect(rows[0].parentActivityId).toBeUndefined();
  });

  test('offers Open in a new tab and no Rollback row action', () => {
    renderPipelineTab();

    expect(rowActionIds()).toEqual([ActionMenuOperationI18nKey.Open_in_new_tab]);
    expect(rowActionIds()).not.toContain(ActionMenuOperationI18nKey.Resource_rollback);
  });

  test('links the activity id to the global audit detail page', () => {
    renderPipelineTab();

    const href = (lastListViewProps() as { getHref: (row: unknown) => string | undefined }).getHref(pipelineActivity());

    expect(href).toBe('/activity-audit/abc-123');
    expect(lastListViewProps().additionalGridOptions?.onCellClicked).toBeUndefined();
  });

  test('reports an empty grid without a notification for a pipeline with no recorded history', async () => {
    renderPipelineTab();
    const { successCallback, failCallback } = await requestRows();

    expect(successCallback).toHaveBeenCalledWith([], 0);
    expect(failCallback).not.toHaveBeenCalled();
    expect(showNotificationMock).not.toHaveBeenCalled();
  });

  test('re-requests the list with the time-range filters when the time period changes', async () => {
    renderPipelineTab();
    getAnalyticsActivitiesMock.mockClear();

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'change-period' }));
    });
    await requestRows();

    expect(getAnalyticsActivitiesMock).toHaveBeenCalledWith(
      PAGE_SIZE,
      0,
      [],
      expect.arrayContaining([
        expect.objectContaining({
          column: 'epochTimestampMs',
          operator: FilterOperatorDto.GREATER_THAN_OR_EQUAL,
        }),
        expect.objectContaining({ column: 'epochTimestampMs', operator: FilterOperatorDto.LESS_THAN_OR_EQUAL }),
      ]),
    );
  });
});

describe('ActivityAuditList :: Config view parent/child aggregation', () => {
  test('aggregates child activities under their parent and fetches them by parent identifier', async () => {
    const parent = activity({
      activityId: 'parent-1',
      resourceType: ActivityAuditResourceType.MODEL,
      resourceId: 'gpt-4',
    });
    const child = activity({
      activityId: 'child-1',
      resourceType: ActivityAuditResourceType.MODEL,
      resourceId: 'gpt-4',
      parentActivityId: 'parent-1',
    });
    getActivitiesMock.mockResolvedValueOnce(onePage([parent])).mockResolvedValueOnce(onePage([child]));

    render(<ActivityAuditList />);
    const { successCallback } = await requestRows();

    expect(getActivitiesMock).toHaveBeenNthCalledWith(
      2,
      PAGE_SIZE,
      0,
      [],
      [{ column: 'parentActivityId', value: 'parent-1', operator: FilterOperatorDto.INCLUDES }],
    );

    const [rows] = successCallback.mock.calls[0] as [(DialActivity & { children?: DialActivity[] })[]];
    expect(rows.map((row) => row.activityId)).toEqual(['parent-1', 'child-1']);
    expect(rows[0].children?.map((row) => row.activityId)).toEqual(['child-1']);
  });
});

describe('ActivityAuditList :: Config entity audit tab', () => {
  const renderConfigTab = () =>
    render(<ActivityAuditList entity={{ name: 'gpt-4' } as BaseEntity} entityType={ActivityAuditResourceType.MODEL} />);

  test('keeps its Rollback row action', () => {
    renderConfigTab();

    expect(rowActionIds()).toEqual([
      ActionMenuOperationI18nKey.Open_in_new_tab,
      ActionMenuOperationI18nKey.Resource_rollback,
    ]);
  });

  test('keeps the single-entity column set', () => {
    renderConfigTab();

    const fields = lastColumnDefs().map((column) => column.field);
    expect(fields).not.toContain(RESOURCE_TYPE_FIELD);
    expect(fields).not.toContain(RESOURCE_ID_FIELD);
    expect(fields).toContain('activityType');
  });

  test('requests the admin feed with the exact resource-id and resource-type pair', async () => {
    renderConfigTab();
    await requestRows();

    expect(getActivitiesMock).toHaveBeenCalledWith(
      PAGE_SIZE,
      0,
      [],
      expect.arrayContaining([
        { column: RESOURCE_ID_FIELD, value: 'gpt-4', operator: FilterOperatorDto.EQUALS },
        {
          column: RESOURCE_TYPE_FIELD,
          value: ActivityAuditResourceType.MODEL,
          operator: FilterOperatorDto.EQUALS,
        },
      ]),
    );
    expect(getAnalyticsActivitiesMock).not.toHaveBeenCalled();
  });
});

describe('ActivityAuditList :: Since Creation option', () => {
  const entityWithCreatedAt = { name: 'gpt-4', createdAt: '2026-01-01T00:00:00.000Z' } as BaseEntity;
  const entityWithoutCreatedAt = { name: 'gpt-4' } as BaseEntity;

  const lastTimeFilterOptions = (): TimeFilterOption[] =>
    (timeFilterPropsMock.mock.calls.at(-1)?.[0] as { timePeriodOptions: TimeFilterOption[] }).timePeriodOptions;

  afterEach(() => {
    vi.useRealTimers();
  });

  test('lists Since Creation after every sliding preset when the entity carries a usable createdAt', () => {
    render(<ActivityAuditList entity={entityWithCreatedAt} entityType={ActivityAuditResourceType.MODEL} />);

    const options = lastTimeFilterOptions();
    expect(options.slice(0, -1)).toEqual(timePeriodOptionsConfig);
    expect(options.at(-1)).toMatchObject({
      value: SINCE_CREATION_PERIOD_ID,
      label: TelemetryI18nKey.SinceCreation,
    });
  });

  test('omits Since Creation when the entity has no usable createdAt', () => {
    render(<ActivityAuditList entity={entityWithoutCreatedAt} entityType={ActivityAuditResourceType.MODEL} />);

    expect(lastTimeFilterOptions()).toEqual(timePeriodOptionsConfig);
  });

  test('omits Since Creation on the global activity-audit list with no entity in scope', () => {
    render(<ActivityAuditList />);

    expect(lastTimeFilterOptions()).toEqual(timePeriodOptionsConfig);
  });

  test('requests activity from the creation timestamp to the current request time when Since Creation is selected', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-05T10:00:00.000Z'));
    timePeriodMock = SINCE_CREATION_PERIOD_ID;

    render(<ActivityAuditList entity={entityWithCreatedAt} entityType={ActivityAuditResourceType.MODEL} />);
    await requestRows();

    expect(getActivitiesMock).toHaveBeenCalledWith(
      PAGE_SIZE,
      0,
      [],
      expect.arrayContaining([
        {
          column: 'epochTimestampMs',
          operator: FilterOperatorDto.GREATER_THAN_OR_EQUAL,
          value: new Date('2026-01-01T00:00:00.000Z').getTime().toString(),
        },
        {
          column: 'epochTimestampMs',
          operator: FilterOperatorDto.LESS_THAN_OR_EQUAL,
          value: new Date('2026-03-05T10:00:00.000Z').getTime().toString(),
        },
      ]),
    );
  });
});

describe('ActivityAuditList :: Analytics import grouping', () => {
  const IMPORT_ID_FIELD = 'importId';
  const GROUP_ID = 'import:i-1';

  const isImportRequest = (args: unknown[]) =>
    ((args[3] ?? []) as FilterDto[]).some((filter) => filter.column === IMPORT_ID_FIELD);

  const importRequests = () => getAnalyticsActivitiesMock.mock.calls.filter(isImportRequest);

  const listedIds = (successCallback: ReturnType<typeof vi.fn>) =>
    (successCallback.mock.calls[0][0] as DialActivity[]).map((row) => row.activityId);

  const imported = (activityId: string) =>
    activity({ activityId, importId: 'i-1', activityType: ActivityAuditType.Create });

  test('groups an import under one Import row, requesting it by importId', async () => {
    getAnalyticsActivitiesMock.mockImplementation((...args: unknown[]) =>
      Promise.resolve(
        isImportRequest(args)
          ? onePage([imported('p1'), imported('p2')])
          : onePage([imported('p1'), activity({ activityId: 'plain' }), imported('p2')]),
      ),
    );
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    const { successCallback } = await requestRows();

    expect(listedIds(successCallback)).toEqual([GROUP_ID, 'p1', 'p2', 'plain']);
    expect(importRequests()).toHaveLength(1);
    expect(importRequests()[0][3]).toContainEqual({
      column: IMPORT_ID_FIELD,
      value: 'i-1',
      operator: FilterOperatorDto.INCLUDES,
    });
  });

  test('lists an import spanning two pages once, complete', async () => {
    getAnalyticsActivitiesMock.mockImplementation((...args: unknown[]) => {
      if (isImportRequest(args)) return Promise.resolve(onePage([imported('p1'), imported('p2'), imported('p3')]));
      return Promise.resolve(
        args[1] === 0
          ? { data: [imported('p1')], total: 3, totalPages: 2 }
          : { data: [imported('p2'), activity({ activityId: 'plain' })], total: 3, totalPages: 2 },
      );
    });
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    const { successCallback } = await requestRows(0, PAGE_SIZE * 3);

    expect(listedIds(successCallback)).toEqual([GROUP_ID, 'p1', 'p2', 'p3', 'plain']);
    expect(importRequests()).toHaveLength(1);
  });

  test.each([
    ['rejected', () => Promise.reject(new Error('down'))],
    ['answered with no page', () => Promise.resolve(null)],
  ])('lists an import flat on this and later pages when its request is %s', async (_, failure) => {
    getAnalyticsActivitiesMock.mockImplementation((...args: unknown[]) => {
      if (isImportRequest(args)) return failure();
      return Promise.resolve(
        args[1] === 0
          ? { data: [imported('p1')], total: 2, totalPages: 2 }
          : { data: [imported('p2')], total: 2, totalPages: 2 },
      );
    });
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    const { successCallback, failCallback } = await requestRows(0, PAGE_SIZE * 3);

    expect(failCallback).not.toHaveBeenCalled();
    expect(listedIds(successCallback)).toEqual(['p1', 'p2']);
    // A failed import is not asked for again on the next page.
    expect(importRequests()).toHaveLength(1);
  });

  test("requests an import's activities with the reader's filters as well", async () => {
    getAnalyticsActivitiesMock.mockImplementation((...args: unknown[]) => Promise.resolve(onePage([imported('p1')])));
    render(<ActivityAuditList viewMode={ActivityAuditView.Analytics} />);
    await requestRows();

    const feedFilters = getAnalyticsActivitiesMock.mock.calls.find(
      (call) => !isImportRequest(call),
    )?.[3] as FilterDto[];
    expect(feedFilters.length).toBeGreaterThan(0);
    expect(importRequests()[0][3]).toEqual(expect.arrayContaining(feedFilters));
  });

  test('keeps an entity Audit tab flat, without the expander column', async () => {
    getAnalyticsActivitiesMock.mockResolvedValue(onePage([imported('p1')]));
    renderAnalyticsTab();
    const { successCallback } = await requestRows();

    expect(listedIds(successCallback)).toEqual(['p1']);
    expect(importRequests()).toHaveLength(0);
    expect(lastColumnDefs().map((column) => column.field)).not.toContain('expanderColumn');
  });
});

describe('ActivityAuditList :: related-entity links', () => {
  const linkParams = (field: string) =>
    lastColumnDefs().find((column) => column.field === field)?.cellRendererParams as
      | { getHref: (row: unknown) => string | undefined; isNewTab: boolean }
      | undefined;

  test('links the resource identifier to the audited resource in a new tab', () => {
    render(<ActivityAuditList />);

    const params = linkParams('resourceId');

    expect(params?.isNewTab).toBe(true);
    expect(
      params?.getHref(activity({ resourceType: ActivityAuditResourceType.PIPELINE, resourceId: 'daily_rollup' })),
    ).toBe('/pipelines/daily_rollup');
  });

  test('links a deployment manager resource to its details page', () => {
    expect(
      getResourceHref(activity({ resourceType: ActivityAuditResourceType.MCP_DEPLOYMENT, resourceId: 'mcp-1' })),
    ).toBe('/containers/mcp-1');
  });

  test('gives no resource link for an admin backend entity', () => {
    expect(
      getResourceHref(activity({ resourceType: ActivityAuditResourceType.MODEL, resourceId: 'gpt-4' })),
    ).toBeUndefined();
  });

  test('links the parent id to the parent activity in a new tab', () => {
    render(<ActivityAuditList />);

    const params = linkParams('parentActivityId');

    expect(params?.isNewTab).toBe(true);
    expect(params?.getHref(activity({ parentActivityId: 'parent-1' }))).toBe('/activity-audit/parent-1');
  });

  test('gives no resource link when the row has no identifier', () => {
    expect(
      getResourceHref(activity({ resourceType: ActivityAuditResourceType.PIPELINE, resourceId: '' })),
    ).toBeUndefined();
  });

  test('gives no parent link when the row has no parent', () => {
    expect(getParentActivityHref(activity({ parentActivityId: undefined }))).toBeUndefined();
  });
});
