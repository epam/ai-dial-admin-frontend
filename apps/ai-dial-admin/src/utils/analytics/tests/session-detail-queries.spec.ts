import { describe, expect, test } from 'vitest';

import {
  CHAT_ID_SESSION_SOURCE,
  SESSIONS_ENTITY,
  SESSION_FEEDBACK_LIMIT,
  SESSION_SPAN_LIMIT,
  SPAN_BASE_FIELDS,
  SESSION_TRACE_PAGE_SIZE,
  OPTIONAL_DETAIL_SELECT_FIELDS,
  REQUIRED_DETAIL_SELECT_FIELDS,
  USAGE_LOG_ENTITY,
} from '@/src/constants/analytics/sessions-trace';
import {
  SessionTraceFigureField,
  SessionTracePageField,
  SessionTraceWindow,
  SessionsField,
  ResponseRatingsField,
  UsageLogField,
  SessionScope,
} from '@/src/models/analytics/sessions-trace';
import { AnalyticsEntityField, AnalyticsFieldType } from '@/src/models/analytics/entity';
import {
  QueryExprType,
  QueryFieldExpr,
  QueryGroup,
  QueryLogicalOperator,
  QueryMode,
  QueryOffsetPage,
  QueryOperator,
  QueryOutputColumn,
  QueryPredicate,
  QuerySortDirection,
  QueryValueExpr,
  QueryValueType,
} from '@/src/models/analytics/query';
import { col, field, fn, fnIf, value } from '@/src/utils/analytics/query-build';
import {
  buildSessionDetailQuery,
  buildSessionRatedResponsesQuery,
  buildSessionSpansQuery,
  buildSessionTraceFiguresQuery,
  buildSessionTracePageQuery,
  buildSessionTraceRootsQuery,
} from '@/src/utils/analytics/sessions-queries';
import { paddedUtcDayRange } from '@/src/utils/analytics/session-formatting';

const CHAT_ID = 'Lrr0e6L5bpTND3IY_dN0_';
const CHAT_SCOPE: SessionScope = { id: CHAT_ID, source: CHAT_ID_SESSION_SOURCE };
const ALL_FIELDS: string[] = Object.values(SessionsField);
// The builder takes the schema's fields rather than their names, because the insight half of the select is
// discovered from the namespace and the panel reads the type off the same report.
const ROLE_FIELD_TYPES: Record<string, AnalyticsFieldType> = {
  [SessionsField.LastRequestTime]: AnalyticsFieldType.Timestamp,
  [SessionsField.TotalPrice]: AnalyticsFieldType.Decimal,
  [SessionsField.TurnCount]: AnalyticsFieldType.Long,
};
const asSchemaFields = (names: string[]): AnalyticsEntityField[] =>
  names.map((name) => ({
    name,
    source: name.slice(name.indexOf('.') + 1),
    type: ROLE_FIELD_TYPES[name] ?? AnalyticsFieldType.String,
  }));
const detailQuery = (availableFields: string[] | undefined = ALL_FIELDS) =>
  buildSessionDetailQuery(CHAT_ID, availableFields && asSchemaFields(availableFields));
const TRACE_ID = '0a3f1d9c8b7e6a5f';
const BODY_COLUMNS = ['request_body', 'response_body'];

const selectedNames = (select?: QueryOutputColumn[]): string[] =>
  (select ?? []).map((column) => (column.expr as QueryFieldExpr).name);

const asPredicate = (filter: unknown): QueryPredicate => filter as QueryPredicate;

// The turn query aliases the rollup's columns to the names the timeline reads, so a test asserts which
// rollup column ended up under a given alias.
const fieldOf = (select: QueryOutputColumn[] | undefined, alias: string): string | undefined =>
  ((select ?? []).find((column) => column.as === alias)?.expr as QueryFieldExpr | undefined)?.name;

describe('buildSessionDetailQuery', () => {
  test('reads the sessions entity in row mode', () => {
    const query = detailQuery();

    expect(query.entity).toBe(SESSIONS_ENTITY);
    expect(query.mode).toBe(QueryMode.Row);
    expect(query.group_by).toBeUndefined();
  });

  test('filters to one session by equality and requests a single row', () => {
    const query = detailQuery();
    const predicate = asPredicate(query.filter);

    expect(predicate.op).toBe(QueryOperator.Eq);
    expect(predicate.args[0]).toEqual({ type: QueryExprType.Field, name: SessionsField.ChatId });
    expect(predicate.args[1]).toEqual({
      type: QueryExprType.Value,
      value_type: QueryValueType.String,
      value: CHAT_ID,
    });

    const page = query.page as QueryOffsetPage;
    expect(page.offset).toBe(0);
    expect(page.limit).toBe(1);
    expect(page.include_total).toBe(true);
  });

  // The count is a canary: the enum is what the detail select enumerates, so a member added without a place
  // to render it silently widens every single-session query.
  test('selects every stored column of the rollup', () => {
    const names = selectedNames(detailQuery().select);

    expect(names).toEqual(Object.values(SessionsField));
    expect(names).toHaveLength(25);
  });

  // `traces` is catalogued heavy, so a default projection returns no value for it and the metadata panel's
  // trace field would read empty against a row that carries it.
  test('names the heavy trace column explicitly', () => {
    const names = selectedNames(detailQuery().select);

    expect(names).toContain(SessionsField.Traces);
    expect(detailQuery().select?.length).toBeGreaterThan(0);
  });

  test('names the insight columns by their qualified flat names', () => {
    const names = selectedNames(detailQuery().select);

    expect(names).toContain('session_insights.title');
    expect(names).toContain(SessionsField.InsightTitle);
  });

  test('names every descriptive insight column, not a subset', () => {
    const names = selectedNames(detailQuery().select);

    expect(names).toEqual(
      expect.arrayContaining([
        SessionsField.InsightSummary,
        SessionsField.InsightSentiment,
        SessionsField.InsightActivityType,
        SessionsField.InsightActivitySubTaskType,
        SessionsField.InsightTopic,
        SessionsField.InsightTopics,
        SessionsField.InsightLanguage,
        SessionsField.InsightResolutionStatus,
      ]),
    );
  });

  test('omits one descriptive insight column the schema does not report', () => {
    const withoutResolution = ALL_FIELDS.filter((name) => name !== SessionsField.InsightResolutionStatus);
    const names = selectedNames(detailQuery(withoutResolution).select);

    expect(names).not.toContain(SessionsField.InsightResolutionStatus);
    expect(names).toContain(SessionsField.InsightSentiment);
    expect(names).toContain(SessionsField.InsightSummary);
  });

  // The point of deriving the select from the namespace rather than a list: a column the enrichment gains is
  // asked for with no frontend release, which is what an enumerated list could never do.
  test('names an insight column no frontend list enumerates', () => {
    const names = selectedNames(detailQuery([...ALL_FIELDS, 'session_insights.risk_level']).select);

    expect(names).toContain('session_insights.risk_level');
  });

  test.each([AnalyticsFieldType.Object, AnalyticsFieldType.Array, AnalyticsFieldType.Map])(
    'names a %s insight column, which the panel renders as Metadata does',
    (type) => {
      const fields: AnalyticsEntityField[] = [
        ...asSchemaFields(ALL_FIELDS),
        { name: 'session_insights.evidence', source: 'evidence', type },
      ];
      const names = selectedNames(buildSessionDetailQuery(CHAT_ID, fields).select);

      expect(names).toContain('session_insights.evidence');
      expect(names).toContain(SessionsField.InsightSummary);
    },
  );

  test('names no insight column when the schema reports none', () => {
    const withoutInsights = ALL_FIELDS.filter((name) => !name.startsWith('session_insights.'));
    const names = selectedNames(detailQuery(withoutInsights).select);

    expect(names.some((name) => name.startsWith('session_insights.'))).toBe(false);
    expect(names).toContain(SessionsField.ChatId);
  });

  test('treats every descriptive insight field as optional', () => {
    expect(OPTIONAL_DETAIL_SELECT_FIELDS).toEqual(
      expect.arrayContaining([
        SessionsField.InsightSummary,
        SessionsField.InsightSentiment,
        SessionsField.InsightActivityType,
        SessionsField.InsightActivitySubTaskType,
        SessionsField.InsightTopic,
        SessionsField.InsightLanguage,
        SessionsField.InsightResolutionStatus,
      ]),
    );
    expect(REQUIRED_DETAIL_SELECT_FIELDS.some((name) => name.startsWith('session_insights.'))).toBe(false);
  });

  test('names no field twice', () => {
    const names = selectedNames(detailQuery().select);

    expect(new Set(names).size).toBe(names.length);
  });

  test('omits the columns an instance does not carry', () => {
    const withoutInsights = ALL_FIELDS.filter((name) => !name.startsWith('session_insights.'));
    const names = selectedNames(detailQuery(withoutInsights).select);

    expect(names).not.toContain(SessionsField.InsightTitle);
    expect(names).toContain(SessionsField.Traces);
    expect(names).toContain(SessionsField.ChatId);
  });

  test('names a column of the record no frontend list enumerates', () => {
    const names = selectedNames(detailQuery([...ALL_FIELDS, 'cache_creation_tokens']).select);

    expect(names).toContain('cache_creation_tokens');
  });

  test('names a sensitive column only where the schema reports it', () => {
    const sensitive: AnalyticsEntityField = {
      name: 'user_email',
      source: 'user_email',
      type: AnalyticsFieldType.String,
      sensitive: true,
    };

    expect(
      selectedNames(buildSessionDetailQuery(CHAT_ID, [...asSchemaFields(ALL_FIELDS), sensitive]).select),
    ).toContain('user_email');
    expect(selectedNames(buildSessionDetailQuery(CHAT_ID, asSchemaFields(ALL_FIELDS)).select)).not.toContain(
      'user_email',
    );
    expect(selectedNames(buildSessionDetailQuery(CHAT_ID).select)).not.toContain('user_email');
  });

  test('never names a heavy column the schema reports beyond the known ones', () => {
    const fields: AnalyticsEntityField[] = [
      ...asSchemaFields(ALL_FIELDS),
      { name: 'raw_blob', source: 'raw_blob', type: AnalyticsFieldType.String, heavy: true },
    ];
    const names = selectedNames(buildSessionDetailQuery(CHAT_ID, fields).select);

    expect(names).not.toContain('raw_blob');
  });

  test('names the cached prompt tokens only where the schema reports the column', () => {
    const withoutCache = ALL_FIELDS.filter((name) => name !== SessionsField.CachedPromptTokens);

    expect(selectedNames(detailQuery(ALL_FIELDS).select)).toContain(SessionsField.CachedPromptTokens);
    expect(selectedNames(detailQuery(withoutCache).select)).not.toContain(SessionsField.CachedPromptTokens);
  });

  test('names the required core alone when no schema is available', () => {
    const names = selectedNames(buildSessionDetailQuery(CHAT_ID).select);

    expect([...names].sort()).toEqual([...REQUIRED_DETAIL_SELECT_FIELDS].sort());
    expect(names).not.toContain(SessionsField.Traces);
    expect(names).not.toContain(SessionsField.InsightTitle);
  });

  // The split is the contract the projection rests on: a field classified as neither would be named
  // unconditionally and take the whole query down on an instance that lacks it.
  test('classifies every field of the entity as required or optional', () => {
    expect([...REQUIRED_DETAIL_SELECT_FIELDS, ...OPTIONAL_DETAIL_SELECT_FIELDS].sort()).toEqual(
      [...Object.values(SessionsField)].sort(),
    );
  });

  // The list query bounds last_request_time to the selected period; a detail view addressed by id must
  // resolve whatever period the log was showing, so a bookmark cannot break as a session ages out.
  test('carries no time bound', () => {
    const query = detailQuery();
    const serialized = JSON.stringify(query.filter);

    expect(serialized).not.toContain(SessionsField.LastRequestTime);
    expect(serialized).not.toContain(SessionsField.FirstRequestTime);
    expect(asPredicate(query.filter).op).toBe(QueryOperator.Eq);
  });

  test('requests no sensitive column', () => {
    const names = selectedNames(detailQuery().select);

    for (const sensitive of ['request_body', 'response_body', 'jwt_claims', 'request_tags']) {
      expect(names).not.toContain(sensitive);
    }
  });

  test('encodes an id containing path separators verbatim into the value', () => {
    const pathLike = 'sessions/eRxsos/chathub-claude4__E2ESession';
    const predicate = asPredicate(buildSessionDetailQuery(pathLike).filter);

    expect((predicate.args[1] as QueryValueExpr).value).toBe(pathLike);
  });
});

describe('buildSessionRatedResponsesQuery', () => {
  const NS = 'response_feedback';
  const WINDOW = paddedUtcDayRange(['2026-07-22T11:50:28.506Z', '2026-07-22T12:00:52.157Z']) as SessionTraceWindow;
  const ratedQuery = (overrides: Partial<Parameters<typeof buildSessionRatedResponsesQuery>[0]> = {}) =>
    buildSessionRatedResponsesQuery({
      scope: CHAT_SCOPE,
      window: WINDOW,
      namespace: NS,
      limit: SESSION_FEEDBACK_LIMIT,
      isCommentTextReadable: false,
      ...overrides,
    });
  const aliases = (select?: QueryOutputColumn[]) =>
    (select ?? []).map(({ as, expr }) => as ?? (expr as QueryFieldExpr).name);

  test('reads the usage log grouped by response id, so a response recorded on two hops is listed once', () => {
    const query = ratedQuery();

    expect(query.entity).toBe(USAGE_LOG_ENTITY);
    expect(query.mode).toBe(QueryMode.Aggregate);
    expect(query.group_by).toEqual([UsageLogField.ResponseId]);
  });

  test('reads every figure from the rating enrichment namespace', () => {
    const query = ratedQuery();

    expect(aliases(query.select)).toEqual([
      ResponseRatingsField.ResponseId,
      ResponseRatingsField.FirstRateTime,
      ResponseRatingsField.LastRateTime,
      ResponseRatingsField.RatePosCount,
      ResponseRatingsField.RateZeroCount,
      ResponseRatingsField.RateNegCount,
      ResponseRatingsField.RateDistinctCount,
      ResponseRatingsField.CommentCount,
    ]);
    expect(JSON.stringify(query.select)).toContain(`${NS}.${ResponseRatingsField.RatePosCount}`);
  });

  test('names the comment text only when the caller may read it', () => {
    expect(aliases(ratedQuery().select)).not.toContain(ResponseRatingsField.CommentSample);
    expect(aliases(ratedQuery({ isCommentTextReadable: true }).select)).toContain(ResponseRatingsField.CommentSample);
  });

  test('scopes the read to the session hops inside its window, rated responses only', () => {
    const filter = JSON.stringify(ratedQuery().filter);

    expect(filter).toContain(CHAT_ID);
    expect(filter).toContain(UsageLogField.RequestTime);
    expect(filter).toContain(`${NS}.${ResponseRatingsField.RateEventCount}`);
  });

  test('sorts most recently rated first, bounded by the limit', () => {
    const query = ratedQuery({ limit: 50 });

    expect(query.sort?.[0]).toEqual({ field: ResponseRatingsField.LastRateTime, dir: QuerySortDirection.Desc });
    expect((query.page as QueryOffsetPage).limit).toBe(50);
  });
});

describe('buildSessionSpansQuery', () => {
  // The projection is the caller's now: it resolves the field set against the fetched schema, and falls
  // back to the columns the tree is built from.
  const query = (names: string[] = SPAN_BASE_FIELDS) => buildSessionSpansQuery(TRACE_ID, SESSION_SPAN_LIMIT, names);

  test('reads the usage log in row mode, with no grouping', () => {
    const built = query();

    expect(built.entity).toBe(USAGE_LOG_ENTITY);
    expect(built.mode).toBe(QueryMode.Row);
    expect(built.group_by).toBeUndefined();
  });

  // Scoped by the trace alone. A chat-id predicate here excluded the rows the listing counts — a root
  // carrying no session header, and the Core-internal calls recorded under the trace — so the drawer
  // reported fewer hops than the card that opened it, and the root the card describes was missing from its
  // own span tree.
  test('narrows to one trace and does not require the session header', () => {
    const filter = query().filter as QueryPredicate;

    expect(filter.args[0]).toEqual({ type: QueryExprType.Field, name: UsageLogField.TraceId });
    expect((filter.args[1] as QueryValueExpr).value).toBe(TRACE_ID);
  });

  test('names no chat id anywhere in the query', () => {
    expect(JSON.stringify(query())).not.toContain(UsageLogField.ChatId);
  });

  test('selects the span hierarchy, its cost and what each hop did', () => {
    const names = selectedNames(query().select);

    expect(names).toEqual(SPAN_BASE_FIELDS);
  });

  // Exactly what it was handed, in that order. A projection that added a column of its own would name one
  // the caller never checked against the schema, and one unknown field rejects the whole read.
  test('names the fields it was given and nothing else', () => {
    const names = selectedNames(query([UsageLogField.CoreSpanId, 'usage_client_identity.client_type']).select);

    expect(names).toEqual([UsageLogField.CoreSpanId, 'usage_client_identity.client_type']);
  });

  // The inspector's only pre-body facts. Plain columns, so the Request tab's message count is known before
  // anything is fetched and stays right when a body read is clamped or withheld.
  test('names the request size and message count without naming a body column', () => {
    const names = selectedNames(query().select);

    expect(names).toContain(UsageLogField.NumberRequestMessages);
    expect(names).toContain(UsageLogField.RequestBodyBytes);
    expect(names).not.toContain(UsageLogField.RequestBody);
    expect(names).not.toContain(UsageLogField.ResponseBody);
  });

  // Ordinary non-heavy columns of the entity, so unlike the assembled response they need no schema gate.
  test('names the MCP columns unconditionally', () => {
    const names = selectedNames(query().select);

    expect(names).toContain(UsageLogField.McpMethod);
    expect(names).toContain(UsageLogField.McpToolCallName);
    expect(names).toContain(UsageLogField.ExecutionPath);
  });

  test('reads no body column', () => {
    const names = selectedNames(query().select);

    for (const column of BODY_COLUMNS) {
      expect(names).not.toContain(column);
    }
  });

  // Offsets in the trace are measured from the earliest hop, so the spans have to arrive in that order.
  test('orders hops by when they were made and asks how many there are', () => {
    const built = query();

    expect(built.sort).toEqual([{ field: UsageLogField.RequestTime, dir: QuerySortDirection.Asc }]);

    const page = built.page as QueryOffsetPage;
    expect(page.limit).toBe(SESSION_SPAN_LIMIT);
    expect(page.include_total).toBe(true);
  });
});

const PROJECT_ID = 'demo-project';
const PAGE_TRACE_IDS = ['0a3f1d9c8b7e6a5f', 'bee062c1e8b0b4d9'];
// Noon UTC, so a containing-day bound and a padded one are unambiguously different.
const NOON_UTC = Date.UTC(2026, 7, 27, 12, 0, 0);
const DAY_MS = 24 * 60 * 60 * 1000;

const window = () => paddedUtcDayRange([NOON_UTC]) as SessionTraceWindow;

const predicatesOf = (filter: unknown): QueryPredicate[] =>
  ((filter as QueryGroup).args ?? []).map((node) => node as QueryPredicate);

const namesInFilter = (filter: unknown): string[] =>
  predicatesOf(filter).map((node) => (node.args?.[0] as QueryFieldExpr | undefined)?.name ?? '');

const boundsOf = (filter: unknown): { fromMs: number; toMs: number } => {
  const times = predicatesOf(filter).filter(
    (node) => (node.args?.[0] as QueryFieldExpr | undefined)?.name === UsageLogField.RequestTime,
  );
  const valueAt = (op: QueryOperator) =>
    Number((times.find((node) => node.op === op)?.args[1] as QueryValueExpr).value);

  return { fromMs: valueAt(QueryOperator.Ge), toMs: valueAt(QueryOperator.Le) };
};

describe('paddedUtcDayRange', () => {
  test('expands to whole UTC days and then pads a further day at each end', () => {
    const { fromMs, toMs } = window();

    expect(fromMs).toBe(Date.UTC(2026, 7, 27) - DAY_MS);
    expect(toMs).toBe(Date.UTC(2026, 7, 28) - 1 + DAY_MS);
  });

  // The bound has to cover rows the read it was derived from could not see: a root span starts before its
  // children, and a Core-internal root fires after its parent's last child. Rounding to the *containing*
  // day leaves no margin at exactly the boundary those offsets straddle.
  test('covers a root recorded just before midnight and its child just after', () => {
    const rootMs = Date.UTC(2026, 7, 27, 23, 59, 59, 700);
    const childMs = Date.UTC(2026, 7, 28, 0, 0, 0, 100);
    const { fromMs, toMs } = paddedUtcDayRange([childMs]) as SessionTraceWindow;

    expect(rootMs).toBeGreaterThanOrEqual(fromMs);
    expect(rootMs).toBeLessThanOrEqual(toMs);
    expect(childMs).toBeLessThanOrEqual(toMs);
  });

  // Guards the regression the padding exists to prevent: an unpadded containing-day floor would sit above
  // the root's own timestamp, so asserting UTC-ness alone would pass a query that still clips.
  test('the padding, not just the day boundary, is what covers that root', () => {
    const childMs = Date.UTC(2026, 7, 28, 0, 0, 0, 100);
    const containingDayFloor = Date.UTC(2026, 7, 28);
    const rootMs = Date.UTC(2026, 7, 27, 23, 59, 59, 700);

    expect(rootMs).toBeLessThan(containingDayFloor);
    expect(rootMs).toBeGreaterThanOrEqual((paddedUtcDayRange([childMs]) as SessionTraceWindow).fromMs);
  });

  test('returns nothing when no time was recorded', () => {
    expect(paddedUtcDayRange([null, 'not a time'])).toBeNull();
  });
});

describe('buildSessionTracePageQuery', () => {
  const query = () => buildSessionTracePageQuery(CHAT_SCOPE, PROJECT_ID, window(), null, SESSION_TRACE_PAGE_SIZE);

  test('groups the hop log by trace', () => {
    const built = query();

    expect(built.entity).toBe(USAGE_LOG_ENTITY);
    expect(built.mode).toBe(QueryMode.Aggregate);
    expect(built.group_by).toEqual([UsageLogField.TraceId]);
  });

  // The one query of the three that may carry the project: it is already restricted to rows carrying the
  // chat id, and a trace's labelled rows are single-project. It is also the only prune available, since
  // chat_id is not in the table's sort key.
  test('filters by the session, its project and the padded window', () => {
    const names = namesInFilter(query().filter);

    expect(names).toContain(UsageLogField.ChatId);
    expect(names).toContain(UsageLogField.ProjectId);
    expect(names.filter((name) => name === UsageLogField.RequestTime)).toHaveLength(2);
  });

  test('yields the trace id and its own two bounds under their aliases', () => {
    const aliases = (query().select ?? []).map((column) => column.as);

    expect(aliases).toEqual([undefined, SessionTracePageField.FirstRequestTime, SessionTracePageField.LastRequestTime]);
    expect(selectedNames(query().select)[0]).toBe(UsageLogField.TraceId);
  });

  // Deliberately figure-free. A sum resolved under a chat-id filter is computed without the rows that
  // filter excludes, which is the defect this listing exists to fix — so the figures come from the pass
  // that carries no chat id, and this one returns only what scopes the other two.
  test('resolves no figures of its own', () => {
    const serialized = JSON.stringify(query().select);

    expect(serialized).not.toContain(UsageLogField.TotalTokens);
    expect(serialized).not.toContain(UsageLogField.DeploymentPrice);
    expect(serialized).not.toContain(UsageLogField.Success);
  });

  // Newest-first is sound only because paging is by keyset: a newly recorded trace sorts to the front, where no
  // cursor reaches it, instead of shifting an offset. The trace id keeps a boundary from being arbitrary.
  test('orders descending by the trace start, tie-broken by trace id', () => {
    expect(query().sort).toEqual([
      { field: SessionTracePageField.FirstRequestTime, dir: QuerySortDirection.Desc },
      { field: UsageLogField.TraceId, dir: QuerySortDirection.Desc },
    ]);
  });

  test('pages by keyset at the listing page size, never by offset', () => {
    const page = buildSessionTracePageQuery(
      CHAT_SCOPE,
      PROJECT_ID,
      window(),
      { firstRequestTime: 1000, traceId: 't1' },
      SESSION_TRACE_PAGE_SIZE,
    ).page as QueryOffsetPage;

    expect(page.offset).toBe(0);
    expect(page.limit).toBe(SESSION_TRACE_PAGE_SIZE);
  });
});

describe('buildSessionTraceRootsQuery', () => {
  const query = () => buildSessionTraceRootsQuery(PAGE_TRACE_IDS, window(), SESSION_TRACE_PAGE_SIZE);

  test('reads root spans of the page traces, located by trace id alone', () => {
    const names = namesInFilter(query().filter);

    expect(names).toContain(UsageLogField.CoreParentSpanId);
    expect(names).toContain(UsageLogField.TraceId);
    expect(names).not.toContain(UsageLogField.ChatId);
  });

  // Required in the projection, forbidden in the filter. The Core-internal marker compares the root's
  // project against the session's, so the value must be read; filtering on it would drop the
  // Core-internal roots the marker exists to identify.
  test('projects the project id but never filters on it', () => {
    expect(selectedNames(query().select)).toContain(UsageLogField.ProjectId);
    expect(namesInFilter(query().filter)).not.toContain(UsageLogField.ProjectId);
  });

  test('projects the card fields and no body column', () => {
    const names = selectedNames(query().select);

    for (const column of [
      UsageLogField.TraceId,
      UsageLogField.CoreSpanId,
      UsageLogField.RequestTime,
      UsageLogField.OperationDurationMs,
      UsageLogField.Success,
      UsageLogField.ResponseStatus,
      UsageLogField.TotalTokens,
      UsageLogField.TotalPrice,
      UsageLogField.DeploymentPrice,
      UsageLogField.ClientSessionId,
      UsageLogField.RequestUri,
      UsageLogField.EventKind,
      UsageLogField.NumberRequestMessages,
      UsageLogField.Deployment,
    ]) {
      expect(names).toContain(column);
    }
    for (const column of BODY_COLUMNS) {
      expect(names).not.toContain(column);
    }
  });

  test('projects no cache column', () => {
    const names = selectedNames(query().select);

    expect(names).not.toContain(UsageLogField.CachedPromptTokens);
    expect(names).not.toContain(UsageLogField.CacheCreationTokens);
  });
});

describe('buildSessionTraceFiguresQuery', () => {
  const query = () => buildSessionTraceFiguresQuery(PAGE_TRACE_IDS, window(), SESSION_TRACE_PAGE_SIZE);
  const pricedSum = (name: UsageLogField, alias: SessionTraceFigureField) =>
    col(
      fn('sum', [
        fnIf(
          fn('not_empty', [fn('to_string', [field(UsageLogField.DeploymentPrice)])]),
          field(name),
          value(QueryValueType.Integer, '0'),
        ),
      ]),
      alias,
    );

  test('groups the page traces by trace and event kind', () => {
    const built = query();

    expect(built.mode).toBe(QueryMode.Aggregate);
    expect(built.group_by).toEqual([UsageLogField.TraceId, UsageLogField.EventKind]);
  });

  // Dropping the chat id is what makes these figures right without correction: scoped by trace, the span
  // count, tokens and price are simply the trace's own, so there is no root to add back and no count to
  // increment.
  test('carries neither the chat id nor the project', () => {
    const names = namesInFilter(query().filter);

    expect(names).not.toContain(UsageLogField.ChatId);
    expect(names).not.toContain(UsageLogField.ProjectId);
  });

  test('sums tokens only over the hops that carry a price of their own', () => {
    const { select } = buildSessionTraceFiguresQuery(PAGE_TRACE_IDS, window(), SESSION_TRACE_PAGE_SIZE, true);
    expect(select).toContainEqual(pricedSum(UsageLogField.TotalTokens, SessionTraceFigureField.Tokens));
    expect(select).toContainEqual(pricedSum(UsageLogField.PromptTokens, SessionTraceFigureField.PromptTokens));
    expect(select).toContainEqual(pricedSum(UsageLogField.CachedPromptTokens, SessionTraceFigureField.CachedTokens));
  });

  test('sums total tokens over priced hops where the schema serves no cache column', () => {
    expect(query().select).toContainEqual(pricedSum(UsageLogField.TotalTokens, SessionTraceFigureField.Tokens));
  });

  test('counts failures with a conditional sum rather than a filter', () => {
    const serialized = JSON.stringify(query().select);

    expect(serialized).toContain('"name":"if"');
    expect(serialized).toContain(SessionTraceFigureField.FailedSpans);
  });

  test('resolves the response ids that attribute ratings to a trace', () => {
    expect(JSON.stringify(query().select)).toContain(UsageLogField.ResponseId);
  });

  test('reads no body column', () => {
    for (const column of BODY_COLUMNS) {
      expect(JSON.stringify(query().select)).not.toContain(column);
    }
  });

  test('sums prompt and cached prompt tokens where the schema serves the cache column', () => {
    const serialized = JSON.stringify(
      buildSessionTraceFiguresQuery(PAGE_TRACE_IDS, window(), SESSION_TRACE_PAGE_SIZE, true).select,
    );

    expect(serialized).toContain(UsageLogField.PromptTokens);
    expect(serialized).toContain(UsageLogField.CachedPromptTokens);
    expect(serialized).toContain(SessionTraceFigureField.CachedTokens);
  });

  test('names no cache column where the schema does not serve it', () => {
    const serialized = JSON.stringify(query().select);

    expect(serialized).not.toContain(UsageLogField.PromptTokens);
    expect(serialized).not.toContain(UsageLogField.CachedPromptTokens);
  });
});

// The two page-scoped passes must agree on scope, asserted as ONE property rather than as two filter lists
// compared by eye. Divergence between them is the mechanism that produced every arithmetic correction this
// design deleted: when the figures cover rows the roots do not, a trace's totals stop reconciling with its
// cards and the gap has to be patched field by field.
describe('the roots and figures passes are scoped identically', () => {
  const ROOT_ONLY = new Set<string>([UsageLogField.CoreParentSpanId]);

  const comparableFilter = (filter: unknown) =>
    predicatesOf(filter).filter((node) => !ROOT_ONLY.has((node.args?.[0] as QueryFieldExpr | undefined)?.name ?? ''));

  test('their filters are equal modulo the root-span predicate', () => {
    const roots = buildSessionTraceRootsQuery(PAGE_TRACE_IDS, window(), SESSION_TRACE_PAGE_SIZE);
    const figures = buildSessionTraceFiguresQuery(PAGE_TRACE_IDS, window(), SESSION_TRACE_PAGE_SIZE);

    expect(comparableFilter(roots.filter)).toEqual(comparableFilter(figures.filter));
  });

  test('and they agree on the window, so neither can silently read a narrower one', () => {
    const roots = buildSessionTraceRootsQuery(PAGE_TRACE_IDS, window(), SESSION_TRACE_PAGE_SIZE);
    const figures = buildSessionTraceFiguresQuery(PAGE_TRACE_IDS, window(), SESSION_TRACE_PAGE_SIZE);

    expect(boundsOf(roots.filter)).toEqual(boundsOf(figures.filter));
    expect(boundsOf(figures.filter)).toEqual({ fromMs: window().fromMs, toMs: window().toMs });
  });
});

describe('buildSessionDetailQuery — rating enrichment', () => {
  test('selects the rating counts the schema reports for the rating enrichment', () => {
    const ratingFields = ['rate_pos_count', 'rate_zero_count', 'rate_neg_count', 'rate_event_count'].map(
      (name) => `session_ratings.${name}`,
    );
    const names = selectedNames(detailQuery([...ALL_FIELDS, ...ratingFields]).select);

    expect(names).toEqual(expect.arrayContaining(ratingFields));
    expect(names).not.toContain('session_ratings.rate_raw_count');
  });
});
