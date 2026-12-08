import { USAGE_ENTITY } from '@/src/components/Analytics/Usage/constants';
import { ConsumerKind, SqlFilters } from '@/src/components/Analytics/Usage/Packages/models';

export const PACKAGES_PAGE = 1000;
const PRICED_SPIKE_REQUEST_COST = 50;
const MISPRICED_TOKENS_PER_DOLLAR = 1000;

const MISPRICED =
  `deployment_price > ${PRICED_SPIKE_REQUEST_COST} ` +
  `AND deployment_price * ${MISPRICED_TOKENS_PER_DOLLAR} > coalesce(total_tokens, 0)`;

const timestamp = (ms: number): string => `TIMESTAMP '${new Date(ms).toISOString().slice(0, 19).replace('T', ' ')}'`;

const between = (fromMs: number, toMs: number): string =>
  `request_time >= ${timestamp(fromMs)} AND request_time < ${timestamp(toMs)}`;

const spent = (fromMs: number, toMs: number): string =>
  `deployment_price > 0 AND ${between(fromMs, toMs)} AND NOT (${MISPRICED})`;

const literal = (value: string): string => `'${value.replace(/'/g, "''")}'`;
const MODEL_ROWS = 200;

const HARNESS = '"usage_client_identity.client_type"';
const INSTANCE = 'coalesce(budget_assignment, budget_policy)';
const ROLES = 'groupUniqArrayArray("usage_client_identity.user_roles")';
const AUTH = '"usage_client_identity.auth_type"';
const JWT = `${AUTH} = 'jwt'`;
const AUTH_OF: Record<ConsumerKind, string> = {
  [ConsumerKind.People]: 'jwt',
  [ConsumerKind.Apps]: 'api_key',
};
const DISPLAY_NAME = '"usage_client_identity.jwt_display_name"';
const LIMIT_RAN_OUT = `budget_outcome = 'exhausted'`;

const IN_LIST_LIMIT = 20;

const isAnyOf = (column: string, values: string[]): string[] => {
  if (values.length === 0) {
    return [];
  }
  const lists = Array.from({ length: Math.ceil(values.length / IN_LIST_LIMIT) }, (_, index) =>
    values.slice(index * IN_LIST_LIMIT, (index + 1) * IN_LIST_LIMIT),
  );
  return [`(${lists.map((list) => `${column} IN (${list.map(literal).join(', ')})`).join(' OR ')})`];
};

const picked = (filters: SqlFilters): string[] => [
  ...isAnyOf(HARNESS, filters.harness),
  ...isAnyOf('deployment', filters.model),
  ...isAnyOf(
    AUTH,
    Object.values(ConsumerKind)
      .filter((kind) => filters.consumer.includes(kind))
      .map((kind) => AUTH_OF[kind]),
  ),
];

const filtered = (fromMs: number, toMs: number, filters: SqlFilters): string =>
  [spent(fromMs, toMs), ...picked(filters)].join(' AND ');

const page = (offset: number): string => `LIMIT ${PACKAGES_PAGE} OFFSET ${offset}`;

const shiftedTime = (minutes: number): string => {
  if (minutes === 0) {
    return 'request_time';
  }
  const sign = minutes > 0 ? '+' : '-';
  return `request_time ${sign} INTERVAL '${Math.abs(minutes)}' MINUTE`;
};

export const buildDailyInstanceSql = (
  fromMs: number,
  toMs: number,
  dayShiftMinutes: number,
  filters: SqlFilters,
  offset: number,
): string =>
  `SELECT date_trunc('day', ${shiftedTime(dayShiftMinutes)}) AS d, budget_cost_object AS co, ${INSTANCE} AS inst, ` +
  `sum(deployment_price) AS spend FROM ${USAGE_ENTITY} WHERE ${filtered(fromMs, toMs, filters)} ` +
  `GROUP BY d, co, inst ORDER BY d, co, inst ${page(offset)}`;

export const buildInstanceUseSql = (fromMs: number, toMs: number, filters: SqlFilters, offset: number): string =>
  `SELECT budget_cost_object AS co, ${INSTANCE} AS inst, count(DISTINCT user_hash) AS users, ` +
  `sum(deployment_price) AS spend FROM ${USAGE_ENTITY} WHERE ${filtered(fromMs, toMs, filters)} ` +
  `GROUP BY co, inst ORDER BY co, inst ${page(offset)}`;

export const buildHarnessSql = (fromMs: number, toMs: number, model: string[], offset: number): string =>
  `SELECT ${HARNESS} AS h, budget_cost_object AS co, ${INSTANCE} AS inst, sum(deployment_price) AS spend ` +
  `FROM ${USAGE_ENTITY} WHERE ${filtered(fromMs, toMs, { harness: [], model, consumer: [] })} GROUP BY h, co, inst ` +
  `ORDER BY h, co, inst ` +
  page(offset);

export const buildHolderSpendSql = (fromMs: number, toMs: number, filters: SqlFilters, offset: number): string =>
  `SELECT budget_cost_object AS co, ${INSTANCE} AS inst, user_hash AS who, sum(deployment_price) AS spend, ` +
  `min(request_time) AS first FROM ${USAGE_ENTITY} WHERE ${filtered(fromMs, toMs, filters)} AND ${INSTANCE} IS NOT NULL ` +
  `GROUP BY co, inst, who ORDER BY co, inst, who ${page(offset)}`;

export const buildPopulationSql = (fromMs: number, toMs: number, offset: number): string =>
  `SELECT budget_cost_object AS co, user_hash AS who, ${ROLES} AS roles FROM ${USAGE_ENTITY} ` +
  `WHERE ${between(fromMs, toMs)} AND budget_cost_object IS NOT NULL AND ${JWT} ` +
  `GROUP BY co, who ORDER BY co, who ${page(offset)}`;

export const buildHolderNamesSql = (fromMs: number, toMs: number, offset: number): string =>
  `SELECT user_hash AS who, max(${DISPLAY_NAME}) AS name FROM ${USAGE_ENTITY} ` +
  `WHERE ${between(fromMs, toMs)} AND budget_cost_object IS NOT NULL AND ${JWT} ` +
  `GROUP BY who ORDER BY who ${page(offset)}`;

export const buildRefusalsSql = (fromMs: number, toMs: number, filters: SqlFilters, offset: number): string =>
  `SELECT budget_cost_object AS co, ${AUTH} AS a, user_hash AS who, project_id AS p, ` +
  `spending_limits_mode AS m, count(*) AS n FROM ${USAGE_ENTITY} WHERE ${[between(fromMs, toMs), LIMIT_RAN_OUT, ...picked(filters)].join(' AND ')} ` +
  `GROUP BY co, a, who, p, m ORDER BY co, a, who, p, m ${page(offset)}`;

export const buildModelsSql = (fromMs: number, toMs: number): string =>
  `SELECT deployment, sum(deployment_price) AS spend FROM ${USAGE_ENTITY} WHERE ${spent(fromMs, toMs)} ` +
  `GROUP BY deployment ORDER BY spend DESC LIMIT ${MODEL_ROWS}`;
