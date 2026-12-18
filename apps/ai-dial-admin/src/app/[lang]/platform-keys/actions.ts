'use server';

import { cookies, headers } from 'next/headers';

import { assetApi, settingsApi } from '@/src/app/api/api';
import { KeyBudgetOptions, KeyBudgetUpdate, KeyPolicy, KeyPolicyDraft } from '@/src/models/dial/key-budget';
import { DialRole } from '@/src/models/dial/role';
import { DialKeyResource, KeyBudget } from '@/src/models/dial/resource';
import { SpendingLimitMode } from '@/src/models/system-properties';
import { stripMetadata } from '@/src/server/assets/exim';
import { readConfigEntities } from '@/src/server/config-entities/read-page-options';
import {
  createKeyWithPolicy,
  getKeyPolicy as readKeyPolicy,
  removeKeysWithPolicies,
  removeKeyWithPolicy,
  updateKeyWithPolicy,
} from '@/src/server/keys/key-policy';
import { errorObjLog } from '@/src/server/logger';
import { ConfigFileEntityType } from '@/src/types/config-file-entity';
import { ResourceType } from '@/src/types/resource-type';
import { Token } from '@/src/models/auth';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';

/**
 * Core's `Key` is a plain POJO — it declares none of the merge layer's grafts — and Core's
 * `BLOB_MAPPER` runs with Jackson's default `FAIL_ON_UNKNOWN_PROPERTIES`, so any graft present on
 * the body rejects the whole write with a 400 "Failed to parse entity". `stripMetadata` drops the
 * whole `_metadata` object (identity, audit, and validity fields nest there; see the
 * `core-resource-entity-metadata` capability).
 *
 * `name`/`description`/`createdAt`/`updatedAt` are stripped on top of it: `Key.class` declares none
 * of them, the generic `CreateEntity`/`IdControl` form seeds `{ name, description }` regardless of
 * view (surviving onto the runtime object despite the type), and `ModifiedEntity` types the
 * timestamp pair — a stray value in either place would 400 the write the same way.
 *
 * `key` is included whenever the client holds a non-null value: create/rotation always do (the
 * secret is generated client-side), and a value typed into the JSON editor does. On a
 * properties-only save the field is absent — Core never returns the secret on reads, and its
 * `SecretFieldProcessor.mergePreservingOmittedSecrets` preserves the stored secret when it is
 * absent. A `null` from the JSON editor is deliberately normalized away the same way rather than
 * sent: Core's handling of an explicit null secret is unknown.
 */
function toKeyPayload(key: DialKeyResource) {
  const {
    name: __name,
    description: __description,
    createdAt: __createdAt,
    updatedAt: __updatedAt,
    key: keyValue,
    owner,
    ...payload
  } = stripMetadata(key) as Omit<DialKeyResource, '_metadata'> & { description?: string };

  return {
    ...payload,
    ...(owner !== undefined && { owner }),
    ...(keyValue != null && { key: keyValue }),
  };
}

/**
 * The resource name a key write addresses: flat on a create/duplicate-flow entity (the form seeds
 * it), `_metadata`-nested on a fetched one (Core's `Key` declares no `name` field, so a merged read
 * carries its identity only in the merge graft).
 */
const keyResourceName = (key: DialKeyResource): string => key.name ?? key._metadata?.name ?? '';

export async function getKeys(path: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.list(token, ResourceType.PROJECT_KEY, path);
}

/**
 * `policy` is the budget policy the key owns. It is created first and the key is bound to it, so a failed key write
 * removes it again; without it the key is written without a budget.
 */
export async function createKey(key: DialKeyResource, policy?: KeyPolicyDraft) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  const writeKey = (budget?: KeyBudget) =>
    assetApi.put(token, ResourceType.PROJECT_KEY, keyResourceName(key), toKeyPayload({ ...key, budget }));
  return createKeyWithPolicy(assetApi, token, keyResourceName(key), policy, writeKey);
}

export async function getKey(path: string, etag: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.getMergedWithEtag<DialKeyResource>(token, ResourceType.PROJECT_KEY, path, etag);
}

/**
 * `shouldCopyCounters` asks Core to copy this period's role spend into the key's rows of the bound budget
 * (`?copyCounters=true`). It is a property of one save, never of the key, so it is not part of the payload.
 * `budget` says how the key's policy moved; the policy is written first, and the key only if it changed or the
 * copy was asked for, since the copy rides on the key's write.
 */
export async function updateKey(
  key: DialKeyResource,
  etag: string,
  options: { shouldCopyCounters?: boolean; budget?: KeyBudgetUpdate } = {},
) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  const { shouldCopyCounters, budget } = options;
  const writeKey = (nextBudget?: KeyBudget) =>
    assetApi.put(token, ResourceType.PROJECT_KEY, keyResourceName(key), toKeyPayload({ ...key, budget: nextBudget }), {
      etag,
      ...(shouldCopyCounters && { query: { copyCounters: 'true' } }),
    });
  if (!budget) {
    return writeKey(key.budget);
  }
  return updateKeyWithPolicy(assetApi, token, {
    keyName: keyResourceName(key),
    originalBudget: budget.originalBudget,
    originalPolicy: budget.originalPolicy,
    nextDraft: budget.draft,
    isKeyWriteNeeded: budget.isKeyChanged || !!shouldCopyCounters,
    writeKey,
  });
}

export async function rotateKey(key: DialKeyResource, etag: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.put(token, ResourceType.PROJECT_KEY, keyResourceName(key), toKeyPayload(key), { etag });
}

/** Deletes the key, then the policy its budget names. */
export async function removeKey(path: string, etag?: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return removeKeyWithPolicy(assetApi, token, path, etag);
}

export async function bulkDeleteKeys(paths: { path: string }[]) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return removeKeysWithPolicies(assetApi, token, paths);
}

/** The policy a key's budget names, for the detail page and the duplicate flow; null when there is none to read. */
export async function getKeyPolicy(budget?: KeyBudget): Promise<KeyPolicy | null> {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return readKeyPolicy(assetApi, token, budget);
}

/**
 * The Core-direct key create modal runs client-side inside `BaseAssetList`, which has no roles
 * population of its own (unlike the detail page, which fetches server-side and threads them down).
 * This action mirrors that detail-page read so the modal's role-picker offers the same options
 * Core validates a reference against.
 */
export async function getKeyRolesOptions() {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return readConfigEntities<DialRole>(token, ConfigFileEntityType.Roles, []);
}

/**
 * What the key screens need to offer a budget: the spending mode, which decides whether one is required. A failed
 * settings read gives `off`, so the screens are never blocked and Core's own answer stays the authority.
 */
export async function getKeyBudgetOptions(): Promise<KeyBudgetOptions> {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return { mode: await readSpendingMode(token) };
}

const readSpendingMode = async (token: Token): Promise<SpendingLimitMode> => {
  try {
    const result = await settingsApi.globalSettings(token);
    return result.success ? (result.response?.spendingLimits?.mode ?? SpendingLimitMode.Off) : SpendingLimitMode.Off;
  } catch (error) {
    errorObjLog(error, 'Failed to read the spending mode for the key budget');
    return SpendingLimitMode.Off;
  }
};
