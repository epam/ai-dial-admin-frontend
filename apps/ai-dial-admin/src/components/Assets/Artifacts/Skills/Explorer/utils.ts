import { type AttachmentCanvasContent, AttachmentContentType } from '@epam/ai-dial-attachment-canvas';
import { DialFile, DialFileNodeType } from '@epam/ai-dial-react-file-manager';

import { CREATE_FOLDER_FORBIDDEN_CHARS, FILE_NAME_MAX_LENGTH } from '@/src/components/Common/FileManager/constants';
import {
  getRunFileExtensionSpec,
  RunFilePreviewKind,
} from '@/src/components/Runs/Details/RowDetails/utils/run-file-extensions';
import { SKILL_CODE_EXTENSIONS, SKILL_MANIFEST_PATH, SKILL_ROOT_PATH, SKILL_UPLOAD_MAX_FILE_BYTES } from './constants';
import { FORBIDDEN_NAME_SYMBOLS } from '@/src/constants/validation';
import { FolderNameError, SkillEntry, SkillEntryKind, UploadCandidate, UploadError } from './models';

export const getParentPath = (path: string): string => {
  const lastSlash = path.lastIndexOf('/');
  return lastSlash === -1 ? SKILL_ROOT_PATH : path.slice(0, lastSlash);
};

export const getEntryName = (path: string): string => path.slice(path.lastIndexOf('/') + 1);

/** Joins a folder path (`''` for the bundle root) and a name below it. */
export const joinPath = (folderPath: string, name: string): string => (folderPath ? `${folderPath}/${name}` : name);

/** Whether `path` is `folderPath` itself or lies below it. */
export const isPathUnder = (path: string, folderPath: string): boolean =>
  path === folderPath || path.startsWith(`${folderPath}/`);

/** Every file path equal to or below `folderPath`. */
export const getPathsUnder = (folderPath: string, paths: string[]): string[] =>
  paths.filter((path) => isPathUnder(path, folderPath));

/** Every folder path implied by the files plus the temporary folders, ancestors included. */
export const getFolderPaths = (filePaths: string[], draftFolders: string[]): Set<string> => {
  const folders = new Set<string>();
  [...filePaths.map(getParentPath), ...draftFolders].forEach((start) => {
    let current = start;
    while (current !== SKILL_ROOT_PATH && !folders.has(current)) {
      folders.add(current);
      current = getParentPath(current);
    }
  });
  return folders;
};

/** `folderPath` and every folder above it, outermost first; empty for the bundle root. */
export const getFolderAndAncestors = (folderPath: string): string[] =>
  folderPath === SKILL_ROOT_PATH ? [] : [...getFolderAndAncestors(getParentPath(folderPath)), folderPath];

const byName = (a: SkillEntry, b: SkillEntry) => a.name.localeCompare(b.name);

/** The direct children of a folder: `SKILL.md` first at the root, then folders, then files, each by name. */
export const getChildEntries = (filePaths: string[], draftFolders: string[], folderPath: string): SkillEntry[] => {
  const folders: SkillEntry[] = [...getFolderPaths(filePaths, draftFolders)]
    .filter((path) => getParentPath(path) === folderPath)
    .map((path) => ({ path, name: getEntryName(path), kind: SkillEntryKind.Folder }));
  const files: SkillEntry[] = filePaths
    .filter((path) => getParentPath(path) === folderPath)
    .map((path) => ({ path, name: getEntryName(path), kind: SkillEntryKind.File }));

  const manifest = files.filter((entry) => entry.path === SKILL_MANIFEST_PATH);
  const otherFiles = files.filter((entry) => entry.path !== SKILL_MANIFEST_PATH);
  return [...manifest, ...folders.sort(byName), ...otherFiles.sort(byName)];
};

const toDialFile = (entry: SkillEntry, filePaths: string[], draftFolders: string[]): DialFile => {
  const parent = getParentPath(entry.path);
  const isFolder = entry.kind === SkillEntryKind.Folder;
  return {
    path: entry.path,
    name: entry.name,
    nodeType: isFolder ? DialFileNodeType.FOLDER : DialFileNodeType.ITEM,
    parentPath: parent === SKILL_ROOT_PATH ? null : parent,
    folderId: parent,
    ...(isFolder && {
      items: getChildEntries(filePaths, draftFolders, entry.path).map((child) =>
        toDialFile(child, filePaths, draftFolders),
      ),
    }),
  };
};

/** The nested `DialFile[]` `DialFoldersTree` renders for the bundle. */
export const buildSkillFileTree = (filePaths: string[], draftFolders: string[]): DialFile[] =>
  getChildEntries(filePaths, draftFolders, SKILL_ROOT_PATH).map((entry) => toDialFile(entry, filePaths, draftFolders));

/** The folder an Add action targets: the selected folder, or the bundle root for a file or no selection. */
export const getAddTargetFolder = (selectedPath: string, folderPaths: Set<string>): string =>
  folderPaths.has(selectedPath) ? selectedPath : SKILL_ROOT_PATH;

/** `null` when `name` is acceptable as a new folder name next to `siblingNames`. */
export const validateFolderName = (name: string, siblingNames: string[]): FolderNameError | null => {
  if (!name.trim()) {
    return FolderNameError.Empty;
  }
  if (CREATE_FOLDER_FORBIDDEN_CHARS.test(name)) {
    return FolderNameError.InvalidChars;
  }
  if (name.startsWith('.')) {
    return FolderNameError.LeadingDot;
  }
  if (name.length > FILE_NAME_MAX_LENGTH) {
    return FolderNameError.TooLong;
  }
  return siblingNames.includes(name) ? FolderNameError.Duplicate : null;
};

type PreviewSpec = ReturnType<typeof getRunFileExtensionSpec>;

const getExtension = (path: string): string => {
  const name = getEntryName(path);
  return name.includes('.') ? name.slice(name.lastIndexOf('.')).toLowerCase() : '';
};

/** How the attachment canvas should show a file, by its extension; `undefined` when it cannot. */
export const getSkillPreviewSpec = (path: string): PreviewSpec => {
  const extension = getExtension(path);
  const spec = getRunFileExtensionSpec(extension);
  if (spec) {
    return spec.kind === RunFilePreviewKind.Unsupported ? undefined : spec;
  }
  return SKILL_CODE_EXTENSIONS.includes(extension)
    ? { kind: RunFilePreviewKind.Code, language: extension.slice(1) }
    : undefined;
};

/**
 * Whether the canvas needs the file's text, as opposed to a URL it loads itself. HTML is one of them: the preview route
 * cannot be framed (every response is `X-Frame-Options: DENY`), so the page is shown from its source.
 */
export const isTextPreview = (spec: PreviewSpec): boolean =>
  spec?.kind === RunFilePreviewKind.Json ||
  spec?.kind === RunFilePreviewKind.Markdown ||
  spec?.kind === RunFilePreviewKind.PlainText ||
  spec?.kind === RunFilePreviewKind.Code ||
  spec?.kind === RunFilePreviewKind.Html;

/**
 * Whether a file that is not saved yet can be shown: text from memory, an image through an object URL, a PDF handed to
 * the viewer as a `File`. Office files and audio need the page to fetch an object URL, which its CSP does not allow.
 */
export const canPreviewStaged = (spec: PreviewSpec): boolean =>
  isTextPreview(spec) || spec?.kind === RunFilePreviewKind.Image || spec?.kind === RunFilePreviewKind.Pdf;

/** Canvas content for a file the canvas loads from `url` itself; `undefined` for a text type. */
export const buildUrlCanvasContent = (spec: PreviewSpec, url: string): AttachmentCanvasContent | undefined => {
  switch (spec?.kind) {
    case RunFilePreviewKind.Pdf:
      return { type: AttachmentContentType.Pdf, url };
    case RunFilePreviewKind.Image:
      return { type: AttachmentContentType.Image, url };
    case RunFilePreviewKind.Audio:
      return { type: AttachmentContentType.Audio, url };
    case RunFilePreviewKind.Ooxml:
      return { type: AttachmentContentType.Ooxml, url, format: spec.format };
    default:
      return undefined;
  }
};

/** Canvas content for a text type once its text has been read; `undefined` for any other type. */
export const buildTextCanvasContent = (spec: PreviewSpec, text: string): AttachmentCanvasContent | undefined => {
  switch (spec?.kind) {
    case RunFilePreviewKind.Json:
      try {
        return { type: AttachmentContentType.Json, value: JSON.parse(text) };
      } catch {
        return { type: AttachmentContentType.PlainText, text };
      }
    case RunFilePreviewKind.Markdown:
      return { type: AttachmentContentType.Markdown, text };
    case RunFilePreviewKind.PlainText:
      return { type: AttachmentContentType.PlainText, text };
    case RunFilePreviewKind.Code:
      return { type: AttachmentContentType.Code, text, language: spec.language };
    case RunFilePreviewKind.Html:
      return { type: AttachmentContentType.Html, srcdoc: text };
    default:
      return undefined;
  }
};

/** A file's path relative to the folder it came from (set when a folder is chosen), else its name; `/` separated. */
export const resolveCandidatePath = (file: File): string => (file.webkitRelativePath || file.name).replace(/\\/g, '/');

/** `path` with ` (n)` added before its extension, numbered from 1, so that it is not one of `takenPaths`. */
export const buildDuplicatePath = (path: string, takenPaths: ReadonlySet<string>): string => {
  const folderPath = getParentPath(path);
  const name = getEntryName(path);
  // A leading dot starts a hidden name (`.env`), not an extension.
  const extensionIndex = name.lastIndexOf('.');
  const hasExtension = extensionIndex > 0;
  const baseName = hasExtension ? name.slice(0, extensionIndex) : name;
  const extension = hasExtension ? name.slice(extensionIndex) : '';

  let index = 1;
  let candidate = joinPath(folderPath, `${baseName} (${index})${extension}`);
  while (takenPaths.has(candidate)) {
    index += 1;
    candidate = joinPath(folderPath, `${baseName} (${index})${extension}`);
  }
  return candidate;
};

/** What is wrong with each candidate, by id; a candidate that is fine has no entry. */
export const validateUploadCandidates = (candidates: UploadCandidate[]): Map<string, UploadError> => {
  const errors = new Map<string, UploadError>();
  const seen = new Set<string>();

  candidates.forEach(({ id, path, file }) => {
    const segments = path.split('/');
    if (path === SKILL_MANIFEST_PATH) {
      errors.set(id, UploadError.Manifest);
    } else if (segments.some((segment) => FORBIDDEN_NAME_SYMBOLS.some((symbol) => segment.includes(symbol)))) {
      errors.set(id, UploadError.InvalidName);
    } else if (segments.some((segment) => segment.length > FILE_NAME_MAX_LENGTH)) {
      errors.set(id, UploadError.NameTooLong);
    } else if (file.size > SKILL_UPLOAD_MAX_FILE_BYTES) {
      errors.set(id, UploadError.TooLarge);
    } else if (seen.has(path)) {
      errors.set(id, UploadError.DuplicateInBatch);
    }
    seen.add(path);
  });

  return errors;
};
