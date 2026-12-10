import { assetApi, configFileApi } from '@/src/app/api/api';
import { ROOT_FOLDER } from '@/src/constants/file';
import { Token } from '@/src/models/auth';
import { ConfigFileReadResult } from '@/src/models/dial/config-file';
import { LinkTargetOption, LinkTargetOptions, LinkTargetType } from '@/src/models/dial/resource-dependency';
import { errorLog } from '@/src/server/logger';
import { ConfigFileEntityType, ConfigFileFailureReason } from '@/src/types/config-file-entity';
import { ResourceType } from '@/src/types/resource-type';
import { unionConfigEntityOptions } from '@/src/utils/config-entities/options';
import { PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';

const PLATFORM_SOURCES: Record<LinkTargetType, ConfigFileEntityType> = {
  [LinkTargetType.Model]: ConfigFileEntityType.Models,
  [LinkTargetType.Application]: ConfigFileEntityType.Applications,
  [LinkTargetType.Router]: ConfigFileEntityType.Routers,
  [LinkTargetType.Alias]: ConfigFileEntityType.Aliases,
};

const byName = (a: LinkTargetOption, b: LinkTargetOption) => a.name.localeCompare(b.name);

const PLATFORM_RESOURCES: Record<LinkTargetType, ResourceType> = {
  [LinkTargetType.Model]: ResourceType.MODEL,
  [LinkTargetType.Application]: ResourceType.APPLICATION,
  [LinkTargetType.Router]: ResourceType.ROUTER,
  [LinkTargetType.Alias]: ResourceType.ALIAS,
};

const toReadFailure = (message: string): ConfigFileReadResult<string[]> => ({
  success: false,
  failure: { reason: ConfigFileFailureReason.RequestFailed, errorMessage: message },
});

/** The `platform/` bucket's API-written names of a type; applications and aliases are dual-bucket, so a bare root list would not do. */
async function listApiWrittenNames(token: Token, type: LinkTargetType): Promise<ConfigFileReadResult<string[]>> {
  try {
    const rows = await assetApi.listStrict(token, PLATFORM_RESOURCES[type], `${PLATFORM_ROOT_FOLDER}/`);
    return rows ? { success: true, data: rows.map(({ name }) => name) } : toReadFailure(`${type} listing failed`);
  } catch (error) {
    return toReadFailure(error instanceof Error ? error.message : String(error));
  }
}

async function listConfigFileNames(token: Token, type: LinkTargetType): Promise<ConfigFileReadResult<string[]>> {
  try {
    return await configFileApi.listNames(token, PLATFORM_SOURCES[type]);
  } catch (error) {
    return toReadFailure(error instanceof Error ? error.message : String(error));
  }
}

/** Platform deployments of a type, from Core's merged population (API-written and config-file). Null when unreadable. */
async function readPlatformNames(token: Token, type: LinkTargetType): Promise<LinkTargetOption[] | null> {
  const [apiWritten, configFile] = await Promise.all([
    listApiWrittenNames(token, type),
    listConfigFileNames(token, type),
  ]);
  const result = unionConfigEntityOptions(apiWritten, configFile);
  if (!result?.success) {
    errorLog(`Failed to read ${type} link targets from Core`);
    return null;
  }
  result.data.failures.forEach((failure) =>
    errorLog(`Partial ${type} link target read from Core: ${failure.reason} ${failure.errorMessage ?? ''}`),
  );
  return result.data.options.map(({ name }) => ({ name }));
}

/** Stored aliases of the public bucket, the only deployments a link may name outside the platform bucket. */
async function readPublicAliases(token: Token): Promise<LinkTargetOption[] | null> {
  try {
    const rows = await assetApi.list(token, ResourceType.ALIAS, `${ROOT_FOLDER}/`);
    return rows.map(({ name }) => ({ name, isPublic: true }));
  } catch (error) {
    errorLog(`Failed to read stored alias link targets from Core: ${error instanceof Error ? error.message : error}`);
    return null;
  }
}

/**
 * The names a delegated link's target picker offers. One list failing does not skip another: a type whose read
 * failed is reported in `unavailable` so the picker can say so instead of presenting it as empty.
 */
export async function readLinkTargetOptions(token: Token): Promise<LinkTargetOptions> {
  const types = Object.values(LinkTargetType);
  const [platform, publicAliases] = await Promise.all([
    Promise.all(types.map((type) => readPlatformNames(token, type))),
    readPublicAliases(token),
  ]);

  const options = Object.fromEntries(
    types.map((type) => [type, [] as LinkTargetOption[]]),
  ) as LinkTargetOptions['options'];
  const unavailable: LinkTargetType[] = [];

  types.forEach((type, index) => {
    const names = platform[index];
    if (names == null) {
      unavailable.push(type);
      return;
    }
    options[type] = [...names].sort(byName);
  });

  if (publicAliases == null) {
    if (!unavailable.includes(LinkTargetType.Alias)) {
      unavailable.push(LinkTargetType.Alias);
    }
  } else {
    options[LinkTargetType.Alias] = [...options[LinkTargetType.Alias], ...[...publicAliases].sort(byName)];
  }

  return { options, unavailable };
}
