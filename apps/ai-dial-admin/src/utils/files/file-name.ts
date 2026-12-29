import { NOT_ALLOWED_SYMBOLS_REGEXP } from '@epam/ai-dial-ui-kit';

const MAX_FILE_NAME_BYTES = 255;
const encoder = new TextEncoder();

const truncateToBytes = (value: string, limit: number): string => {
  let result = '';
  let size = 0;
  for (const character of value) {
    size += encoder.encode(character).length;
    if (size > limit) break;
    result += character;
  }
  return result;
};

export const sanitizeFileName = (name: string): string => {
  const dotIndex = name.lastIndexOf('.');
  const base = dotIndex > 0 ? name.slice(0, dotIndex) : name;
  const extension = dotIndex > 0 ? name.slice(dotIndex) : '';
  const replaced = base.replace(new RegExp(NOT_ALLOWED_SYMBOLS_REGEXP.source, 'g'), '_');
  let end = replaced.length;
  while (end > 0 && /[.\s]/.test(replaced[end - 1])) end -= 1;
  const sanitized = replaced.slice(0, end);
  if (!sanitized) return name;

  const result = `${sanitized}${extension}`;
  if (encoder.encode(result).length <= MAX_FILE_NAME_BYTES) return result;
  const extensionBytes = encoder.encode(extension).length;
  return extensionBytes >= MAX_FILE_NAME_BYTES
    ? truncateToBytes(result, MAX_FILE_NAME_BYTES)
    : `${truncateToBytes(sanitized, MAX_FILE_NAME_BYTES - extensionBytes)}${extension}`;
};

const isValidName = (name: string): boolean => {
  const forbidden = new RegExp(NOT_ALLOWED_SYMBOLS_REGEXP.source);
  return (
    !!name &&
    name !== '.' &&
    name !== '..' &&
    !name.endsWith('.') &&
    !forbidden.test(name) &&
    !Array.from(name).some((character) => character.charCodeAt(0) < 32 || '/{}"'.includes(character))
  );
};

export const isValidFileName = (name: string): boolean =>
  isValidName(name) && encoder.encode(name).length <= MAX_FILE_NAME_BYTES;

export const isValidFolderName = (name: string): boolean =>
  !!name.trim() && name !== '.dial_folder' && name.length <= 255 && isValidName(name);

export const sanitizeFolderName = (name: string): string =>
  name.replace(new RegExp(NOT_ALLOWED_SYMBOLS_REGEXP.source, 'g'), '_');
