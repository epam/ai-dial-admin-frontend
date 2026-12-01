import { assetApi, configFileApi, pluginProvidersApi } from '@/src/app/api/api';
import { EntitiesI18nKey } from '@/src/constants/i18n';
import { Token } from '@/src/models/auth';
import { ConfigEntityOption } from '@/src/models/dial/config-file';
import { PluginOptions } from '@/src/models/dial/plugin-options';
import { DialPluginResource } from '@/src/models/dial/resource';
import { getConfigEntityOptions } from '@/src/server/config-entities/read';
import { errorLog } from '@/src/server/logger';
import { ConfigEntityOrigin, ConfigFileEntityType } from '@/src/types/config-file-entity';
import { ResourceType } from '@/src/types/resource-type';

export type { PluginOptions } from '@/src/models/dial/plugin-options';

const INSTANCE_READ_CONCURRENCY = 8;

async function readPluginId(token: Token, option: ConfigEntityOption): Promise<string | null> {
  try {
    let plugin: DialPluginResource | null | undefined;
    if (option.origin === ConfigEntityOrigin.Api) {
      plugin = await assetApi.getContent<DialPluginResource>(token, ResourceType.PLUGIN, option.name);
    } else {
      const result = await configFileApi.getEntity<DialPluginResource>(
        token,
        ConfigFileEntityType.Plugins,
        option.name,
      );
      plugin = result.success ? result.data : null;
    }
    return typeof plugin?.pluginId === 'string' && plugin.pluginId.trim() ? plugin.pluginId : null;
  } catch {
    return null;
  }
}

async function resolveTargets(
  token: Token,
  options: ConfigEntityOption[],
  hasPartialFailure: boolean,
): Promise<Record<string, string[] | null>> {
  const targetsByProvider = new Map<string, string[]>();
  try {
    const providers = await pluginProvidersApi.list(token);
    if (providers.success && Array.isArray(providers.response)) {
      for (const provider of providers.response) {
        if (
          provider &&
          typeof provider.id === 'string' &&
          Array.isArray(provider.targets) &&
          provider.targets.every((target) => typeof target === 'string')
        ) {
          targetsByProvider.set(provider.id, provider.targets);
        }
      }
    }
  } catch {
    // Failed provider discovery leaves every instance's compatibility unknown.
  }

  const entries: [string, string[] | null][] = new Array(options.length);
  let nextIndex = 0;
  const readNext = async () => {
    while (nextIndex < options.length) {
      const index = nextIndex++;
      const option = options[index];
      const pluginId = await readPluginId(token, option);
      // A file entry may be shadowed when the Platform listing failed; its actual winner is unknown.
      const isWinnerUnknown = hasPartialFailure && option.origin === ConfigEntityOrigin.ConfigFile;
      entries[index] = [
        option.name,
        isWinnerUnknown || pluginId == null ? null : (targetsByProvider.get(pluginId) ?? null),
      ];
    }
  };
  await Promise.all(Array.from({ length: Math.min(INSTANCE_READ_CONCURRENCY, options.length) }, () => readNext()));
  return Object.fromEntries(entries);
}

export async function readPluginOptions(token: Token): Promise<PluginOptions> {
  try {
    const result = await getConfigEntityOptions(token, ConfigFileEntityType.Plugins);
    if (!result.success) {
      errorLog(`Failed to read plugin options from Core: ${result.failure.errorMessage ?? ''}`);
      return { options: [], targetsByName: {}, error: EntitiesI18nKey.OptionListUnavailable };
    }

    const options = result.data.options.map((option) => option.name);
    const targetsByName = await resolveTargets(token, result.data.options, result.data.failures.length > 0);
    if (result.data.failures.length) {
      result.data.failures.forEach((failure) => {
        errorLog(`Partial plugin option read from Core: ${failure.reason} ${failure.errorMessage ?? ''}`);
      });
      return { options, targetsByName, error: EntitiesI18nKey.OptionListPartial };
    }

    return { options, targetsByName };
  } catch (error) {
    errorLog(`Failed to read plugin options from Core: ${error instanceof Error ? error.message : String(error)}`);
    return { options: [], targetsByName: {}, error: EntitiesI18nKey.OptionListUnavailable };
  }
}
