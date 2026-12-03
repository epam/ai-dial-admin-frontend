import { PackageOption } from '@/src/components/Assets/Platform/InferencePackages/models';
import { DialPackage } from '@/src/models/dial/package';
import { Token } from '@/src/models/auth';
import { DialFileNodeType } from '@/src/models/dial/file';
import { AssetApi } from '@/src/server/core/asset-api';
import { errorObjLog } from '@/src/server/logger';
import { ResourceType } from '@/src/types/resource-type';
import { PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';

const READ_BATCH_SIZE = 10;

/**
 * The packages a policy can name, with their descriptions. The listing is metadata only, so each description is a
 * content read. A package whose content cannot be read is still offered by name; a failed listing offers none.
 */
export const readPackageOptions = async (api: AssetApi, token: Token): Promise<PackageOption[]> => {
  try {
    const rows = await api.list(token, ResourceType.PACKAGE, `${PLATFORM_ROOT_FOLDER}/`);
    const items = rows.filter((row) => row.nodeType === DialFileNodeType.ITEM);
    const options: PackageOption[] = [];

    for (let index = 0; index < items.length; index += READ_BATCH_SIZE) {
      const batch = items.slice(index, index + READ_BATCH_SIZE);
      const contents = await Promise.all(
        batch.map((item) => api.getContent<DialPackage>(token, ResourceType.PACKAGE, item.path).catch(() => null)),
      );
      batch.forEach((item, position) =>
        options.push({ name: item.name, description: contents[position]?.description }),
      );
    }
    return options.sort((a, b) => a.name.localeCompare(b.name));
  } catch (error) {
    errorObjLog(error, 'Failed to read the packages a policy can name');
    return [];
  }
};
