import type { DeploymentData } from '@epam/ai-dial-typescript-sdk';

import { ImageVersion } from '@/src/models/deployments/images';
import { AssetWithVersion } from '@/src/models/dial/deployment-asset';
import { DeploymentType } from '@/src/models/evaluation/deployment';
import { compareVersions } from '@/src/utils/entities/versions';
import {
  resolveCatalogDeploymentNavigation,
  resolveDeploymentNavigationTarget,
} from '@/src/utils/deployment-navigation';
import { getUrnForEntity } from '@/src/utils/open-in-new-tab';
import { isPlatformBucketRow } from '@/src/utils/files/root-folder';
import { ApplicationRoute } from '@/src/types/routes';
import {
  allActionLabels,
  baseToolbarOptionLabels,
  SKILL_PROJECT_FOLDER_ACTIONS,
  SKILL_PROJECT_ROW_ACTIONS,
} from './constants';
import { ButtonsI18nKey, FileManagerI18nKey } from '@/src/constants/i18n';
import { ImportFileType } from '@/src/types/import';
import { ImportResult } from '@/src/components/Assets/types';
import { DialCopiedItem, DialDeletedItem, DialFile, DialFileNodeType } from '@epam/ai-dial-react-file-manager';
import { CoreResourceEntityMetadata } from '@/src/models/dial/resource';

/**
 * The agent link of a conversation. `deploymentId` is the conversation's `model.id`; `deployment` is Core's
 * lookup of it and `deploymentType` its `object`, mapped. A model link waits for `modelRoute`.
 */
export const getAgentLinkForConversation = (
  deploymentId: string | undefined,
  deployment: DeploymentData | null | undefined,
  deploymentType: DeploymentType | undefined,
  currentLocale: string,
  modelRoute?: ApplicationRoute,
  applicationRoute?: ApplicationRoute,
): string => {
  if (!deployment || !deploymentId) {
    return '';
  }

  const target = deploymentType
    ? resolveDeploymentNavigationTarget({ id: deploymentId }, deploymentType, { modelRoute, applicationRoute })
    : resolveCatalogDeploymentNavigation(
        { model: deployment.model, application: deployment.application, reference: deployment.reference },
        { fallbackDisplayName: deploymentId },
      );

  if (!target) {
    return '';
  }
  return `/${currentLocale}${getUrnForEntity(target.route, target.entity)}`;
};

export const getVersionsPerName = (data: AssetWithVersion[] | ImageVersion[]) => {
  const versionsPerName: Record<string, string[]> = {};

  data.forEach((item) => {
    const name = item.name as string;

    if (!versionsPerName[name]) {
      versionsPerName[name] = [];
    }
    versionsPerName[name].push(item.version);
  });

  Object.keys(versionsPerName).forEach((key) => {
    versionsPerName[key] = versionsPerName[key].sort(compareVersions);
  });

  return versionsPerName;
};

// A merged detail entity carries its folder identity in `_metadata` (see `CoreResourceEntityMetadata`);
// a create/new-version flow seeds it flat. Every identity read resolves flat-first to serve both.
export const getIsNeedToMove = (
  entity: { folderId?: string; _metadata?: Pick<CoreResourceEntityMetadata, 'folderId'> },
  initialEntity?: { folderId?: string; _metadata?: Pick<CoreResourceEntityMetadata, 'folderId'> },
) => {
  return (
    (entity.folderId ?? entity._metadata?.folderId) !== (initialEntity?.folderId ?? initialEntity?._metadata?.folderId)
  );
};

export const getEntityForUpdate = <
  T extends { folderId?: string; _metadata?: Pick<CoreResourceEntityMetadata, 'folderId'> },
>(
  entity: T,
  initialEntity?: { folderId?: string; _metadata?: Pick<CoreResourceEntityMetadata, 'folderId'> },
): T => {
  return {
    ...entity,
    folderId: initialEntity?.folderId ?? initialEntity?._metadata?.folderId,
  };
};

export const getParentPathByFullPath = (fullPath: string) => {
  let normalized = fullPath.endsWith('/') && fullPath !== '/' ? fullPath.slice(0, -1) : fullPath;
  const lastSlash = normalized.lastIndexOf('/');
  if (lastSlash === -1) return '';

  return normalized.slice(0, lastSlash + 1);
};

export const getGridActionLabels = (view: ApplicationRoute, isReadOnlyAdmin: boolean) => {
  switch (view) {
    case ApplicationRoute.Files:
      return isReadOnlyAdmin
        ? []
        : allActionLabels.filter((item) => item.key !== 'duplicate' && item.key !== 'openInNewTab');
    case ApplicationRoute.AssetsApplications:
    case ApplicationRoute.AssetsToolsets:
    case ApplicationRoute.Prompts:
      return isReadOnlyAdmin ? [] : allActionLabels.filter((item) => item.key !== 'preview');
    case ApplicationRoute.Conversations:
      return isReadOnlyAdmin
        ? []
        : allActionLabels.filter((item) => item.key === 'delete' || item.key === 'openInNewTab');
    case ApplicationRoute.Skills:
      return isReadOnlyAdmin
        ? []
        : allActionLabels.filter((item) => SKILL_PROJECT_ROW_ACTIONS.has(item.key) || item.key === 'copy');
    case ApplicationRoute.Projects:
      // One label set serves every row; the file manager shows the folder entries on folder rows only and
      // `openInNewTab` on item rows only.
      return isReadOnlyAdmin ? [] : allActionLabels.filter((item) => SKILL_PROJECT_ROW_ACTIONS.has(item.key));
    default:
      return [];
  }
};

export const getTreeActionLabels = (isReadOnlyAdmin: boolean, view: ApplicationRoute) => {
  // No rename or move here: Core-backed folder rename/move doesn't cover these types. Folder delete
  // runs through its own recursive endpoints (`removeSkillFolder` / `removeProjectFolder`).
  if (view === ApplicationRoute.Skills || view === ApplicationRoute.Projects) {
    return isReadOnlyAdmin
      ? []
      : allActionLabels.filter(
          (item) =>
            SKILL_PROJECT_FOLDER_ACTIONS.has(item.key) || (view === ApplicationRoute.Skills && item.key === 'copy'),
        );
  }

  if (view === ApplicationRoute.Conversations) {
    return isReadOnlyAdmin ? [] : allActionLabels.filter((item) => item.key === 'delete');
  }

  return isReadOnlyAdmin
    ? []
    : allActionLabels.filter(
        (item) => item.key !== 'duplicate' && item.key !== 'preview' && item.key !== 'openInNewTab',
      );
};

export const getToolbarOptionLabels = (view: ApplicationRoute, isReadOnlyAdmin: boolean) => {
  if (isReadOnlyAdmin) return [];

  switch (view) {
    case ApplicationRoute.Files:
      return [...baseToolbarOptionLabels, { key: 'uploadFiles', label: FileManagerI18nKey.Files, icon: null }];
    case ApplicationRoute.AssetsApplications:
      return [
        ...baseToolbarOptionLabels,
        {
          key: 'newItem',
          label: FileManagerI18nKey.Application,
          icon: null,
        },
        {
          key: 'uploadFiles',
          label: ButtonsI18nKey.Import,
          icon: null,
        },
      ];
    case ApplicationRoute.AssetsToolsets:
      return [
        ...baseToolbarOptionLabels,
        {
          key: 'newItem',
          label: FileManagerI18nKey.Toolset,
          icon: null,
        },
        {
          key: 'uploadFiles',
          label: ButtonsI18nKey.Import,
          icon: null,
        },
      ];
    case ApplicationRoute.Prompts:
      return [
        ...baseToolbarOptionLabels,
        {
          key: 'newItem',
          label: FileManagerI18nKey.Prompt,
          icon: null,
        },
        {
          key: 'uploadFiles',
          label: ButtonsI18nKey.Import,
          icon: null,
        },
      ];
    case ApplicationRoute.Skills:
      return [
        ...baseToolbarOptionLabels,
        {
          key: 'newItem',
          label: FileManagerI18nKey.Skill,
          icon: null,
        },
      ];
    case ApplicationRoute.Projects:
      return [
        ...baseToolbarOptionLabels,
        {
          key: 'newItem',
          label: FileManagerI18nKey.Project,
          icon: null,
        },
      ];
    default:
      return [];
  }
};

export const getDeleteNotificationContent = (
  view: ApplicationRoute,
  fileNodes: DialDeletedItem[] | DialFile[] | AssetWithVersion[],
  t: (key: string, options?: Record<string, string | number>) => string,
) => {
  const deletedItemsCount = fileNodes.length;

  const isDeleteSeveralFiles = deletedItemsCount > 1;
  const isDeleteFolder =
    fileNodes.length === 1 && (fileNodes[0] as DialDeletedItem).nodeType === DialFileNodeType.FOLDER;
  const nameWithPath = `${(fileNodes as DialFile[])?.[0].folderId || ''}${(fileNodes as DialFile[])?.[0].name || ''}`;

  if (isDeleteFolder) {
    const title = t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Folder) });
    const description = t(FileManagerI18nKey.DeleteSuccessDescriptionForOne, {
      item: t(FileManagerI18nKey.Folder),
      name: (fileNodes as DialDeletedItem[])[0]?.sourceUrl || (fileNodes as DialFile[])[0]?.path,
    });
    return { title, description };
  }

  switch (view) {
    case ApplicationRoute.Conversations: {
      // Conversations are versionless — each row is one stored resource, so the description shows
      // its plain path and the multi-version delete branch never applies.
      const title = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Items) })
        : t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Conversation) });
      const description = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessDescriptionForMany, {
            count: deletedItemsCount,
          })
        : t(FileManagerI18nKey.DeleteSuccessDescriptionForOne, {
            item: t(FileManagerI18nKey.Conversation),
            name: nameWithPath,
          });
      return { title, description };
    }
    case ApplicationRoute.Files: {
      const title = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Items) })
        : t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.File) });
      const description = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessDescriptionForMany, {
            count: deletedItemsCount,
          })
        : t(FileManagerI18nKey.DeleteSuccessDescriptionForOne, {
            item: t(FileManagerI18nKey.File),
            name: (fileNodes as DialDeletedItem[])[0].sourceUrl,
          });
      return { title, description };
    }
    case ApplicationRoute.Prompts: {
      // Prompts are versionless — each row is one stored resource, so the description shows its
      // plain path and the multi-version delete branch never applies.
      const title = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Items) })
        : t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Prompt) });
      const description = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessDescriptionForMany, {
            count: deletedItemsCount,
          })
        : t(FileManagerI18nKey.DeleteSuccessDescriptionForOne, {
            item: t(FileManagerI18nKey.Prompt),
            name: nameWithPath,
          });
      return { title, description };
    }
    case ApplicationRoute.PlatformAppRunners:
    case ApplicationRoute.PlatformCatalogSchemas:
    case ApplicationRoute.PlatformInterceptors:
    case ApplicationRoute.PlatformTranslators:
    case ApplicationRoute.PlatformPlugins:
    case ApplicationRoute.AssetsAliases:
    case ApplicationRoute.PlatformRouters:
    case ApplicationRoute.PlatformRoutes:
    case ApplicationRoute.PlatformRoles:
    case ApplicationRoute.PlatformKeys:
    case ApplicationRoute.PlatformPolicyAssignments:
    case ApplicationRoute.PlatformInferencePackages:
    case ApplicationRoute.PlatformModels: {
      const itemLabel = (() => {
        if (view === ApplicationRoute.PlatformAppRunners) return FileManagerI18nKey.AppRunner;
        if (view === ApplicationRoute.PlatformCatalogSchemas) return FileManagerI18nKey.CatalogSchema;
        if (view === ApplicationRoute.PlatformInterceptors) return FileManagerI18nKey.Interceptor;
        if (view === ApplicationRoute.PlatformTranslators) return FileManagerI18nKey.Translator;
        if (view === ApplicationRoute.PlatformPlugins) return FileManagerI18nKey.Plugin;
        if (view === ApplicationRoute.AssetsAliases) return FileManagerI18nKey.Alias;
        if (view === ApplicationRoute.PlatformRouters) return FileManagerI18nKey.Router;
        if (view === ApplicationRoute.PlatformRoutes) return FileManagerI18nKey.Route;
        if (view === ApplicationRoute.PlatformRoles) return FileManagerI18nKey.Role;
        if (view === ApplicationRoute.PlatformKeys) return FileManagerI18nKey.Key;
        if (view === ApplicationRoute.PlatformPolicyAssignments) return FileManagerI18nKey.PolicyAssignment;
        if (view === ApplicationRoute.PlatformInferencePackages) return FileManagerI18nKey.InferencePackage;
        return FileManagerI18nKey.Model;
      })();
      const title = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Items) })
        : t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(itemLabel) });
      const description = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessDescriptionForMany, {
            count: deletedItemsCount,
          })
        : t(FileManagerI18nKey.DeleteSuccessDescriptionForOne, {
            item: t(itemLabel),
            name: nameWithPath,
          });
      return { title, description };
    }
    case ApplicationRoute.AssetsApplications: {
      // A platform-bucket row has no version to select or append — `isMultipleVersionsDelete`
      // never applies there, and the description shows the bare name rather than a
      // `folderId+name__version` path that carries no meaning for a flat, unversioned resource.
      if (isPlatformBucketRow((fileNodes as DialFile[])?.[0]?.bucket, (fileNodes as DialFile[])?.[0]?.folderId)) {
        const title = isDeleteSeveralFiles
          ? t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Items) })
          : t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Application) });
        const description = isDeleteSeveralFiles
          ? t(FileManagerI18nKey.DeleteSuccessDescriptionForMany, { count: deletedItemsCount })
          : t(FileManagerI18nKey.DeleteSuccessDescriptionForOne, {
              item: t(FileManagerI18nKey.Application),
              name: (fileNodes as DialFile[])?.[0]?.name || '',
            });
        return { title, description };
      }

      const title = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Items) })
        : t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Application) });
      const description = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessDescriptionForMany, {
            count: deletedItemsCount,
          })
        : t(FileManagerI18nKey.DeleteSuccessDescriptionForOne, {
            item: t(FileManagerI18nKey.Application),
            name:
              (fileNodes as DialFile[])?.[0]?.path ||
              `${nameWithPath}__${(fileNodes as AssetWithVersion[])?.[0]?.version || ''}`,
          });
      return { title, description };
    }
    case ApplicationRoute.AssetsToolsets: {
      // Same platform-bucket carve-out as AssetsApplications above.
      if (isPlatformBucketRow((fileNodes as DialFile[])?.[0]?.bucket, (fileNodes as DialFile[])?.[0]?.folderId)) {
        const title = isDeleteSeveralFiles
          ? t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Items) })
          : t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Toolset) });
        const description = isDeleteSeveralFiles
          ? t(FileManagerI18nKey.DeleteSuccessDescriptionForMany, { count: deletedItemsCount })
          : t(FileManagerI18nKey.DeleteSuccessDescriptionForOne, {
              item: t(FileManagerI18nKey.Toolset),
              name: (fileNodes as DialFile[])?.[0]?.name || '',
            });
        return { title, description };
      }

      const title = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Items) })
        : t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Toolset) });
      const description = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessDescriptionForMany, {
            count: deletedItemsCount,
          })
        : t(FileManagerI18nKey.DeleteSuccessDescriptionForOne, {
            item: t(FileManagerI18nKey.Toolset),
            name:
              (fileNodes as DialFile[])?.[0]?.path ||
              `${nameWithPath}__${(fileNodes as AssetWithVersion[])?.[0]?.version || ''}`,
          });
      return { title, description };
    }
    case ApplicationRoute.Projects: {
      const title = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Items) })
        : t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Project) });
      const description = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessDescriptionForMany, { count: deletedItemsCount })
        : t(FileManagerI18nKey.DeleteSuccessDescriptionForOne, {
            item: t(FileManagerI18nKey.Project),
            name: nameWithPath,
          });
      return { title, description };
    }
    case ApplicationRoute.Skills: {
      const title = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Items) })
        : t(FileManagerI18nKey.DeleteSuccessTitle, { item: t(FileManagerI18nKey.Skill) });
      const description = isDeleteSeveralFiles
        ? t(FileManagerI18nKey.DeleteSuccessDescriptionForMany, { count: deletedItemsCount })
        : t(FileManagerI18nKey.DeleteSuccessDescriptionForOne, {
            item: t(FileManagerI18nKey.Skill),
            name: nameWithPath,
          });
      return { title, description };
    }
    default:
      return {
        title: '',
        description: '',
      };
  }
};

export const getMoveNotificationContent = (
  view: ApplicationRoute,
  items: DialCopiedItem[],
  sourceFolder: string,
  destinationFolder: string,
  t: (key: string, options?: Record<string, string | number>) => string,
) => {
  const isMoveSeveralFiles = items.length > 1;
  const isRenameFolder =
    items.length === 1 && items[0].nodeType === DialFileNodeType.FOLDER && sourceFolder === destinationFolder;
  const isMoveFolder =
    items.length === 1 && items[0].nodeType === DialFileNodeType.FOLDER && sourceFolder !== destinationFolder;

  if (isRenameFolder) {
    return { title: t(FileManagerI18nKey.RenameFolderSuccessTitle), description: '' };
  }
  if (isMoveFolder) {
    const title = t(FileManagerI18nKey.MoveSuccessTitle, { item: t(FileManagerI18nKey.Folder) });
    const description = t(FileManagerI18nKey.MoveSuccessDescriptionForOne, {
      item: t(FileManagerI18nKey.Folder),
      name: items[0].sourceUrl,
      path: destinationFolder,
    });
    return { title, description };
  }

  switch (view) {
    case ApplicationRoute.Files: {
      const title = isMoveSeveralFiles
        ? t(FileManagerI18nKey.MoveSuccessTitle, { item: t(FileManagerI18nKey.Items) })
        : t(FileManagerI18nKey.MoveSuccessTitle, { item: t(FileManagerI18nKey.File) });
      const description = isMoveSeveralFiles
        ? t(FileManagerI18nKey.MoveSuccessDescriptionForMany, {
            count: items.length,
            path: destinationFolder,
          })
        : t(FileManagerI18nKey.MoveSuccessDescriptionForOne, {
            item: t(FileManagerI18nKey.File),
            name: items[0].sourceUrl,
            path: destinationFolder,
          });

      return { title, description };
    }
    case ApplicationRoute.Prompts: {
      const title = isMoveSeveralFiles
        ? t(FileManagerI18nKey.MoveSuccessTitle, { item: t(FileManagerI18nKey.Items) })
        : t(FileManagerI18nKey.MoveSuccessTitle, { item: t(FileManagerI18nKey.Prompt) });
      const description = isMoveSeveralFiles
        ? t(FileManagerI18nKey.MoveSuccessDescriptionForMany, {
            count: items.length,
            path: destinationFolder,
          })
        : t(FileManagerI18nKey.MoveSuccessDescriptionForOne, {
            item: t(FileManagerI18nKey.Prompt),
            name: items[0].sourceUrl,
            path: destinationFolder,
          });

      return { title, description };
    }
    case ApplicationRoute.AssetsApplications: {
      const title = isMoveSeveralFiles
        ? t(FileManagerI18nKey.MoveSuccessTitle, { item: t(FileManagerI18nKey.Items) })
        : t(FileManagerI18nKey.MoveSuccessTitle, { item: t(FileManagerI18nKey.Application) });
      const description = isMoveSeveralFiles
        ? t(FileManagerI18nKey.MoveSuccessDescriptionForMany, {
            count: items.length,
            path: destinationFolder,
          })
        : t(FileManagerI18nKey.MoveSuccessDescriptionForOne, {
            item: t(FileManagerI18nKey.Application),
            name: items[0].sourceUrl,
            path: destinationFolder,
          });
      return { title, description };
    }
    case ApplicationRoute.AssetsToolsets: {
      const title = isMoveSeveralFiles
        ? t(FileManagerI18nKey.MoveSuccessTitle, { item: t(FileManagerI18nKey.Items) })
        : t(FileManagerI18nKey.MoveSuccessTitle, { item: t(FileManagerI18nKey.Toolset) });
      const description = isMoveSeveralFiles
        ? t(FileManagerI18nKey.MoveSuccessDescriptionForMany, {
            count: items.length,
            path: destinationFolder,
          })
        : t(FileManagerI18nKey.MoveSuccessDescriptionForOne, {
            item: t(FileManagerI18nKey.Toolset),
            name: items[0].sourceUrl,
            path: destinationFolder,
          });
      return { title, description };
    }
    default:
      return {
        title: '',
        description: '',
      };
  }
};

export const getExportNotificationContent = (
  view: ApplicationRoute,
  files: DialFile[],
  t: (key: string, options?: Record<string, string | number>) => string,
  filePaths: string[] = [],
) => {
  switch (view) {
    case ApplicationRoute.Files: {
      const isExportSeveralFiles =
        files.length > 1 || (files.length === 1 && files[0].nodeType === DialFileNodeType.FOLDER);
      const title = isExportSeveralFiles
        ? t(FileManagerI18nKey.ExportSuccessTitle, { item: t(FileManagerI18nKey.Files) })
        : t(FileManagerI18nKey.ExportSuccessTitle, { item: t(FileManagerI18nKey.File) });
      const description = isExportSeveralFiles
        ? t(FileManagerI18nKey.ExportSuccessDescriptionForMany)
        : t(FileManagerI18nKey.ExportSuccessDescriptionForOne, { item: t(FileManagerI18nKey.File) });

      return { title, description };
    }
    case ApplicationRoute.Prompts: {
      const isExportSeveralPrompt =
        filePaths.length > 1 || (files.length === 1 && files[0].nodeType === DialFileNodeType.FOLDER);
      const title = isExportSeveralPrompt
        ? t(FileManagerI18nKey.ExportSuccessTitle, { item: t(FileManagerI18nKey.Prompts) })
        : t(FileManagerI18nKey.ExportSuccessTitle, { item: t(FileManagerI18nKey.Prompt) });
      const description = isExportSeveralPrompt
        ? t(FileManagerI18nKey.ExportSuccessDescriptionForMany)
        : t(FileManagerI18nKey.ExportSuccessDescriptionForOne, { item: t(FileManagerI18nKey.Prompt) });

      return { title, description };
    }
    case ApplicationRoute.AssetsApplications: {
      const isExportSeveralApps =
        filePaths.length > 1 || (files.length === 1 && files[0].nodeType === DialFileNodeType.FOLDER);
      const title = isExportSeveralApps
        ? t(FileManagerI18nKey.ExportSuccessTitle, { item: t(FileManagerI18nKey.Applications) })
        : t(FileManagerI18nKey.ExportSuccessTitle, { item: t(FileManagerI18nKey.Application) });
      const description = isExportSeveralApps
        ? t(FileManagerI18nKey.ExportSuccessDescriptionForMany)
        : t(FileManagerI18nKey.ExportSuccessDescriptionForOne, { item: t(FileManagerI18nKey.Application) });

      return { title, description };
    }
    case ApplicationRoute.AssetsToolsets: {
      const isExportSeveralToolsets =
        filePaths.length > 1 || (files.length === 1 && files[0].nodeType === DialFileNodeType.FOLDER);
      const title = isExportSeveralToolsets
        ? t(FileManagerI18nKey.ExportSuccessTitle, { item: t(FileManagerI18nKey.Toolsets) })
        : t(FileManagerI18nKey.ExportSuccessTitle, { item: t(FileManagerI18nKey.Toolset) });
      const description = isExportSeveralToolsets
        ? t(FileManagerI18nKey.ExportSuccessDescriptionForMany)
        : t(FileManagerI18nKey.ExportSuccessDescriptionForOne, { item: t(FileManagerI18nKey.Toolset) });

      return { title, description };
    }
    default:
      return {
        title: '',
        description: '',
      };
  }
};

/**
 * Lists failed imports grouped by Core's reason: a `reason:` header, then its paths one per line. Items
 * with no reason come last, under the generic import-error header.
 */
export const getImportErrorDescription = (
  failedResults: ImportResult[],
  t: (key: string, options?: Record<string, string | number>) => string,
): string => {
  const pathsByReason = new Map<string, string[]>();
  const pathsWithoutReason: string[] = [];

  failedResults.forEach(({ error, targetPath }) => {
    const reason = error?.trim();
    if (!reason) {
      pathsWithoutReason.push(targetPath);
      return;
    }
    pathsByReason.set(reason, [...(pathsByReason.get(reason) ?? []), targetPath]);
  });

  const groups = Array.from(pathsByReason, ([reason, paths]) => ({ header: reason, paths }));
  if (pathsWithoutReason.length > 0) {
    groups.push({ header: t(FileManagerI18nKey.ImportErrorDescription), paths: pathsWithoutReason });
  }

  return groups.map(({ header, paths }) => [`${header}:`, ...paths.map((path) => ` ${path}`)].join('\n')).join('\n');
};

export const getImportNotificationContent = (
  view: ApplicationRoute,
  importResults: { targetPath: string; status: string; error?: string; sourcePath?: string }[] | undefined,
  fileType: ImportFileType,
  destinationFolder: string,
  t: (key: string, options?: Record<string, string | number>) => string,
) => {
  const successfullyItems = importResults?.filter((result) => result.status === 'success') || [];
  const failedResults = importResults?.filter((result) => result.status === 'failure') || [];
  const failedItems = failedResults.map((result) => result.targetPath);
  const skippedItems =
    importResults?.filter((result) => result.status === 'skipped').map((result) => result.targetPath) || [];
  const isImportSeveralItems = successfullyItems.length > 1;

  switch (view) {
    case ApplicationRoute.Files: {
      const title = isImportSeveralItems
        ? t(FileManagerI18nKey.ImportSuccessTitle, { item: t(FileManagerI18nKey.Files) })
        : t(FileManagerI18nKey.ImportSuccessTitle, { item: t(FileManagerI18nKey.File) });
      let description = '';
      if (fileType === ImportFileType.ARCHIVE) {
        description = t(FileManagerI18nKey.ImportSuccessDescriptionForArchive, {
          item: t(FileManagerI18nKey.Files),
          path: destinationFolder,
        });
      } else {
        description = isImportSeveralItems
          ? t(FileManagerI18nKey.ImportSuccessDescriptionForMany, {
              count: successfullyItems.length,
              path: destinationFolder,
            })
          : t(FileManagerI18nKey.ImportSuccessDescriptionForOne, {
              item: t(FileManagerI18nKey.File),
              path: destinationFolder,
            });
      }

      const renamedItems = successfullyItems
        .filter((result) => result.sourcePath)
        .map((result) => `${result.sourcePath} -> ${result.targetPath}`);
      if (renamedItems.length) {
        description += `\n${t(FileManagerI18nKey.ImportRenamedDescription, { list: renamedItems.join(', ') })}`;
      }

      return {
        title: successfullyItems.length > 0 ? title : '',
        description: successfullyItems.length > 0 ? description : '',
        skippedTitle:
          skippedItems.length > 0
            ? t(FileManagerI18nKey.ImportSkippedTitle, {
                count: skippedItems.length,
                item: skippedItems.length > 1 ? t(FileManagerI18nKey.Files) : t(FileManagerI18nKey.File),
              })
            : '',
        skippedDescription:
          skippedItems.length > 0
            ? t(FileManagerI18nKey.ImportSkippedDescription, {
                item: skippedItems.length > 1 ? t(FileManagerI18nKey.Files) : t(FileManagerI18nKey.File),
                list: skippedItems.join(', '),
              })
            : '',
        errorTitle:
          failedItems.length > 0
            ? t(FileManagerI18nKey.ImportErrorTitle, {
                count: failedItems.length,
                item: failedItems.length > 1 ? t(FileManagerI18nKey.Files) : t(FileManagerI18nKey.File),
              })
            : '',
        errorDescription: failedItems.length > 0 ? getImportErrorDescription(failedResults, t) : '',
      };
    }
    case ApplicationRoute.Prompts: {
      const title = isImportSeveralItems
        ? t(FileManagerI18nKey.ImportSuccessTitle, { item: t(FileManagerI18nKey.Prompts) })
        : t(FileManagerI18nKey.ImportSuccessTitle, { item: t(FileManagerI18nKey.Prompt) });
      let description = '';
      if (fileType === ImportFileType.ARCHIVE) {
        description = t(FileManagerI18nKey.ImportSuccessDescriptionForArchive, {
          item: t(FileManagerI18nKey.Prompts),
          path: destinationFolder,
        });
      } else {
        description = isImportSeveralItems
          ? t(FileManagerI18nKey.ImportSuccessDescriptionForMany, {
              count: successfullyItems.length,
              path: destinationFolder,
            })
          : t(FileManagerI18nKey.ImportSuccessDescriptionForOne, {
              item: t(FileManagerI18nKey.Prompt),
              path: destinationFolder,
            });
      }

      return {
        title: successfullyItems.length > 0 ? title : '',
        description: successfullyItems.length > 0 ? description : '',
        skippedTitle:
          skippedItems.length > 0
            ? t(FileManagerI18nKey.ImportSkippedTitle, {
                count: skippedItems.length,
                item: skippedItems.length > 1 ? t(FileManagerI18nKey.Prompts) : t(FileManagerI18nKey.Prompt),
              })
            : '',
        skippedDescription:
          skippedItems.length > 0
            ? t(FileManagerI18nKey.ImportSkippedDescription, {
                item: skippedItems.length > 1 ? t(FileManagerI18nKey.Prompts) : t(FileManagerI18nKey.Prompt),
                list: skippedItems.join(', '),
              })
            : '',
        errorTitle:
          failedItems.length > 0
            ? t(FileManagerI18nKey.ImportErrorTitle, {
                count: failedItems.length,
                item: failedItems.length > 1 ? t(FileManagerI18nKey.Prompts) : t(FileManagerI18nKey.Prompt),
              })
            : '',
        errorDescription: failedItems.length > 0 ? getImportErrorDescription(failedResults, t) : '',
      };
    }
    case ApplicationRoute.AssetsApplications: {
      const title = isImportSeveralItems
        ? t(FileManagerI18nKey.ImportSuccessTitle, { item: t(FileManagerI18nKey.Applications) })
        : t(FileManagerI18nKey.ImportSuccessTitle, { item: t(FileManagerI18nKey.Application) });
      let description = '';
      if (fileType === ImportFileType.ARCHIVE) {
        description = t(FileManagerI18nKey.ImportSuccessDescriptionForArchive, {
          item: t(FileManagerI18nKey.Applications),
          path: destinationFolder,
        });
      } else {
        description = isImportSeveralItems
          ? t(FileManagerI18nKey.ImportSuccessDescriptionForMany, {
              count: successfullyItems.length,
              path: destinationFolder,
            })
          : t(FileManagerI18nKey.ImportSuccessDescriptionForOne, {
              item: t(FileManagerI18nKey.Application),
              path: destinationFolder,
            });
      }

      return {
        title: successfullyItems.length > 0 ? title : '',
        description: successfullyItems.length > 0 ? description : '',
        skippedTitle:
          skippedItems.length > 0
            ? t(FileManagerI18nKey.ImportSkippedTitle, {
                count: skippedItems.length,
                item: skippedItems.length > 1 ? t(FileManagerI18nKey.Applications) : t(FileManagerI18nKey.Application),
              })
            : '',
        skippedDescription:
          skippedItems.length > 0
            ? t(FileManagerI18nKey.ImportSkippedDescription, {
                item: skippedItems.length > 1 ? t(FileManagerI18nKey.Applications) : t(FileManagerI18nKey.Application),
                list: skippedItems.join(', '),
              })
            : '',
        errorTitle:
          failedItems.length > 0
            ? t(FileManagerI18nKey.ImportErrorTitle, {
                count: failedItems.length,
                item: failedItems.length > 1 ? t(FileManagerI18nKey.Applications) : t(FileManagerI18nKey.Application),
              })
            : '',
        errorDescription: failedItems.length > 0 ? getImportErrorDescription(failedResults, t) : '',
      };
    }
    case ApplicationRoute.AssetsToolsets: {
      const title = isImportSeveralItems
        ? t(FileManagerI18nKey.ImportSuccessTitle, { item: t(FileManagerI18nKey.Toolsets) })
        : t(FileManagerI18nKey.ImportSuccessTitle, { item: t(FileManagerI18nKey.Toolset) });
      let description = '';
      if (fileType === ImportFileType.ARCHIVE) {
        description = t(FileManagerI18nKey.ImportSuccessDescriptionForArchive, {
          item: t(FileManagerI18nKey.Toolsets),
          path: destinationFolder,
        });
      } else {
        description = isImportSeveralItems
          ? t(FileManagerI18nKey.ImportSuccessDescriptionForMany, {
              count: successfullyItems.length,
              path: destinationFolder,
            })
          : t(FileManagerI18nKey.ImportSuccessDescriptionForOne, {
              item: t(FileManagerI18nKey.Toolset),
              path: destinationFolder,
            });
      }

      return {
        title: successfullyItems.length > 0 ? title : '',
        description: successfullyItems.length > 0 ? description : '',
        skippedTitle:
          skippedItems.length > 0
            ? t(FileManagerI18nKey.ImportSkippedTitle, {
                count: skippedItems.length,
                item: skippedItems.length > 1 ? t(FileManagerI18nKey.Toolsets) : t(FileManagerI18nKey.Toolset),
              })
            : '',
        skippedDescription:
          skippedItems.length > 0
            ? t(FileManagerI18nKey.ImportSkippedDescription, {
                item: skippedItems.length > 1 ? t(FileManagerI18nKey.Toolsets) : t(FileManagerI18nKey.Toolset),
                list: skippedItems.join(', '),
              })
            : '',
        errorTitle:
          failedItems.length > 0
            ? t(FileManagerI18nKey.ImportErrorTitle, {
                count: failedItems.length,
                item: failedItems.length > 1 ? t(FileManagerI18nKey.Toolsets) : t(FileManagerI18nKey.Toolset),
              })
            : '',
        errorDescription: failedItems.length > 0 ? getImportErrorDescription(failedResults, t) : '',
      };
    }
    default:
      return {
        title: '',
        description: '',
        errorTitle: '',
        errorDescription: '',
        skippedTitle: '',
        skippedDescription: '',
      };
  }
};
