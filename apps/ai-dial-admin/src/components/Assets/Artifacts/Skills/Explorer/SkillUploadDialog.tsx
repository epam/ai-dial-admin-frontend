'use client';

import { FC, useEffect, useId } from 'react';

import { CaptionText, ErrorText, FileDropzone, FileName, Popup, PopupSize, RadioGroup } from '@epam/ai-dial-ui-kit';

import RemoveButton from '@/src/components/Common/RemoveButton/RemoveButton';
import { getFormPopupButtons } from '@/src/components/Common/FormPopup/utils';
import { formatBytes } from '@/src/utils/analytics/session-formatting';
import { ButtonsI18nKey, ImportI18nKey, SkillExplorerI18nKey } from '@/src/constants/i18n';
import { useI18n } from '@/src/locales/client';
import { SKILL_UPLOAD_MAX_FILE_BYTES } from './constants';
import { ConflictResolution, StagedFile, UploadCandidate, UploadError } from './models';
import { useSkillUploadCandidates } from './use-skill-upload-candidates';

interface Props {
  isOpen: boolean;
  /** Folder the files are added to; `''` is the bundle root. */
  targetFolder: string;
  /** Files to list as soon as the popup opens, e.g. ones dropped on the explorer or picked from DIAL files. */
  initialFiles?: File[];
  initialEntries?: StagedFile[];
  /** Paths already in the tree, saved and staged. */
  filePaths: string[];
  onClose: () => void;
  /** Receives the listed files once the user confirms; the caller stages them. */
  onCommit: (candidates: UploadCandidate[]) => void;
}

/**
 * The popup that collects files to add to the skill: a drop zone, one row per file with its size and any problem,
 * and — when a file's path is already taken — a step asking whether to replace the existing file or keep both.
 * Nothing is staged until the user confirms.
 */
const MAX_FILE_SIZE_MB = SKILL_UPLOAD_MAX_FILE_BYTES / (1024 * 1024);

const SkillUploadDialog: FC<Props> = ({
  isOpen,
  targetFolder,
  initialFiles,
  initialEntries,
  filePaths,
  onClose,
  onCommit,
}) => {
  const t = useI18n();
  const rowErrorIdPrefix = useId();
  const {
    candidates,
    errors,
    pendingConflict,
    resolution,
    setResolution,
    addFiles,
    reset,
    removeCandidate,
    resolveConflict,
  } = useSkillUploadCandidates({ targetFolder, filePaths });

  // Starts a fresh list each time the popup opens, with whatever it was opened with.
  useEffect(() => {
    if (isOpen) {
      reset(initialFiles, initialEntries);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- read once per open, not on every identity change
  }, [isOpen]);

  const errorMessages: Record<UploadError, string> = {
    [UploadError.InvalidName]: t(SkillExplorerI18nKey.UploadErrorInvalidName),
    [UploadError.NameTooLong]: t(SkillExplorerI18nKey.UploadErrorNameTooLong),
    [UploadError.Manifest]: t(SkillExplorerI18nKey.UploadErrorManifest),
    [UploadError.DuplicateInBatch]: t(SkillExplorerI18nKey.UploadErrorDuplicate),
    [UploadError.TooLarge]: t(ImportI18nKey.FileSizeErrorDescription, { size: MAX_FILE_SIZE_MB }),
  };

  if (pendingConflict) {
    const title = t(SkillExplorerI18nKey.ConflictTitle);
    return (
      <Popup
        header={title}
        portalId="skillExplorerUploadConflict"
        open={isOpen}
        onClose={() => resolveConflict(null)}
        size={PopupSize.Sm}
        mainButtons={getFormPopupButtons({
          cancelLabel: t(ButtonsI18nKey.Cancel),
          submitLabel: t(ButtonsI18nKey.Confirm),
          onCancel: () => resolveConflict(null),
          onSubmit: () => resolveConflict(resolution),
        })}
      >
        <div className="flex flex-col gap-4 px-6 py-4">
          <p className="dial-small-text">{t(SkillExplorerI18nKey.ConflictMessage, { path: pendingConflict.path })}</p>
          <RadioGroup
            ariaLabel={title}
            value={resolution}
            onChange={(value) =>
              setResolution(
                value === ConflictResolution.Duplicate ? ConflictResolution.Duplicate : ConflictResolution.Replace,
              )
            }
            items={[
              { value: ConflictResolution.Replace, label: t(SkillExplorerI18nKey.ConflictReplace) },
              { value: ConflictResolution.Duplicate, label: t(SkillExplorerI18nKey.ConflictDuplicate) },
            ]}
          />
        </div>
      </Popup>
    );
  }

  return (
    <Popup
      header={t(SkillExplorerI18nKey.UploadDialogTitle)}
      portalId="skillExplorerUpload"
      open={isOpen}
      onClose={onClose}
      size={PopupSize.Md}
      mainButtons={getFormPopupButtons({
        cancelLabel: t(ButtonsI18nKey.Cancel),
        submitLabel: t(ButtonsI18nKey.Add),
        isSubmitDisabled: candidates.length === 0 || errors.size > 0,
        onCancel: onClose,
        onSubmit: () => onCommit(candidates),
      })}
    >
      <div className="flex flex-col gap-4 px-6 py-4">
        <FileDropzone label={t(SkillExplorerI18nKey.UploadDropZoneLabel)} multiple onChange={addFiles} />
        <CaptionText text={t(SkillExplorerI18nKey.UploadMaxFileSize, { size: MAX_FILE_SIZE_MB })} />
        {candidates.length > 0 && (
          <ul className="flex flex-col gap-2">
            {candidates.map((candidate) => {
              const error = errors.get(candidate.id);
              const errorId = `${rowErrorIdPrefix}${candidate.id}`;
              return (
                <li key={candidate.id} className="flex items-center gap-2 rounded-lg border border-tertiary p-2">
                  <FileName
                    name={candidate.path}
                    className="min-w-0 flex-1"
                    details={
                      <>
                        <CaptionText text={formatBytes(candidate.file.size)} />
                        {error && <ErrorText id={errorId} text={errorMessages[error]} />}
                        {candidate.replacesExisting && !error && (
                          <CaptionText text={t(SkillExplorerI18nKey.UploadReplaceNote)} />
                        )}
                      </>
                    }
                  />
                  <RemoveButton
                    aria-label={t(SkillExplorerI18nKey.RemoveEntry, { name: candidate.path })}
                    aria-describedby={error ? errorId : undefined}
                    onClick={() => removeCandidate(candidate.id)}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Popup>
  );
};

export default SkillUploadDialog;
