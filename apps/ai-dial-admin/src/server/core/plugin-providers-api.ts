import { Token } from '@/src/models/auth';
import { PluginProvider } from '@/src/models/dial/plugin-provider';
import { ServerActionResponse } from '@/src/models/server-action';
import { CoreApi } from '@/src/server/core/core-api';

const CORE_PLUGIN_PROVIDERS_URL = 'v1/admin/plugin-providers';

const isPluginProvider = (value: unknown): value is PluginProvider => {
  if (value == null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const provider = value as Record<string, unknown>;
  return (
    typeof provider.id === 'string' &&
    provider.id.trim().length > 0 &&
    Array.isArray(provider.targets) &&
    provider.targets.every((target: unknown) => typeof target === 'string') &&
    ['description', 'directory', 'version'].every(
      (key) => provider[key] === undefined || typeof provider[key] === 'string',
    ) &&
    (provider.settingsSchema === undefined ||
      (provider.settingsSchema !== null &&
        typeof provider.settingsSchema === 'object' &&
        !Array.isArray(provider.settingsSchema)))
  );
};

export class PluginProvidersApi extends CoreApi {
  async list(token: Token): Promise<ServerActionResponse<PluginProvider[]>> {
    try {
      const result = await this.getAction(CORE_PLUGIN_PROVIDERS_URL, token);
      if (!result.success) {
        return result;
      }
      if (!Array.isArray(result.response) || !result.response.every(isPluginProvider)) {
        return { success: false, errorMessage: 'Unexpected plugin providers response' };
      }
      return { ...result, response: result.response };
    } catch {
      return { success: false, errorMessage: 'Unable to load plugin providers' };
    }
  }
}
