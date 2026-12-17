import { ConfigFileEntityType } from '@/src/types/config-file-entity';
import { ConfigFileSdkOps } from './models';

/**
 * The SDK operation pair of each readable config-file type, chosen once per type instead of branching in
 * every method. `get` receives the name already encoded with `encodeURIComponent`: the SDK puts a path
 * segment into the URL as given. `Keys` has an SDK pair but is absent on purpose, see
 * `READABLE_CONFIG_FILE_TYPES`.
 */
export const CONFIG_FILE_SDK_OPS: Partial<Record<ConfigFileEntityType, ConfigFileSdkOps>> = {
  [ConfigFileEntityType.Aliases]: {
    list: (sdk, init) => sdk.listFileConfigAliases(init),
    get: (sdk, name, init) => sdk.getFileConfigAlias(name, init),
  },
  [ConfigFileEntityType.Applications]: {
    list: (sdk, init) => sdk.listFileConfigApplications(init),
    get: (sdk, name, init) => sdk.getFileConfigApplication(name, init),
  },
  [ConfigFileEntityType.CatalogSchemas]: {
    list: (sdk, init) => sdk.listFileConfigCatalogSchemas(init),
    get: (sdk, name, init) => sdk.getFileConfigCatalogSchema(name, init),
  },
  [ConfigFileEntityType.Interceptors]: {
    list: (sdk, init) => sdk.listFileConfigInterceptors(init),
    get: (sdk, name, init) => sdk.getFileConfigInterceptor(name, init),
  },
  [ConfigFileEntityType.Models]: {
    list: (sdk, init) => sdk.listFileConfigModels(init),
    get: (sdk, name, init) => sdk.getFileConfigModel(name, init),
  },
  [ConfigFileEntityType.Plugins]: {
    list: (sdk, init) => sdk.listFileConfigPlugins(init),
    get: (sdk, name, init) => sdk.getFileConfigPlugin(name, init),
  },
  [ConfigFileEntityType.Roles]: {
    list: (sdk, init) => sdk.listFileConfigRoles(init),
    get: (sdk, name, init) => sdk.getFileConfigRole(name, init),
  },
  [ConfigFileEntityType.Routers]: {
    list: (sdk, init) => sdk.listFileConfigRouters(init),
    get: (sdk, name, init) => sdk.getFileConfigRouter(name, init),
  },
  [ConfigFileEntityType.Routes]: {
    list: (sdk, init) => sdk.listFileConfigRoutes(init),
    get: (sdk, name, init) => sdk.getFileConfigRoute(name, init),
  },
  [ConfigFileEntityType.Schemas]: {
    list: (sdk, init) => sdk.listFileConfigSchemas(init),
    get: (sdk, name, init) => sdk.getFileConfigSchema(name, init),
  },
  [ConfigFileEntityType.Settings]: {
    list: (sdk, init) => sdk.listFileConfigSettings(init),
    get: (sdk, name, init) => sdk.getFileConfigSettings(name, init),
  },
  [ConfigFileEntityType.Toolsets]: {
    list: (sdk, init) => sdk.listFileConfigToolsets(init),
    get: (sdk, name, init) => sdk.getFileConfigToolset(name, init),
  },
  [ConfigFileEntityType.Translators]: {
    list: (sdk, init) => sdk.listFileConfigTranslators(init),
    get: (sdk, name, init) => sdk.getFileConfigTranslator(name, init),
  },
};
