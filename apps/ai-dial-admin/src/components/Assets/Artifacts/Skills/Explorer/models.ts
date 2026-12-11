/** A file added in the explorer and not yet uploaded; `path` is relative to the skill bundle root. */
export interface StagedFile {
  path: string;
  file: File;
}

export enum SkillEntryKind {
  File = 'file',
  Folder = 'folder',
}

/** A direct child of a folder as the folder listing shows it. */
export interface SkillEntry {
  path: string;
  name: string;
  kind: SkillEntryKind;
  /** For a folder: how many entries it holds directly. */
  childCount?: number;
}

export enum FolderNameError {
  Empty = 'empty',
  InvalidChars = 'invalid-chars',
  LeadingDot = 'starts-with-dot',
  TooLong = 'too-long',
  Duplicate = 'duplicate',
}

/** A file the user chose to add and that is waiting in the upload popup; `path` is relative to the bundle root. */
export interface UploadCandidate {
  id: string;
  file: File;
  path: string;
  /** Set when the user chose to replace the file already at `path`. */
  replacesExisting?: boolean;
}

/** How an upload whose path already holds a file is resolved. */
export enum ConflictResolution {
  Replace = 'replace',
  Duplicate = 'duplicate',
}

export enum UploadError {
  InvalidName = 'invalid-name',
  NameTooLong = 'name-too-long',
  Manifest = 'manifest',
  DuplicateInBatch = 'duplicate-in-batch',
  TooLarge = 'too-large',
}
