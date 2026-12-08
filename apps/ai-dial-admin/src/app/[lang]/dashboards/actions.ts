'use server';

import { cookies, headers } from 'next/headers';

import { assetApi, settingsApi, telemetryApi } from '@/src/app/api/api';
import {
  BoundKey,
  CatalogAssignment,
  CatalogPolicy,
  PackageCatalog,
} from '@/src/components/Analytics/Usage/Packages/models';
import { DialFileNodeType } from '@/src/models/dial/file';
import { ResourceInfo } from '@/src/server/core/asset-metadata';
import { DEFAULT_ETAG } from '@/src/constants/api-headers';
import { DEFAULT_RATE_LIMIT_SCHEDULE } from '@/src/components/SystemProperties/constants';
import { RateLimitSchedule, SpendingLimitMode } from '@/src/models/system-properties';
import { Token } from '@/src/models/auth';
import { ResourceType } from '@/src/types/resource-type';
import { PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';
import { isAnalyticsForbidden } from '@/src/server/analytics/analytics-access';
import { getCallerSource } from '@/src/server/analytics/usage-caller-source';
import { CallerSource } from '@/src/components/Analytics/Usage/models';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { TelemetryQuery } from '@/src/models/telemetry';

/** Whether the analytics service refuses the current user, for a surface rendered on the client. */
export async function getIsAnalyticsForbidden(): Promise<boolean> {
  return isAnalyticsForbidden();
}

export async function getUsageCallerSource(): Promise<CallerSource> {
  return getCallerSource();
}

const LIMIT_READS_IN_FLIGHT = 8;

const readAll = async <T, R>(items: T[], read: (item: T) => Promise<R>): Promise<R[]> => {
  const results: R[] = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await read(items[index]);
    }
  };
  await Promise.all(Array.from({ length: LIMIT_READS_IN_FLIGHT }, worker));
  return results;
};

const listNested = async (token: Token, type: ResourceType): Promise<ResourceInfo[]> => {
  const root = await assetApi.list(token, type, '');
  const folders = root.filter((row) => row.nodeType === DialFileNodeType.FOLDER);
  const nested = await readAll(folders, (folder) => assetApi.list(token, type, folder.path));
  return [...root, ...nested.flat()].filter((row) => row.nodeType !== DialFileNodeType.FOLDER);
};

const toIssuedMs = (row: ResourceInfo): number | null => {
  if (!row.createdAt) {
    return null;
  }
  const issuedMs = /^\d+$/.test(row.createdAt) ? Number(row.createdAt) : Date.parse(row.createdAt);
  return Number.isFinite(issuedMs) ? issuedMs : null;
};

export async function getPackageCatalog(): Promise<PackageCatalog> {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());

  const [policyRows, assignmentRows, keyRows] = await Promise.all([
    listNested(token, ResourceType.POLICY),
    listNested(token, ResourceType.POLICY_ASSIGNMENT),
    assetApi.list(token, ResourceType.PROJECT_KEY, `${PLATFORM_ROOT_FOLDER}/`),
  ]);

  const [policies, assignments, keys] = await Promise.all([
    readAll(policyRows, (row) =>
      assetApi.getContent<Omit<CatalogPolicy, 'path'>>(token, ResourceType.POLICY, row.path),
    ),
    readAll(assignmentRows, (row) =>
      assetApi.getContent<Omit<CatalogAssignment, 'path'>>(token, ResourceType.POLICY_ASSIGNMENT, row.path),
    ),
    readAll(keyRows, (row) => assetApi.getContent<BoundKey>(token, ResourceType.PROJECT_KEY, row.path)),
  ]);

  return {
    policies: policies.flatMap((policy, index) =>
      policy ? [{ ...policy, path: policyRows[index].path, issuedMs: toIssuedMs(policyRows[index]) }] : [],
    ),
    assignments: assignments.flatMap((assignment, index) =>
      assignment
        ? [{ ...assignment, path: assignmentRows[index].path, issuedMs: toIssuedMs(assignmentRows[index]) }]
        : [],
    ),
    keys: keys.flatMap((key, index) =>
      key?.budget?.policy && key.budget.costObject
        ? [
            {
              name: keyRows[index].name,
              policy: key.budget.policy,
              costObject: key.budget.costObject,
              issuedMs: toIssuedMs(keyRows[index]),
            },
          ]
        : [],
    ),
  };
}

export async function getRateLimitSchedule(): Promise<RateLimitSchedule> {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  const result = await settingsApi.getSystemProperties(token, DEFAULT_ETAG);
  return (result.success && result.response?.rateLimitSchedule) || DEFAULT_RATE_LIMIT_SCHEDULE;
}

export async function getSpendingLimitMode(): Promise<SpendingLimitMode | null> {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  const result = await settingsApi.getSystemProperties(token, DEFAULT_ETAG);
  if (!result.success) {
    return null;
  }
  return result.response?.spendingLimits?.mode ?? SpendingLimitMode.Off;
}

export async function getDashboardData(query: TelemetryQuery) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return telemetryApi.getDashboardData(query, token);
}
