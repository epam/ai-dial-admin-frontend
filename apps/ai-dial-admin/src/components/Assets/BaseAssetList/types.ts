import { ApplicationRoute } from '@/src/types/routes';

export type BaseAssetRoute =
  | ApplicationRoute.Prompts
  | ApplicationRoute.AssetsApplications
  | ApplicationRoute.AssetsToolsets
  | ApplicationRoute.AssetsAliases
  | ApplicationRoute.Conversations
  | ApplicationRoute.PlatformModels
  | ApplicationRoute.PlatformAppRunners
  | ApplicationRoute.PlatformCatalogSchemas
  | ApplicationRoute.PlatformInterceptors
  | ApplicationRoute.PlatformTranslators
  | ApplicationRoute.PlatformPlugins
  | ApplicationRoute.PlatformRouters
  | ApplicationRoute.PlatformRoutes
  | ApplicationRoute.PlatformRoles
  | ApplicationRoute.PlatformKeys
  | ApplicationRoute.PlatformPolicyAssignments
  | ApplicationRoute.PlatformInferencePackages
  | ApplicationRoute.Skills
  | ApplicationRoute.Projects;

export type CrudAssetRoute =
  | ApplicationRoute.Prompts
  | ApplicationRoute.AssetsApplications
  | ApplicationRoute.AssetsToolsets;

export type CreateAssetRoute =
  | CrudAssetRoute
  | ApplicationRoute.AssetsAliases
  | ApplicationRoute.PlatformModels
  | ApplicationRoute.PlatformAppRunners
  | ApplicationRoute.PlatformCatalogSchemas
  | ApplicationRoute.PlatformInterceptors
  | ApplicationRoute.PlatformTranslators
  | ApplicationRoute.PlatformPlugins
  | ApplicationRoute.PlatformRouters
  | ApplicationRoute.PlatformRoutes
  | ApplicationRoute.PlatformRoles
  | ApplicationRoute.PlatformKeys
  | ApplicationRoute.PlatformPolicyAssignments
  | ApplicationRoute.PlatformInferencePackages;

export enum ModalType {
  create = 'create',
  export = 'export',
  import = 'import',
  delete = 'delete',
  duplicate = 'duplicate',
  move = 'move',
}
