import { ReactNode } from 'react';

import { DialFile, DialUploadFileItem, GridOptions, GridSelectionMode } from '@epam/ai-dial-react-file-manager';
import { ColDef, ITextFilterParams } from 'ag-grid-community';

import { bulkActionLabels } from '@/src/components/Assets/constants';
import { getGridActionLabels, getToolbarOptionLabels, getTreeActionLabels } from '@/src/components/Assets/utils';
import { baseColumnComparator } from '@/src/components/Grid/comparators/base-column-comparator';
import { ASSETS_ROW_HEIGHT, ICON_ROW_HEIGHT } from '@/src/components/Grid/constants';
import FloatingFilter from '@/src/components/Grid/FloatingFilter/FloatingFilter';
import { ROOT_FOLDER, TEMP_FOLDER } from '@/src/constants/file';
import { ButtonsI18nKey, FileManagerI18nKey } from '@/src/constants/i18n';
import { ApplicationRoute } from '@/src/types/routes';
import { SCHEMA_ID_NAMED_VIEWS } from '@/src/utils/core-schemas/constants';
import {
  CONTROL_CHARS_ONLY_REGEXP,
  CREATE_FOLDER_FORBIDDEN_CHARS,
  FILE_MANAGER_GRID_CLASS,
  FILE_NAME_MAX_LENGTH,
} from './constants';
import { FORBIDDEN_NAME_SYMBOLS } from '@/src/constants/validation';
import { isCatalogView } from '@/src/utils/is-view';
import { isValidFolderName } from '@/src/utils/files/file-name';

export const findFolderByPath = (items: DialFile[], targetPath: string): DialFile | undefined => {
  for (const item of items) {
    if (item.path === targetPath) {
      return item;
    }
    if (item.items?.length) {
      const found = findFolderByPath(item.items, targetPath);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
};

export const getValidationMessages = (t: (key: string) => string, view?: ApplicationRoute) => {
  return {
    emptyName: t(FileManagerI18nKey.EnterFolderName),
    duplicateName: t(FileManagerI18nKey.NameExists),
    hiddenItemWarning: `${view === ApplicationRoute.Files ? 'warning__' : ''}${t(FileManagerI18nKey.CreateFolderValidateFirstSymbol)}`,
  };
};

export const createEmptyFile = () => {
  const fileType = 'text/plain';

  const emptyFile = new File(['1'], TEMP_FOLDER, {
    type: fileType,
  });
  return { emptyFile, fileName: TEMP_FOLDER, fileType };
};

export const getEmptyFile = () => {
  const { emptyFile, fileName } = createEmptyFile();

  const uploadFileItem: DialUploadFileItem = {
    fileContent: emptyFile,
    name: fileName,
  };

  return uploadFileItem;
};

export const isItemNameValid = (name: string): boolean => {
  return !FORBIDDEN_NAME_SYMBOLS.some((symbol) => name.includes(symbol));
};

/**
 * Only control characters are genuinely invalid in a schema `$id`; the CRUD calls address the
 * separately-held encoded `path`, not this name.
 */
export const getForbiddenSymbolsRegExp = (view: ApplicationRoute): RegExp | undefined =>
  SCHEMA_ID_NAMED_VIEWS.includes(view) || view === ApplicationRoute.Files ? CONTROL_CHARS_ONLY_REGEXP : undefined;

/** Opening a row navigates by encoded `path`, so a URI-shaped schema name is safe to open. */
export const isItemOpenable = (view: ApplicationRoute, name: string): boolean =>
  view === ApplicationRoute.Files || SCHEMA_ID_NAMED_VIEWS.includes(view) || isItemNameValid(name);

export const validateCreateFolder = (
  name: string,
  t: (key: string, options?: Record<string, string | number>) => string,
  view?: ApplicationRoute,
): string | null => {
  if (view === ApplicationRoute.Files) {
    if (!isValidFolderName(name)) {
      return t(FileManagerI18nKey.CreateFolderValidate);
    }
    return null;
  }
  if (CREATE_FOLDER_FORBIDDEN_CHARS.test(name)) {
    return t(FileManagerI18nKey.CreateFolderValidate);
  } else if (name.startsWith('.')) {
    return t(FileManagerI18nKey.CreateFolderValidateFirstSymbol);
  } else if (name.length > FILE_NAME_MAX_LENGTH) {
    return t(FileManagerI18nKey.CreateFolderValidateNameLength, { length: FILE_NAME_MAX_LENGTH });
  }

  return null;
};

const getActionLabels = (actionLabels: { key: string; label: string }[], t: (key: string) => string) => {
  return actionLabels.reduce((acc: { [key: string]: string }, item) => {
    acc[item.key] = t(item.label);
    return acc;
  }, {});
};

const getActionLabelsWithIcon = (
  actionLabels: { key: string; label: string; icon: ReactNode }[],
  t: (key: string) => string,
) => {
  return actionLabels.reduce((acc: { [key: string]: { label?: ReactNode; icon?: ReactNode } }, item) => {
    acc[item.key] = { label: t(item.label), icon: item.icon };
    return acc;
  }, {});
};

const getSelectionMode = (isReadOnlyAdmin: boolean, isSingleSelection?: boolean): GridSelectionMode | undefined => {
  if (isReadOnlyAdmin) {
    return void 0;
  }

  return isSingleSelection ? GridSelectionMode.SINGLE : GridSelectionMode.MULTIPLE;
};

export const getGridOptions = (
  view: ApplicationRoute,
  isReadOnlyAdmin: boolean,
  columnDefs: ColDef[],
  t: (key: string) => string,
  isSingleSelection?: boolean,
  isListing = false,
) =>
  ({
    alternateOddRowColors: false,
    columnDefs,
    containerClassName: FILE_MANAGER_GRID_CLASS,
    selectionMode: getSelectionMode(isReadOnlyAdmin, isSingleSelection),
    actionLabels: getActionLabels(getGridActionLabels(view, isReadOnlyAdmin), t),
    additionalGridOptions: {
      rowHeight: isListing || isCatalogView(view) ? ICON_ROW_HEIGHT : ASSETS_ROW_HEIGHT,
      defaultColDef: {
        minWidth: 150,
        floatingFilter: true,
        floatingFilterComponent: FloatingFilter,
        resizable: true,
        flex: 1,
        filter: 'agTextColumnFilter',
        filterParams: {
          filterPlaceholder: 'Enter value',
          buttons: ['reset'],
        } as ITextFilterParams,
        comparator: baseColumnComparator.bind(this),
      },
    },
  }) as GridOptions;

export const getTreeOptions = (
  isReadOnlyAdmin: boolean,
  isFetchingFiles: boolean,
  loadedPaths: Set<string>,
  expandedPaths: Set<string>,
  view: ApplicationRoute,
  setExpanded: (paths: Set<string>) => void,
  t: (key: string) => string,
  // The library draws a default "Folder Tree" title unless the header is empty; a page that already shows its
  // own title (the tabbed Applications/Toolsets listing) passes none.
  header = '',
) => {
  return {
    collapsed: false,
    hideRootsIcon: true,
    expandedPaths: expandedPaths,
    loadedPaths,
    loadingPaths: isFetchingFiles ? new Set<string>([ROOT_FOLDER]) : new Set<string>(),
    actionLabels: getActionLabels(getTreeActionLabels(isReadOnlyAdmin, view), t),
    onExpandedPathsChange: setExpanded,
    header,
  };
};

export const isHiddenFilesToggleSupported = (route: ApplicationRoute) => route === ApplicationRoute.Files;

export const getToolbarOptions = (route: ApplicationRoute, isReadOnlyAdmin: boolean, t: (key: string) => string) => ({
  showHiddenFilesToggle: isHiddenFilesToggleSupported(route),
  showHiddenFilesLabel: t(FileManagerI18nKey.ShowHiddenFiles),
  hideHiddenFilesLabel: t(FileManagerI18nKey.HideHiddenFiles),
  newActions: getActionLabelsWithIcon(getToolbarOptionLabels(route, isReadOnlyAdmin), t),
  newButtonLabel: route === ApplicationRoute.Files ? t(ButtonsI18nKey.Add) : t(ButtonsI18nKey.Create),
});

export const getBulkActionsToolbarOptions = (view: ApplicationRoute, t: (key: string) => string) => {
  const isFlatBulkView =
    view === ApplicationRoute.Conversations || view === ApplicationRoute.Skills || view === ApplicationRoute.Projects;

  const actionLabels = isFlatBulkView
    ? bulkActionLabels.filter(
        (action) => action.key === 'delete' || (view === ApplicationRoute.Skills && action.key === 'copy'),
      )
    : bulkActionLabels;

  return {
    getSelectionLabel: () => t(FileManagerI18nKey.SelectedItems),
    actionLabels: getActionLabels(actionLabels, t),
  };
};
