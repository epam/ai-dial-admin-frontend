import { ColDef } from 'ag-grid-community';
import { Asset } from '@/src/models/dial/deployment-asset';
import FormattedValueCellRenderer from '@/src/components/Grid/CellRenderers/FormattedValueCellRenderer';
import { FileManagerColumnKey, DialFile, NAME_COLUMN, SIZE_COLUMN } from '@epam/ai-dial-react-file-manager';
import { ApplicationRoute } from '@/src/types/routes';
import { FileManagerI18nKey } from '@/src/constants/i18n';
import { DialFileNodeType } from '@/src/models/dial/file';
import { isPlatformBucketRow } from '@/src/utils/files/root-folder';

type ColumnFactoryArgs = [Intl.LocalesArgument, Intl.DateTimeFormatOptions | undefined, boolean];

/**
 * The file manager's `NAME_COLUMN`/`SIZE_COLUMN` are curried factories that its own column hook resolves
 * with the locale and layout, so a plain `{ ...column }` spread turns them into an empty column.
 * Wraps a factory instead of spreading it.
 */
export const withoutFilters = (column: unknown): ColDef | ((...args: ColumnFactoryArgs) => ColDef) => {
  const noFilters = { filter: false, floatingFilter: false };
  if (typeof column === 'function') {
    return (...args: ColumnFactoryArgs) => ({
      ...(column as (...a: ColumnFactoryArgs) => ColDef)(...args),
      ...noFilters,
    });
  }
  return { ...(column as ColDef), ...noFilters };
};

export const getGridColumns = (view: ApplicationRoute, hasFoldersToDelete: boolean, itemsToDelete?: DialFile[]) => {
  const GRID_NAME_COLUMN = {
    colId: FileManagerColumnKey.Name,
    field: 'name',
    headerName: 'Name',
    flex: 3,
    minWidth: 200,
  };

  const AUTHOR_COLUMN = {
    colId: FileManagerColumnKey.Author,
    field: 'author',
    headerName: 'Author',
    flex: 1,
    minWidth: 120,
  };

  const VERSION_COLUMN = {
    colId: FileManagerColumnKey.Version,
    field: 'version',
    headerName: 'Version',
    width: 110,
    suppressSizeToFit: true,
    cellRenderer: FormattedValueCellRenderer,
  };

  switch (view) {
    // A platform-bucket application/toolset row has no version — showing Name+Version here would
    // repeat the same "no version" gap the delete-notification fix addresses, so this shows
    // Name+Author instead, matching the flat column set the row's own list view already uses.
    case ApplicationRoute.AssetsApplications:
    case ApplicationRoute.AssetsToolsets: {
      const firstItemToDelete = itemsToDelete?.[0] as { bucket?: string; folderId?: string } | undefined;
      const isPlatformBucketDelete =
        !hasFoldersToDelete && isPlatformBucketRow(firstItemToDelete?.bucket, firstItemToDelete?.folderId);
      if (isPlatformBucketDelete) {
        return [GRID_NAME_COLUMN, AUTHOR_COLUMN];
      }
      return hasFoldersToDelete ? [NAME_COLUMN('Display name'), VERSION_COLUMN] : [GRID_NAME_COLUMN, VERSION_COLUMN];
    }
    case ApplicationRoute.Prompts:
    case ApplicationRoute.Conversations:
      // Versionless rows — a single stored resource each, so no version tags column.
      return hasFoldersToDelete ? [NAME_COLUMN('Display name')] : [GRID_NAME_COLUMN];
    case ApplicationRoute.Files:
      return hasFoldersToDelete
        ? [NAME_COLUMN('Display name'), SIZE_COLUMN('Size')]
        : [GRID_NAME_COLUMN, SIZE_COLUMN('Size')];
    default:
      return [GRID_NAME_COLUMN];
  }
};

export const getDeleteModalTitle = (
  view: ApplicationRoute,
  t: (key: string, options?: Record<string, string | number>) => string,
  itemsCount: number,
  hasFoldersToDelete: boolean,
) => {
  if (hasFoldersToDelete) {
    return t(FileManagerI18nKey.DeleteItemsAndFoldersModalTitle);
  }

  switch (view) {
    case ApplicationRoute.Prompts:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Prompts) : t(FileManagerI18nKey.Prompt),
      });
    case ApplicationRoute.AssetsApplications:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Applications) : t(FileManagerI18nKey.Application),
      });
    case ApplicationRoute.AssetsToolsets:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Toolsets) : t(FileManagerI18nKey.Toolset),
      });
    case ApplicationRoute.Files:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Files) : t(FileManagerI18nKey.File),
      });
    case ApplicationRoute.Conversations:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Conversations) : t(FileManagerI18nKey.Conversation),
      });
    case ApplicationRoute.PlatformModels:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Models) : t(FileManagerI18nKey.Model),
      });
    case ApplicationRoute.PlatformAppRunners:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.AppRunners) : t(FileManagerI18nKey.AppRunner),
      });
    case ApplicationRoute.PlatformCatalogSchemas:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.CatalogSchemas) : t(FileManagerI18nKey.CatalogSchema),
      });
    case ApplicationRoute.PlatformInterceptors:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Interceptors) : t(FileManagerI18nKey.Interceptor),
      });
    case ApplicationRoute.PlatformTranslators:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Translators) : t(FileManagerI18nKey.Translator),
      });
    case ApplicationRoute.PlatformPlugins:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Plugins) : t(FileManagerI18nKey.Plugin),
      });
    case ApplicationRoute.AssetsAliases:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Aliases) : t(FileManagerI18nKey.Alias),
      });
    case ApplicationRoute.PlatformRouters:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Routers) : t(FileManagerI18nKey.Router),
      });
    case ApplicationRoute.PlatformRoutes:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Routes) : t(FileManagerI18nKey.Route),
      });
    case ApplicationRoute.PlatformRoles:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Roles) : t(FileManagerI18nKey.Role),
      });
    case ApplicationRoute.PlatformKeys:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Keys) : t(FileManagerI18nKey.Key),
      });
    case ApplicationRoute.PlatformPolicyAssignments:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.PolicyAssignments) : t(FileManagerI18nKey.PolicyAssignment),
      });
    case ApplicationRoute.PlatformInferencePackages:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.InferencePackages) : t(FileManagerI18nKey.InferencePackage),
      });
    case ApplicationRoute.Skills:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Skills) : t(FileManagerI18nKey.Skill),
      });
    case ApplicationRoute.Projects:
      return t(FileManagerI18nKey.DeleteItemsModalTitle, {
        items: itemsCount > 1 ? t(FileManagerI18nKey.Projects) : t(FileManagerI18nKey.Project),
      });
  }
};

export const getDeleteModalDescription = (
  view: ApplicationRoute,
  t: (key: string, options?: Record<string, string | number>) => string,
  itemsCount: number,
  hasFoldersToDelete: boolean,
) => {
  switch (view) {
    case ApplicationRoute.Prompts:
      return hasFoldersToDelete
        ? t(FileManagerI18nKey.DeleteItemsAndFoldersModalDescription, {
            items: t(FileManagerI18nKey.Prompts).toLowerCase(),
          })
        : t(FileManagerI18nKey.DeleteItemsModalDescription, {
            items: (itemsCount > 1 ? t(FileManagerI18nKey.Prompts) : t(FileManagerI18nKey.Prompt)).toLowerCase(),
          });
    case ApplicationRoute.AssetsApplications:
      return hasFoldersToDelete
        ? t(FileManagerI18nKey.DeleteItemsAndFoldersModalDescription, {
            items: t(FileManagerI18nKey.Applications).toLowerCase(),
          })
        : t(FileManagerI18nKey.DeleteItemsModalDescription, {
            items: (itemsCount > 1
              ? t(FileManagerI18nKey.Applications)
              : t(FileManagerI18nKey.Application)
            ).toLowerCase(),
          });
    case ApplicationRoute.AssetsToolsets:
      return hasFoldersToDelete
        ? t(FileManagerI18nKey.DeleteItemsAndFoldersModalDescription, {
            items: t(FileManagerI18nKey.Toolsets).toLowerCase(),
          })
        : t(FileManagerI18nKey.DeleteItemsModalDescription, {
            items: (itemsCount > 1 ? t(FileManagerI18nKey.Toolsets) : t(FileManagerI18nKey.Toolset)).toLowerCase(),
          });
    case ApplicationRoute.Files:
      return hasFoldersToDelete
        ? t(FileManagerI18nKey.DeleteItemsAndFoldersModalDescription, {
            items: t(FileManagerI18nKey.Files).toLowerCase(),
          })
        : t(FileManagerI18nKey.DeleteItemsModalDescription, {
            items: (itemsCount > 1 ? t(FileManagerI18nKey.Files) : t(FileManagerI18nKey.File)).toLowerCase(),
          });
    case ApplicationRoute.Conversations:
      return hasFoldersToDelete
        ? t(FileManagerI18nKey.DeleteItemsAndFoldersModalDescription, {
            items: t(FileManagerI18nKey.Conversations).toLowerCase(),
          })
        : t(FileManagerI18nKey.DeleteItemsModalDescription, {
            items: (itemsCount > 1
              ? t(FileManagerI18nKey.Conversations)
              : t(FileManagerI18nKey.Conversation)
            ).toLowerCase(),
          });
    case ApplicationRoute.PlatformModels:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1 ? t(FileManagerI18nKey.Models) : t(FileManagerI18nKey.Model)).toLowerCase(),
      });
    case ApplicationRoute.PlatformAppRunners:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1 ? t(FileManagerI18nKey.AppRunners) : t(FileManagerI18nKey.AppRunner)).toLowerCase(),
      });
    case ApplicationRoute.PlatformCatalogSchemas:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1
          ? t(FileManagerI18nKey.CatalogSchemas)
          : t(FileManagerI18nKey.CatalogSchema)
        ).toLowerCase(),
      });
    case ApplicationRoute.PlatformInterceptors:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1 ? t(FileManagerI18nKey.Interceptors) : t(FileManagerI18nKey.Interceptor)).toLowerCase(),
      });
    case ApplicationRoute.PlatformTranslators:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1 ? t(FileManagerI18nKey.Translators) : t(FileManagerI18nKey.Translator)).toLowerCase(),
      });
    case ApplicationRoute.PlatformPlugins:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1 ? t(FileManagerI18nKey.Plugins) : t(FileManagerI18nKey.Plugin)).toLowerCase(),
      });
    case ApplicationRoute.AssetsAliases:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1 ? t(FileManagerI18nKey.Aliases) : t(FileManagerI18nKey.Alias)).toLowerCase(),
      });
    case ApplicationRoute.PlatformRouters:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1 ? t(FileManagerI18nKey.Routers) : t(FileManagerI18nKey.Router)).toLowerCase(),
      });
    case ApplicationRoute.PlatformRoutes:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1 ? t(FileManagerI18nKey.Routes) : t(FileManagerI18nKey.Route)).toLowerCase(),
      });
    case ApplicationRoute.PlatformRoles:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1 ? t(FileManagerI18nKey.Roles) : t(FileManagerI18nKey.Role)).toLowerCase(),
      });
    case ApplicationRoute.PlatformKeys:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1 ? t(FileManagerI18nKey.Keys) : t(FileManagerI18nKey.Key)).toLowerCase(),
      });
    case ApplicationRoute.PlatformPolicyAssignments:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1
          ? t(FileManagerI18nKey.PolicyAssignments)
          : t(FileManagerI18nKey.PolicyAssignment)
        ).toLowerCase(),
      });
    case ApplicationRoute.PlatformInferencePackages:
      return t(FileManagerI18nKey.DeleteItemsModalDescription, {
        items: (itemsCount > 1
          ? t(FileManagerI18nKey.InferencePackages)
          : t(FileManagerI18nKey.InferencePackage)
        ).toLowerCase(),
      });
    case ApplicationRoute.Projects:
      return hasFoldersToDelete
        ? t(FileManagerI18nKey.DeleteItemsAndFoldersModalDescription, {
            items: t(FileManagerI18nKey.Projects).toLowerCase(),
          })
        : t(FileManagerI18nKey.DeleteItemsModalDescription, {
            items: (itemsCount > 1 ? t(FileManagerI18nKey.Projects) : t(FileManagerI18nKey.Project)).toLowerCase(),
          });
    case ApplicationRoute.Skills:
      return hasFoldersToDelete
        ? t(FileManagerI18nKey.DeleteItemsAndFoldersModalDescription, {
            items: t(FileManagerI18nKey.Skills).toLowerCase(),
          })
        : t(FileManagerI18nKey.DeleteItemsModalDescription, {
            items: (itemsCount > 1 ? t(FileManagerI18nKey.Skills) : t(FileManagerI18nKey.Skill)).toLowerCase(),
          });
  }
};

export const normalizePath = (path: string) => {
  return path.endsWith('/') ? path : `${path}/`;
};

const getRelativePath = (originalPath: string, basePath: string) => {
  const normalized = originalPath.replace(basePath, '');
  return normalized;
};

const findOriginalItem = (items: DialFile[] | undefined, target: DialFile): DialFile | undefined => {
  if (!items) {
    return undefined;
  }

  for (const item of items) {
    if (item.path === target.path) {
      return item;
    }

    const nested = findOriginalItem(item.items, target);
    if (nested) {
      return nested;
    }
  }

  return undefined;
};

const createPathMappingForItem = (
  item: DialFile,
  originalPath: string,
  transformedItem: DialFile,
  mapping: Map<string, string>,
): void => {
  mapping.set(transformedItem.path, originalPath);

  if (item.items && transformedItem.items && item.items.length === transformedItem.items.length) {
    item.items.forEach((originalChild, index) => {
      const transformedChild = transformedItem.items![index];
      createPathMappingForItem(originalChild, originalChild.path, transformedChild, mapping);
    });
  }
};

const updatePathsInItem = (item: DialFile, originalItemPath: string, newParentPath: string): DialFile => {
  const relativePathPart = getRelativePath(item.path, originalItemPath);
  const newPath = `${newParentPath}${relativePathPart}`;

  return {
    ...item,
    path: newPath,
    parentPath: newParentPath,
    items: item.items?.map((child) => updatePathsInItem(child, normalizePath(item.path), normalizePath(newPath))),
  };
};

export const generateTreeForDeletingItems = (
  items: Asset[],
  itemsToDelete: DialFile[],
  rootItemName: string,
): { treeItems: DialFile[]; pathMapping: Map<string, string> } => {
  const ROOT_PATH = `${rootItemName}/`;
  const pathMapping = new Map<string, string>();

  const rootItems = itemsToDelete.map((item) => {
    const originalItem = findOriginalItem(items as DialFile[], item) || item;
    const originalPath = originalItem.path;

    if (originalItem.nodeType === DialFileNodeType.FOLDER) {
      const folderName = originalItem.path.split('/').filter(Boolean).pop() || item.name || 'folder';
      const newFolderPath = `${ROOT_PATH}${folderName}/`;
      const updatedItem = updatePathsInItem(originalItem, normalizePath(originalItem.path), newFolderPath);

      createPathMappingForItem(originalItem, originalPath, updatedItem, pathMapping);

      return updatedItem;
    } else {
      const fileName = originalItem.path.split('/').pop() || originalItem.name || 'file';
      const newPath = `${ROOT_PATH}${fileName}`;
      pathMapping.set(newPath, originalItem.path);

      return {
        ...originalItem,
        path: newPath,
        parentPath: ROOT_PATH,
      };
    }
  });

  return {
    treeItems: [
      {
        id: 'root',
        name: rootItemName,
        path: ROOT_PATH,
        nodeType: DialFileNodeType.FOLDER,
        folderId: 'ItemsToDelete',
        items: rootItems,
      },
    ] as DialFile[],
    pathMapping,
  };
};
