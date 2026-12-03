import {
  bulkDeleteApps,
  bulkDeletePlatformApplications,
  createApp,
  createPlatformApplication,
  exportApps,
  getApp,
  getPlatformApplication,
  importApps,
  moveApps,
} from '@/src/app/[lang]/assets-applications/actions';
import { bulkDeleteRunners, createRunner, getRunner } from '@/src/app/[lang]/platform-app-runners/actions';
import {
  bulkDeleteCatalogSchemas,
  createCatalogSchema,
  getCatalogSchema,
} from '@/src/app/[lang]/platform-catalog-schemas/actions';
import {
  bulkDeleteInterceptors,
  createInterceptor,
  getInterceptor,
} from '@/src/app/[lang]/platform-interceptors/actions';
import { bulkDeleteRouters, createRouter, getRouter } from '@/src/app/[lang]/platform-routers/actions';
import { bulkDeleteTranslators, createTranslator, getTranslator } from '@/src/app/[lang]/platform-translators/actions';
import { bulkDeletePlugins, createPlugin, getPlugin } from '@/src/app/[lang]/platform-plugins/actions';
import { bulkDeleteAliases, createAlias, getAlias } from '@/src/app/[lang]/assets-aliases/actions';
import { bulkDeleteModels, createModel, getModel } from '@/src/app/[lang]/platform-models/actions';
import { bulkDeleteKeys, createKey, getKey } from '@/src/app/[lang]/platform-keys/actions';
import { bulkDeleteRoles, createRole, getRole } from '@/src/app/[lang]/platform-roles/actions';
import {
  bulkDeletePolicyAssignments,
  createPolicyAssignment,
  getPolicyAssignmentEntity,
} from '@/src/app/[lang]/platform-policy-assignments/actions';
import { bulkDeletePackages, createPackage, getPackage } from '@/src/app/[lang]/platform-inference-packages/actions';
import { bulkDeleteRoutes, createRoute, getRoute } from '@/src/app/[lang]/platform-routes/actions';
import { bulkDeleteProjects, getProject } from '@/src/app/[lang]/projects/actions';
import { bulkDeleteSkills, getSkill } from '@/src/app/[lang]/skills/actions';
import {
  bulkDeletePlatformToolsets,
  bulkDeleteToolsets,
  createPlatformToolset,
  createToolset,
  exportToolsets,
  getPlatformToolset,
  getToolset,
  importToolsets,
  moveToolsets,
} from '@/src/app/[lang]/assets-toolsets/actions';
import { deleteConversations, getConversation } from '@/src/app/[lang]/conversations/actions';
import {
  bulkDeletePrompts,
  createPrompt,
  exportPrompts,
  getPrompt,
  movePrompts,
} from '@/src/app/[lang]/prompts/actions';
import FormattedValueCellRenderer from '@/src/components/Grid/CellRenderers/FormattedValueCellRenderer';
import { TEMP_FOLDER } from '@/src/constants/file';
import { FileManagerI18nKey } from '@/src/constants/i18n';
import { useAppsFolder } from '@/src/context/assets/AppsFolderContext';
import { useConversationFolder } from '@/src/context/assets/ConversationsFolderContext';
import { useAppRunnersFolder } from '@/src/context/assets/AppRunnersFolderContext';
import { useCatalogSchemasFolder } from '@/src/context/assets/CatalogSchemasFolderContext';
import { useInterceptorsFolder } from '@/src/context/assets/InterceptorsFolderContext';
import { useRoutersFolder } from '@/src/context/assets/RoutersFolderContext';
import { useAliasesFolder } from '@/src/context/assets/AliasesFolderContext';
import { useTranslatorsFolder } from '@/src/context/assets/TranslatorsFolderContext';
import { usePluginsFolder } from '@/src/context/assets/PluginsFolderContext';
import { useKeysFolder } from '@/src/context/assets/KeysFolderContext';
import { useRolesFolder } from '@/src/context/assets/RolesFolderContext';
import { usePackagesFolder } from '@/src/context/assets/PackagesFolderContext';
import { usePolicyAssignmentsFolder } from '@/src/context/assets/PolicyAssignmentsFolderContext';
import { useRoutesFolder } from '@/src/context/assets/RoutesFolderContext';
import { useModelsFolder } from '@/src/context/assets/ModelsFolderContext';
import { usePromptFolder } from '@/src/context/assets/PromptFolderContext';
import { useProjectFolder } from '@/src/context/assets/ProjectFolderContext';
import { useSkillFolder } from '@/src/context/assets/SkillFolderContext';
import { useToolsetFolder } from '@/src/context/assets/ToolsetsFolderContext';
import { AssetWithVersion } from '@/src/models/dial/deployment-asset';
import { DialPrompt } from '@/src/models/dial/prompt';
import {
  CoreValidationWarning,
  DialAppRunnerResource,
  DialModelResource,
  DialModelResourceStatus,
  DialPlatformApplicationResource,
  DialPlatformToolsetResource,
  PlatformAsset,
} from '@/src/models/dial/resource';
import { ServerActionResponse } from '@/src/models/server-action';
import { ImportFileType } from '@/src/types/import';
import { ResourceType } from '@/src/types/resource-type';
import { isNestedPlatformView, PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';
import { getCostObjectFromFolder } from '@/src/utils/policies/path';
import { isVersionlessAssetView } from '@/src/utils/is-view';
import { ApplicationRoute } from '@/src/types/routes';
import { ToolsetTransport } from '@/src/types/toolset';
import { importPrompts } from '@/src/utils/prompts/import-prompts';
import {
  DialFileNodeType,
  FileManagerColumnKey,
  NAME_COLUMN,
  UPDATED_AT_COLUMN,
} from '@epam/ai-dial-react-file-manager';
import { ColDef, ICellRendererParams } from 'ag-grid-community';
import { ReactNode } from 'react';
import DisplayNameCellRenderer from '@/src/components/Grid/CellRenderers/DisplayNameCellRenderer';
import { EntityHrefGetter } from '@/src/components/Grid/CellRenderers/models';
import { displayNameFilterValue } from '@/src/constants/grid-columns/formatters';
import { ASSET_TYPE_ICONS } from './constants';
import { CreateAssetRoute, CrudAssetRoute } from './types';

/**
 * The asset grid's name column. Built on ui-kit's `NAME_COLUMN` rather than replacing it, because
 * that column's cell renderer is where the folder icon, the inline new-folder input and the inline
 * rename editor all live — swapping it out for a plain display-name column is what
 * left folders indistinguishable from assets and made a new folder unnameable and
 * unsaveable. Its `colId` matters too: ui-kit attaches the arrow-key guard that keeps
 * those inputs usable only to a column identified as `FileManagerColumnKey.Name`.
 *
 * Only ITEM rows keep the repo's own renderer, for the icon/displayName/id presentation a folder
 * row has nothing to show for.
 *
 * Curried, like `UPDATED_AT_COLUMN`: `useFileManagerColumns` calls a function column with these
 * three arguments, and ui-kit's renderer needs all of them — under the 800px compact breakpoint it
 * swaps a folder row for `DialFileManagerItemSummaryCell`, which formats the modified date from
 * `dateLocale`/`dateOptions`. Resolving them here instead would leave folder rows uncompacted in
 * the one layout where the date column is hidden.
 */
export const getAssetNameColumn =
  (headerName: string, view?: ApplicationRoute, getItemHref?: EntityHrefGetter) =>
  (
    dateLocale: Intl.LocalesArgument,
    dateOptions: Intl.DateTimeFormatOptions | undefined,
    isCompactView: boolean,
  ): ColDef => {
    const fileManagerColumn = NAME_COLUMN(headerName)(dateLocale, dateOptions, isCompactView);
    const renderFileManagerName = fileManagerColumn.cellRenderer as (params: ICellRendererParams) => ReactNode;

    return {
      ...fileManagerColumn,
      // Sort and filter on the label actually rendered: a folder row has no `displayName`, and an
      // asset row's `name` is its id, shown under the display name.
      valueGetter: ({ data }) => data?.displayName ?? data?.name,
      filterValueGetter: ({ data }) => displayNameFilterValue(data),
      cellRenderer: (params: ICellRendererParams) =>
        params.data?.nodeType === DialFileNodeType.FOLDER ? (
          <div className="contents [&_.dial-kit-ellipsis-tooltip]:cursor-pointer [&_.dial-kit-ellipsis-tooltip]:text-accent [&_.dial-kit-ellipsis-tooltip]:hover:underline [.ag-cell-focus_&_.dial-kit-ellipsis-tooltip]:underline">
            {renderFileManagerName(params)}
          </div>
        ) : (
          <DisplayNameCellRenderer {...params} typeIcon={view && ASSET_TYPE_ICONS[view]} getHref={getItemHref} />
        ),
    };
  };

export const getGridColumns = (view: ApplicationRoute, getItemHref?: EntityHrefGetter) => {
  const AUTHOR_COLUMN = {
    colId: FileManagerColumnKey.Author,
    field: 'author',
    headerName: 'Author',
    width: 200,
    suppressSizeToFit: true,
  };

  const VERSION_COLUMN = {
    colId: FileManagerColumnKey.Version,
    field: 'version',
    headerName: 'Version',
    width: 200,
    suppressSizeToFit: true,
    cellRenderer: FormattedValueCellRenderer,
  };

  // Derived from the ui-kit's updated-time column so `createdAt` gets the same epoch-millis cell
  // renderer and locale params. `colId` must be overridden too — the factory hardcodes it, and two
  // columns sharing a `colId` collide in ag-grid.
  const CREATED_AT_COLUMN = (
    dateLocale: Intl.LocalesArgument,
    dateOptions: Intl.DateTimeFormatOptions | undefined,
  ): ColDef => ({
    ...(UPDATED_AT_COLUMN('Created time')(dateLocale, dateOptions) as ColDef),
    colId: 'createdAt',
    field: 'createdAt',
  });

  // Cast once: ui-kit accepts a column factory wherever a `ColDef` is declared and resolves it in
  // `useFileManagerColumns`, but that union is not in ag-grid's own type.
  const NAME_COLUMN_DEF = getAssetNameColumn('Name', view, getItemHref) as unknown as ColDef;

  // Skills and projects are unversioned, so they share a metadata-only column set.
  if (view === ApplicationRoute.Skills || view === ApplicationRoute.Projects) {
    return [
      NAME_COLUMN_DEF,
      AUTHOR_COLUMN,
      CREATED_AT_COLUMN as unknown as ColDef,
      UPDATED_AT_COLUMN('Updated time') as ColDef,
    ];
  }

  // A versionless row (prompt/conversation) is a single stored resource — no Version column, so no
  // per-row version selection.
  if (isVersionlessAssetView(view)) {
    return [NAME_COLUMN_DEF, AUTHOR_COLUMN, UPDATED_AT_COLUMN('Updated time') as ColDef];
  }

  return [NAME_COLUMN_DEF, VERSION_COLUMN, AUTHOR_COLUMN, UPDATED_AT_COLUMN('Updated time') as ColDef];
};

export const getEmptyAsset = (view: ApplicationRoute, path: string): AssetWithVersion | DialPrompt => {
  const baseEmptyAsset = {
    name: TEMP_FOLDER,
    folderId: path,
    path: `${path}${TEMP_FOLDER}`,
  };

  switch (view) {
    case ApplicationRoute.Prompts:
      // A prompt never carries a version — the folder-marker body is plain name/folderId/content.
      return { ...baseEmptyAsset, content: '' };
    case ApplicationRoute.AssetsApplications:
      return { ...baseEmptyAsset, version: '', endpoint: '' };
    case ApplicationRoute.AssetsToolsets:
      return {
        ...baseEmptyAsset,
        version: '',
        endpoint: 'http://mock',
        displayName: TEMP_FOLDER,
        transport: ToolsetTransport.HTTP.toUpperCase() as ToolsetTransport,
      };
    default:
      return { ...baseEmptyAsset, version: '' };
  }
};

export const getFileManagerLabel = (view: ApplicationRoute): string => {
  switch (view) {
    case ApplicationRoute.Prompts:
      return FileManagerI18nKey.Prompts;
    case ApplicationRoute.AssetsApplications:
      return FileManagerI18nKey.Applications;
    case ApplicationRoute.AssetsToolsets:
      return FileManagerI18nKey.Toolsets;
    case ApplicationRoute.AssetsAliases:
      return FileManagerI18nKey.Aliases;
    case ApplicationRoute.Conversations:
      return FileManagerI18nKey.Conversations;
    case ApplicationRoute.PlatformModels:
      return FileManagerI18nKey.Models;
    case ApplicationRoute.PlatformAppRunners:
      return FileManagerI18nKey.AppRunners;
    case ApplicationRoute.PlatformCatalogSchemas:
      return FileManagerI18nKey.CatalogSchemas;
    case ApplicationRoute.PlatformInterceptors:
      return FileManagerI18nKey.Interceptors;
    case ApplicationRoute.PlatformTranslators:
      return FileManagerI18nKey.Translators;
    case ApplicationRoute.PlatformPlugins:
      return FileManagerI18nKey.Plugins;
    case ApplicationRoute.PlatformRouters:
      return FileManagerI18nKey.Routers;
    case ApplicationRoute.PlatformRoutes:
      return FileManagerI18nKey.Routes;
    case ApplicationRoute.PlatformRoles:
      return FileManagerI18nKey.Roles;
    case ApplicationRoute.PlatformKeys:
      return FileManagerI18nKey.Keys;
    case ApplicationRoute.PlatformPolicyAssignments:
      return FileManagerI18nKey.PolicyAssignments;
    case ApplicationRoute.PlatformInferencePackages:
      return FileManagerI18nKey.InferencePackages;
    case ApplicationRoute.Skills:
      return FileManagerI18nKey.Skills;
    case ApplicationRoute.Projects:
      return FileManagerI18nKey.Projects;
    default:
      return '';
  }
};

export const getEmptyStateContent = (
  view: ApplicationRoute,
  t: (key: string) => string,
): { title: string; description: string } => {
  switch (view) {
    case ApplicationRoute.Prompts:
      return {
        title: t(FileManagerI18nKey.PromptEmptyStateTitle),
        description: t(FileManagerI18nKey.PromptEmptyStateDescription),
      };
    case ApplicationRoute.AssetsApplications:
      return {
        title: t(FileManagerI18nKey.ApplicationsEmptyStateTitle),
        description: t(FileManagerI18nKey.ApplicationsEmptyStateDescription),
      };
    case ApplicationRoute.AssetsToolsets:
      return {
        title: t(FileManagerI18nKey.ToolsetsEmptyStateTitle),
        description: t(FileManagerI18nKey.ToolsetsEmptyStateDescription),
      };
    case ApplicationRoute.AssetsAliases:
      return {
        title: t(FileManagerI18nKey.AliasesEmptyStateTitle),
        description: t(FileManagerI18nKey.AliasesEmptyStateDescription),
      };
    case ApplicationRoute.Conversations:
      return {
        title: t(FileManagerI18nKey.ConversationsEmptyStateTitle),
        description: '',
      };
    case ApplicationRoute.PlatformModels:
      return {
        title: t(FileManagerI18nKey.ModelsEmptyStateTitle),
        description: t(FileManagerI18nKey.ModelsEmptyStateDescription),
      };
    case ApplicationRoute.PlatformAppRunners:
      return {
        title: t(FileManagerI18nKey.AppRunnersEmptyStateTitle),
        description: t(FileManagerI18nKey.AppRunnersEmptyStateDescription),
      };
    case ApplicationRoute.PlatformCatalogSchemas:
      return {
        title: t(FileManagerI18nKey.CatalogSchemasEmptyStateTitle),
        description: t(FileManagerI18nKey.CatalogSchemasEmptyStateDescription),
      };
    case ApplicationRoute.PlatformInterceptors:
      return {
        title: t(FileManagerI18nKey.InterceptorsEmptyStateTitle),
        description: t(FileManagerI18nKey.InterceptorsEmptyStateDescription),
      };
    case ApplicationRoute.PlatformTranslators:
      return {
        title: t(FileManagerI18nKey.TranslatorsEmptyStateTitle),
        description: t(FileManagerI18nKey.TranslatorsEmptyStateDescription),
      };
    case ApplicationRoute.PlatformPlugins:
      return {
        title: t(FileManagerI18nKey.PluginsEmptyStateTitle),
        description: t(FileManagerI18nKey.PluginsEmptyStateDescription),
      };
    case ApplicationRoute.PlatformRouters:
      return {
        title: t(FileManagerI18nKey.RoutersEmptyStateTitle),
        description: t(FileManagerI18nKey.RoutersEmptyStateDescription),
      };
    case ApplicationRoute.PlatformRoutes:
      return {
        title: t(FileManagerI18nKey.RoutesEmptyStateTitle),
        description: t(FileManagerI18nKey.RoutesEmptyStateDescription),
      };
    case ApplicationRoute.PlatformRoles:
      return {
        title: t(FileManagerI18nKey.RolesEmptyStateTitle),
        description: t(FileManagerI18nKey.RolesEmptyStateDescription),
      };
    case ApplicationRoute.PlatformKeys:
      return {
        title: t(FileManagerI18nKey.KeysEmptyStateTitle),
        description: t(FileManagerI18nKey.KeysEmptyStateDescription),
      };
    case ApplicationRoute.PlatformPolicyAssignments:
      return {
        title: t(FileManagerI18nKey.PolicyAssignmentsEmptyStateTitle),
        description: t(FileManagerI18nKey.PolicyAssignmentsEmptyStateDescription),
      };
    case ApplicationRoute.PlatformInferencePackages:
      return {
        title: t(FileManagerI18nKey.InferencePackagesEmptyStateTitle),
        description: t(FileManagerI18nKey.InferencePackagesEmptyStateDescription),
      };
    case ApplicationRoute.Skills:
      return {
        title: t(FileManagerI18nKey.SkillsEmptyStateTitle),
        description: t(FileManagerI18nKey.SkillsEmptyStateDescription),
      };
    case ApplicationRoute.Projects:
      return {
        title: t(FileManagerI18nKey.ProjectsEmptyStateTitle),
        description: t(FileManagerI18nKey.ProjectsEmptyStateDescription),
      };
    default:
      return { title: '', description: '' };
  }
};

/**
 * Where a duplicate of a platform-bucket row is written. A dual-bucket row pins `platform/`; a nested
 * platform row (a policy record) stays in the cost-object folder it came from — read off the row before
 * `getPlatformAssetDuplicate` strips its identity. `undefined` leaves the view's own root as the fallback.
 */
export const getFlatDuplicateDestination = (
  view: ApplicationRoute,
  asset: PlatformAsset,
  isPlatformDualBucketDuplicate: boolean,
): string | undefined => {
  if (isPlatformDualBucketDuplicate) {
    return `${PLATFORM_ROOT_FOLDER}/`;
  }
  if (!isNestedPlatformView(view)) {
    return void 0;
  }

  const row = asset as { folderId?: string; _metadata?: { folderId?: string } };
  const costObject = getCostObjectFromFolder(row._metadata?.folderId ?? row.folderId);
  return costObject ? `${PLATFORM_ROOT_FOLDER}/${costObject}/` : `${PLATFORM_ROOT_FOLDER}/`;
};

export const getPlatformAssetDuplicate = (view: ApplicationRoute, asset: PlatformAsset): PlatformAsset => {
  // The caller passes a listing row, whose identity is flat (`path`/`folderId`) and whose
  // `status`/`validationWarnings` appear only where Core's projection serves them — fields the
  // resource types no longer declare flat, so the strip cast spells them out explicitly.
  const {
    path: __path,
    folderId: __folderId,
    author: __author,
    createdAt: __createdAt,
    updatedAt: __updatedAt,
    status: __status,
    validationWarnings: __validationWarnings,
    reference: __reference,
    // The row's grafted identity: `getEntityPath` prefers `_metadata.path` over the new name, so
    // keeping it would redirect the post-duplicate navigation to the original.
    _metadata: __metadata,
    ...duplicate
  } = asset as DialModelResource &
    DialAppRunnerResource & {
      path?: string;
      folderId?: string;
      status?: DialModelResourceStatus;
      validationWarnings?: CoreValidationWarning[];
    };

  return duplicate as PlatformAsset;
};

export const getResourceTypeByRoute = (view: ApplicationRoute) => {
  switch (view) {
    case ApplicationRoute.Prompts:
      return ResourceType.PROMPT;
    case ApplicationRoute.AssetsApplications:
      return ResourceType.APPLICATION;
    case ApplicationRoute.AssetsToolsets:
      return ResourceType.TOOLSET;
    case ApplicationRoute.Conversations:
      return ResourceType.CONVERSATION;
    default:
      return null;
  }
};

export const AssetFolderContextMap = {
  [ApplicationRoute.Prompts]: usePromptFolder,
  [ApplicationRoute.AssetsApplications]: useAppsFolder,
  [ApplicationRoute.AssetsToolsets]: useToolsetFolder,
  [ApplicationRoute.AssetsAliases]: useAliasesFolder,
  [ApplicationRoute.Conversations]: useConversationFolder,
  [ApplicationRoute.PlatformModels]: useModelsFolder,
  [ApplicationRoute.PlatformAppRunners]: useAppRunnersFolder,
  [ApplicationRoute.PlatformCatalogSchemas]: useCatalogSchemasFolder,
  [ApplicationRoute.PlatformInterceptors]: useInterceptorsFolder,
  [ApplicationRoute.PlatformTranslators]: useTranslatorsFolder,
  [ApplicationRoute.PlatformPlugins]: usePluginsFolder,
  [ApplicationRoute.PlatformRouters]: useRoutersFolder,
  [ApplicationRoute.PlatformRoutes]: useRoutesFolder,
  [ApplicationRoute.PlatformRoles]: useRolesFolder,
  [ApplicationRoute.PlatformKeys]: useKeysFolder,
  [ApplicationRoute.PlatformPolicyAssignments]: usePolicyAssignmentsFolder,
  [ApplicationRoute.PlatformInferencePackages]: usePackagesFolder,
  [ApplicationRoute.Skills]: useSkillFolder,
  [ApplicationRoute.Projects]: useProjectFolder,
};

export const GetAssetActionMap = {
  [ApplicationRoute.Prompts]: getPrompt,
  [ApplicationRoute.AssetsApplications]: getApp,
  [ApplicationRoute.AssetsToolsets]: getToolset,
  [ApplicationRoute.AssetsAliases]: getAlias,
  [ApplicationRoute.Conversations]: getConversation,
  [ApplicationRoute.PlatformModels]: getModel,
  [ApplicationRoute.PlatformAppRunners]: getRunner,
  [ApplicationRoute.PlatformCatalogSchemas]: getCatalogSchema,
  [ApplicationRoute.PlatformInterceptors]: getInterceptor,
  [ApplicationRoute.PlatformTranslators]: getTranslator,
  [ApplicationRoute.PlatformPlugins]: getPlugin,
  [ApplicationRoute.PlatformRouters]: getRouter,
  [ApplicationRoute.PlatformRoutes]: getRoute,
  [ApplicationRoute.PlatformRoles]: getRole,
  [ApplicationRoute.PlatformKeys]: getKey,
  [ApplicationRoute.PlatformPolicyAssignments]: getPolicyAssignmentEntity,
  [ApplicationRoute.PlatformInferencePackages]: getPackage,
  [ApplicationRoute.Skills]: getSkill,
  [ApplicationRoute.Projects]: getProject,
};

/**
 * Applications and Toolsets are the only views whose "get"/"create"/"bulk-delete" call depends on
 * which bucket the target belongs to, not just on the view (design.md D2/`platform-applications`/
 * `platform-toolsets`). Callers resolve this map by view for a target in the `platform` bucket,
 * falling back to `GetAssetActionMap`/`CreateAssetActionMap`/`BulkDeleteAssetActionMap` otherwise.
 */
export const PlatformGetAssetActionMap: Partial<
  Record<
    ApplicationRoute,
    (
      path: string,
      etag: string,
    ) => Promise<ServerActionResponse<DialPlatformApplicationResource | DialPlatformToolsetResource>>
  >
> = {
  [ApplicationRoute.AssetsApplications]: getPlatformApplication,
  [ApplicationRoute.AssetsToolsets]: getPlatformToolset,
};

type CreateAssetAction = (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>;

// A flat platform view uses `folderId` only to identify the selected root in the shared list flow;
// Core config-resource bodies cannot carry it. `_metadata` is likewise a merged-read graft, not
// resource content. Individual server actions still remove their own DTO-specific fields.
const sanitizePlatformCreateAsset =
  (createAsset: CreateAssetAction): CreateAssetAction =>
  (asset) => {
    const {
      folderId: __folderId,
      _metadata: __metadata,
      ...payload
    } = asset as AssetWithVersion & { _metadata?: unknown };
    return createAsset(payload as AssetWithVersion);
  };

export const CreateAssetActionMap: Record<CreateAssetRoute, CreateAssetAction> = {
  [ApplicationRoute.Prompts]: createPrompt,
  // `createApp`/`createToolset` take the `Dial*Resource` shapes, which no longer overlap the
  // `AssetWithVersion` create-payload surface (its flat `path` identity) — hence the double casts.
  [ApplicationRoute.AssetsApplications]: createApp as unknown as (
    asset: AssetWithVersion,
  ) => Promise<ServerActionResponse<Record<string, unknown>>>,
  [ApplicationRoute.AssetsToolsets]: createToolset as unknown as (
    asset: AssetWithVersion,
  ) => Promise<ServerActionResponse<Record<string, unknown>>>,
  // Not sanitized: `folderId` carries the bucket (`public/` or `platform/`) the alias is written to, and the
  // action builds the path from it before keeping only the fields Core accepts.
  [ApplicationRoute.AssetsAliases]: createAlias as unknown as CreateAssetAction,
  [ApplicationRoute.PlatformModels]: sanitizePlatformCreateAsset(
    createModel as (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>,
  ),
  [ApplicationRoute.PlatformAppRunners]: sanitizePlatformCreateAsset(
    createRunner as (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>,
  ),
  [ApplicationRoute.PlatformCatalogSchemas]: sanitizePlatformCreateAsset(
    createCatalogSchema as (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>,
  ),
  [ApplicationRoute.PlatformInterceptors]: sanitizePlatformCreateAsset(
    createInterceptor as (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>,
  ),
  [ApplicationRoute.PlatformTranslators]: sanitizePlatformCreateAsset(
    createTranslator as (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>,
  ),
  [ApplicationRoute.PlatformPlugins]: sanitizePlatformCreateAsset(
    createPlugin as (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>,
  ),
  [ApplicationRoute.PlatformRouters]: sanitizePlatformCreateAsset(
    createRouter as unknown as (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>,
  ),
  [ApplicationRoute.PlatformRoutes]: sanitizePlatformCreateAsset(
    createRoute as (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>,
  ),
  [ApplicationRoute.PlatformRoles]: sanitizePlatformCreateAsset(
    createRole as (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>,
  ),
  [ApplicationRoute.PlatformKeys]: sanitizePlatformCreateAsset(
    createKey as (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>,
  ),
  // Not sanitized: the entity carries its own `costObject`, which the pair action builds both paths from.
  [ApplicationRoute.PlatformPolicyAssignments]: createPolicyAssignment as unknown as CreateAssetAction,
  [ApplicationRoute.PlatformInferencePackages]: sanitizePlatformCreateAsset(
    createPackage as unknown as (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>,
  ),
};

export const PlatformCreateAssetActionMap: Partial<
  Record<ApplicationRoute, (asset: AssetWithVersion) => Promise<ServerActionResponse<Record<string, unknown>>>>
> = {
  [ApplicationRoute.AssetsApplications]: createPlatformApplication as unknown as (
    asset: AssetWithVersion,
  ) => Promise<ServerActionResponse<Record<string, unknown>>>,
  [ApplicationRoute.AssetsToolsets]: createPlatformToolset as unknown as (
    asset: AssetWithVersion,
  ) => Promise<ServerActionResponse<Record<string, unknown>>>,
};

export const MoveAssetActionMap: Record<
  CrudAssetRoute,
  (
    paths: string[],
    newPath: string,
    overwrite?: boolean,
    duplicateName?: string,
  ) => Promise<ServerActionResponse<Record<string, unknown>>[]>
> = {
  [ApplicationRoute.Prompts]: movePrompts,
  [ApplicationRoute.AssetsApplications]: moveApps,
  [ApplicationRoute.AssetsToolsets]: moveToolsets,
};

export const ImportAssetActionMap: Record<
  CrudAssetRoute,
  (body: FormData, fileType: ImportFileType) => Promise<ServerActionResponse<Record<string, unknown>>>
> = {
  [ApplicationRoute.Prompts]: importPrompts,
  [ApplicationRoute.AssetsApplications]: importApps,
  [ApplicationRoute.AssetsToolsets]: importToolsets,
};

export const ExportAssetActionMap: Record<
  CrudAssetRoute,
  (paths: string[], type?: ImportFileType) => Promise<unknown>
> = {
  [ApplicationRoute.Prompts]: exportPrompts,
  [ApplicationRoute.AssetsApplications]: exportApps,
  [ApplicationRoute.AssetsToolsets]: exportToolsets,
};

export const BulkDeleteAssetActionMap = {
  [ApplicationRoute.Prompts]: bulkDeletePrompts,
  [ApplicationRoute.AssetsApplications]: bulkDeleteApps,
  [ApplicationRoute.AssetsToolsets]: bulkDeleteToolsets,
  [ApplicationRoute.AssetsAliases]: bulkDeleteAliases,
  [ApplicationRoute.Conversations]: deleteConversations,
  [ApplicationRoute.PlatformModels]: bulkDeleteModels,
  [ApplicationRoute.PlatformAppRunners]: bulkDeleteRunners,
  [ApplicationRoute.PlatformCatalogSchemas]: bulkDeleteCatalogSchemas,
  [ApplicationRoute.PlatformInterceptors]: bulkDeleteInterceptors,
  [ApplicationRoute.PlatformTranslators]: bulkDeleteTranslators,
  [ApplicationRoute.PlatformPlugins]: bulkDeletePlugins,
  [ApplicationRoute.PlatformRouters]: bulkDeleteRouters,
  [ApplicationRoute.PlatformRoutes]: bulkDeleteRoutes,
  [ApplicationRoute.PlatformRoles]: bulkDeleteRoles,
  [ApplicationRoute.PlatformKeys]: bulkDeleteKeys,
  [ApplicationRoute.PlatformPolicyAssignments]: bulkDeletePolicyAssignments,
  [ApplicationRoute.PlatformInferencePackages]: bulkDeletePackages,
  [ApplicationRoute.Skills]: bulkDeleteSkills,
  [ApplicationRoute.Projects]: bulkDeleteProjects,
};

export const PlatformBulkDeleteAssetActionMap: Partial<
  Record<ApplicationRoute, (paths: { path: string }[]) => Promise<ServerActionResponse<Record<string, unknown>>>>
> = {
  [ApplicationRoute.AssetsApplications]: bulkDeletePlatformApplications,
  [ApplicationRoute.AssetsToolsets]: bulkDeletePlatformToolsets,
};
