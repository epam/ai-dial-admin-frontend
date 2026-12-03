'use server';

import { cookies, headers } from 'next/headers';

import { readPackageOptions } from '@/src/server/packages/package-options';
import { findPoliciesReferencingPackages } from '@/src/server/packages/referencing-policies';
import { assetApi } from '@/src/app/api/api';
import { DialPackageResource } from '@/src/models/dial/resource';
import { bulkDeleteAssets } from '@/src/server/assets/bulk-delete';
import { ResourceType } from '@/src/types/resource-type';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { toPackagePayload } from '@/src/utils/packages/payload';

export async function getPackages(path: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.list(token, ResourceType.PACKAGE, path);
}

export async function createPackage(entity: DialPackageResource) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.put(token, ResourceType.PACKAGE, entity.name, toPackagePayload(entity));
}

export async function getPackage(path: string, etag: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.getMergedWithEtag<DialPackageResource>(token, ResourceType.PACKAGE, path, etag);
}

export async function updatePackage(entity: DialPackageResource, etag: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.put(token, ResourceType.PACKAGE, entity.name, toPackagePayload(entity), { etag });
}

export async function removePackage(path: string, etag?: string) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return assetApi.delete(token, ResourceType.PACKAGE, path, etag);
}

export async function bulkDeletePackages(paths: { path: string }[]) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return bulkDeleteAssets(assetApi, token, ResourceType.PACKAGE, paths);
}

/** The policies that name any of the packages, as `{ name: '<cost object>/<policy>' }` rows for the delete popup. */
export async function getPoliciesReferencingPackages(names: string[]) {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  const policies = await findPoliciesReferencingPackages(assetApi, token, names);
  return policies.map((name) => ({ name }));
}

/** The packages a policy's Deployments can name, each with its description. */
export async function getPackageOptions() {
  const token = await getUserToken(getIsEnableAuthToggle(), headers(), cookies());
  return readPackageOptions(assetApi, token);
}
