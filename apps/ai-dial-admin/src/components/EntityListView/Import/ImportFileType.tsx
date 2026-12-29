import { Dispatch, FC, SetStateAction, useMemo } from 'react';

import {
  DialItemType,
  ErrorText,
  FileIcon,
  Label,
  RadioGroup,
  Switch,
  RadioButtonWithContent,
  RadioGroupOrientation,
} from '@epam/ai-dial-ui-kit';

import FileUploadField from '@/src/components/Common/FileUploadField/FileUploadField';
import { toRadioItems } from '@/src/utils/radio-items';

import { BasicI18nKey, ButtonsI18nKey, ImportI18nKey } from '@/src/constants/i18n';
import { APPLICATION_ZIP_TYPES_STR } from '@/src/constants/request-headers';
import { useI18n } from '@/src/locales/client';
import { ImportFileType } from '@/src/types/import';
import { ApplicationRoute } from '@/src/types/routes';
import { getIgnorePathTitles } from '@/src/utils/import/get-ignore-path-title';
import { getImportSizeLimits } from '@/src/utils/import/get-import-size-limits';
import { isAssetView } from '@/src/utils/is-view';

interface Props {
  files: File[];
  route?: ApplicationRoute;
  fileType: string;
  fileTypes: RadioButtonWithContent[];
  maxFilesCount?: number;
  totalFileSizeExceeded?: boolean;
  isFileSizeExceeded?: boolean;
  isFileCountExceeded?: boolean;
  ignorePaths?: boolean;
  setIgnorePaths?: Dispatch<SetStateAction<boolean>>;
  onChangeFile: (files: File[]) => void;
  onChangeFileType: (type: string) => void;
  isInvalid?: (file: File) => boolean;
}

const ImportFileTypeSelector: FC<Props> = ({
  files,
  onChangeFile,
  fileTypes,
  fileType,
  onChangeFileType,
  isInvalid,
  maxFilesCount,
  isFileSizeExceeded,
  isFileCountExceeded,
  ignorePaths,
  setIgnorePaths,
  route,
}) => {
  const t = useI18n();
  const { maxFileSizeMb, maxMultiFilesSizeMb } = getImportSizeLimits(route);
  const countError = t(ImportI18nKey.JsonDescription);
  const sizeError = t(
    fileType === ImportFileType.ARCHIVE
      ? ImportI18nKey.ArchiveSizeErrorDescription
      : ImportI18nKey.FileSizeErrorDescription,
    { size: maxFileSizeMb },
  );
  const countLimitError = isFileCountExceeded ? countError : undefined;
  const preselectedError = isFileSizeExceeded ? sizeError : countLimitError;

  const ignorePathsTitle = useMemo(() => {
    return route ? getIgnorePathTitles(route, t) : '';
  }, [t, route]);

  const getFileIcon = (name: string) => {
    return <FileIcon type={DialItemType.File} name={name} decorative />;
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-col gap-4 mt-6">
        <RadioGroup
          labelProps={{ label: t(ImportI18nKey.FileType) }}
          orientation={RadioGroupOrientation.Column}
          items={toRadioItems(fileTypes)}
          value={fileType}
          id="file-type"
          onChange={onChangeFileType}
        />

        {isAssetView(route) && (
          <div className="flex flex-col gap-y-1">
            <Label label={ignorePathsTitle} htmlFor="ignorePaths" />
            <Switch
              isOn={ignorePaths}
              labelProps={{ label: t(ImportI18nKey.PathsIgnore) }}
              id="ignorePaths"
              onChange={setIgnorePaths}
            />
          </div>
        )}
      </div>
      <div className="mt-6 flex-1 min-h-0">
        {fileType === ImportFileType.ARCHIVE && (
          <FileUploadField
            elementId="importArchive"
            files={files?.[0] ? [files[0]] : []}
            fieldTitle={t(ImportI18nKey.File)}
            emptyTextFirstLine={t(ImportI18nKey.DropAnyFile)}
            emptyTextSecondLine={t(BasicI18nKey.Or)}
            emptyButtonLabel={t(ButtonsI18nKey.Browse)}
            maxFilesCount={1}
            multiple={false}
            iconBeforeInput={
              <FileIcon type={DialItemType.File} name="file.zip" decorative className="text-secondary" />
            }
            fileFormatError={t(ImportI18nKey.ArchiveFileFormatError)}
            fileCountError={t(ImportI18nKey.ArchiveDescription)}
            acceptTypes={APPLICATION_ZIP_TYPES_STR}
            onChange={onChangeFile}
            fileSizeError={t(ImportI18nKey.ArchiveSizeErrorDescription, { size: maxFileSizeMb })}
            maxFileSize={maxFileSizeMb}
            deleteAllButtonLabel={t(ButtonsI18nKey.DeleteAll)}
            addButtonLabel={t(ButtonsI18nKey.Add)}
          />
        )}
        {fileType === ImportFileType.JSON && (
          <FileUploadField
            elementId="importJSON"
            fieldTitle={t(ImportI18nKey.Files)}
            emptyTextFirstLine={t(ImportI18nKey.DropFiles)}
            emptyTextSecondLine={t(BasicI18nKey.Or)}
            emptyButtonLabel={t(ButtonsI18nKey.Browse)}
            files={files}
            iconBeforeInput={
              <FileIcon type={DialItemType.File} name="file.json" decorative className="text-secondary" />
            }
            acceptTypes="application/json"
            fileFormatError={t(ImportI18nKey.JsonFileFormatError)}
            fileCountError={countError}
            isInvalid={isInvalid}
            errorText={t(ImportI18nKey.PromptError)}
            maxFileSize={maxFileSizeMb}
            maxMultiFilesSize={maxMultiFilesSizeMb}
            fileSizeError={t(ImportI18nKey.FileSizeErrorDescription, { size: maxFileSizeMb })}
            multiFilesSizeError={t(ImportI18nKey.TotalFileSizeErrorDescription, { size: maxMultiFilesSizeMb })}
            onChange={onChangeFile}
            maxFilesCount={maxFilesCount}
            deleteAllButtonLabel={t(ButtonsI18nKey.DeleteAll)}
            addButtonLabel={t(ButtonsI18nKey.Add)}
          />
        )}
        {fileType === ImportFileType.FILES && (
          <FileUploadField
            elementId="importFiles"
            fieldTitle={t(ImportI18nKey.Files)}
            emptyTextFirstLine={t(ImportI18nKey.DropAnyFile)}
            emptyTextSecondLine={t(BasicI18nKey.Or)}
            emptyButtonLabel={t(ButtonsI18nKey.Browse)}
            files={files}
            acceptTypes="/"
            fileFormatError={t(ImportI18nKey.FileErrorType)}
            fileCountError={countError}
            onChange={onChangeFile}
            isInvalid={isInvalid}
            errorText={route === ApplicationRoute.Files ? t(ImportI18nKey.InvalidFileName) : undefined}
            dynamicIcon={getFileIcon}
            maxFilesCount={maxFilesCount}
            multiFilesSizeError={t(ImportI18nKey.TotalFileSizeErrorDescription, { size: maxMultiFilesSizeMb })}
            maxMultiFilesSize={maxMultiFilesSizeMb}
            deleteAllButtonLabel={t(ButtonsI18nKey.DeleteAll)}
            addButtonLabel={t(ButtonsI18nKey.Add)}
          />
        )}
        {preselectedError && (
          <div role="alert">
            <ErrorText text={preselectedError} />
          </div>
        )}
      </div>
    </div>
  );
};

export default ImportFileTypeSelector;
