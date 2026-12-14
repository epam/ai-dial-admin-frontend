/** The mandatory root manifest of a skill bundle: always present, always first, never removable. */
export const SKILL_MANIFEST_PATH = 'SKILL.md';

/** The explorer's root: the skill bundle itself, as a folder path. */
export const SKILL_ROOT_PATH = '';

/** The largest file Core accepts into a skill; a larger upload is flagged in the upload popup. */
export const SKILL_UPLOAD_MAX_FILE_BYTES = 1024 * 1024;

/** A text file larger than this is not fetched for preview. */
export const TEXT_PREVIEW_MAX_BYTES = 1024 * 1024;

/**
 * Extensions a skill bundle commonly holds that the shared run-file table does not know. They are shown as code,
 * the extension standing in for the language.
 */
export const SKILL_CODE_EXTENSIONS = [
  '.yaml',
  '.yml',
  '.toml',
  '.ini',
  '.sh',
  '.bash',
  '.sql',
  '.rb',
  '.go',
  '.rs',
  '.java',
];
