import { DialPolicy } from '@/src/models/dial/policy';
import { Token } from '@/src/models/auth';
import { AssetApi } from '@/src/server/core/asset-api';
import { fetchAllPages } from '@/src/server/core/pagination';
import { toResourceInfoList } from '@/src/server/core/asset-metadata';
import { errorObjLog } from '@/src/server/logger';
import { DialFileNodeType } from '@/src/models/dial/file';
import { ResourceType } from '@/src/types/resource-type';
import { PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';
import { isPolicyReferencingPackages } from '@/src/utils/packages/reference';

const READ_BATCH_SIZE = 10;

/**
 * The policies (as `<cost object>/<name>`) whose `object` names one of the packages. A cost object is a folder under
 * the platform bucket, so the walk is recursive. A lookup that fails reads as no policies: the delete confirmation
 * then shows its plain form, and Core's 409 still stops a package a policy names.
 */
export const findPoliciesReferencingPackages = async (
  api: AssetApi,
  token: Token,
  packageNames: string[],
): Promise<string[]> => {
  if (packageNames.length === 0) return [];
  try {
    const rows = await fetchAllPages(
      (nextToken) =>
        api.getMetadata(token, ResourceType.POLICY, `${PLATFORM_ROOT_FOLDER}/`, { recursive: true, nextToken }),
      (node) => toResourceInfoList(node, ResourceType.POLICY),
    );
    const paths = rows.filter((row) => row.nodeType === DialFileNodeType.ITEM).map((row) => row.path);
    const prefix = `${PLATFORM_ROOT_FOLDER}/`;
    const found: string[] = [];

    for (let index = 0; index < paths.length; index += READ_BATCH_SIZE) {
      const batch = paths.slice(index, index + READ_BATCH_SIZE);
      const policies = await Promise.all(
        batch.map((path) => api.getContent<DialPolicy>(token, ResourceType.POLICY, path)),
      );
      policies.forEach((policy, position) => {
        if (isPolicyReferencingPackages(policy?.object, packageNames)) {
          const path = batch[position];
          found.push(path.startsWith(prefix) ? path.slice(prefix.length) : path);
        }
      });
    }
    return found;
  } catch (error) {
    errorObjLog(error, 'Failed to look up the policies that reference packages');
    return [];
  }
};
