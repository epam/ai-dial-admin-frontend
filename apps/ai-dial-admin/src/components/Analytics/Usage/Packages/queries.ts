import { USAGE_ENTITY } from '@/src/components/Analytics/Usage/constants';
import { Harness, Period, QuerySplit, SpendSplit } from '@/src/components/Analytics/Usage/Packages/models';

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

const CLIENT_TYPE = '"usage_client_identity.client_type"';
const UNRECOGNIZED_CLIENT = `${CLIENT_TYPE} = 'other'`;
const INSTANCE = 'coalesce(budget_assignment, budget_policy)';
const ROLES = 'groupUniqArrayArray("usage_client_identity.user_roles")';
const AUTH = '"usage_client_identity.auth_type"';
const HARNESS =
  `(CASE WHEN ${UNRECOGNIZED_CLIENT} AND ${AUTH} = 'api_key' THEN '${Harness.OtherApp}' ` +
  `WHEN ${UNRECOGNIZED_CLIENT} THEN '${Harness.OtherTool}' ELSE ${CLIENT_TYPE} END)`;
const JWT = `${AUTH} = 'jwt'`;

const SPLIT_COLUMN: Record<QuerySplit, string> = {
  [SpendSplit.Kind]: AUTH,
  [SpendSplit.Harness]: HARNESS,
  [SpendSplit.Model]: 'deployment',
};

const LIMIT_RAN_OUT = `budget_outcome = 'exhausted'`;
const CONSUMER = `(CASE WHEN ${AUTH} = 'api_key' THEN project_id ELSE user_hash END)`;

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
  split: QuerySplit,
  offset: number,
): string =>
  `SELECT date_trunc('day', ${shiftedTime(dayShiftMinutes)}) AS d, budget_cost_object AS co, ${INSTANCE} AS inst, ` +
  `${SPLIT_COLUMN[split]} AS g, sum(deployment_price) AS spend FROM ${USAGE_ENTITY} WHERE ${spent(fromMs, toMs)} ` +
  `GROUP BY d, co, inst, g ORDER BY d, co, inst, g ${page(offset)}`;

export const buildInstanceUseSql = (fromMs: number, toMs: number, offset: number): string =>
  `SELECT budget_cost_object AS co, ${INSTANCE} AS inst, count(DISTINCT user_hash) AS users, ` +
  `sum(deployment_price) AS spend FROM ${USAGE_ENTITY} WHERE ${spent(fromMs, toMs)} ` +
  `GROUP BY co, inst ORDER BY co, inst ${page(offset)}`;

export const buildYearInstanceSql = (fromMs: number, toMs: number, dayShiftMinutes: number, offset: number): string =>
  `SELECT date_trunc('month', ${shiftedTime(dayShiftMinutes)}) AS m, budget_cost_object AS co, ${INSTANCE} AS inst, ` +
  `sum(deployment_price) AS spend, min(request_time) AS first FROM ${USAGE_ENTITY} ` +
  `WHERE ${spent(fromMs, toMs)} GROUP BY m, co, inst ORDER BY m, co, inst ${page(offset)}`;

export const buildPeriodSql = (period: Period, offset: number): string =>
  `SELECT budget_cost_object AS co, ${INSTANCE} AS inst, sum(deployment_price) AS total, ` +
  `sum(CASE WHEN request_time < ${timestamp(period.cutMs)} THEN deployment_price ELSE 0 END) AS to_date ` +
  `FROM ${USAGE_ENTITY} WHERE ${spent(period.startMs, period.endMs)} ` +
  `GROUP BY co, inst ORDER BY co, inst ${page(offset)}`;

export const buildHolderSpendSql = (fromMs: number, toMs: number, offset: number): string =>
  `SELECT budget_cost_object AS co, ${INSTANCE} AS inst, user_hash AS who, sum(deployment_price) AS spend, ` +
  `min(request_time) AS first FROM ${USAGE_ENTITY} WHERE ${spent(fromMs, toMs)} AND ${INSTANCE} IS NOT NULL ` +
  `GROUP BY co, inst, who ORDER BY co, inst, who ${page(offset)}`;

export const buildPopulationSql = (fromMs: number, toMs: number, offset: number): string =>
  `SELECT budget_cost_object AS co, user_hash AS who, ${ROLES} AS roles FROM ${USAGE_ENTITY} ` +
  `WHERE ${between(fromMs, toMs)} AND budget_cost_object IS NOT NULL AND ${JWT} ` +
  `GROUP BY co, who ORDER BY co, who ${page(offset)}`;

export const buildLimitHitsSql = (fromMs: number, toMs: number, offset: number): string =>
  `SELECT budget_cost_object AS co, ${CONSUMER} AS who, min(request_time) AS first FROM ${USAGE_ENTITY} ` +
  `WHERE ${[between(fromMs, toMs), LIMIT_RAN_OUT].join(' AND ')} ` +
  `GROUP BY co, who ORDER BY co, who ${page(offset)}`;
