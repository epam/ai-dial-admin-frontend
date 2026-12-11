import { CREATE_FOLDER_FORBIDDEN_CHARS } from '@/src/components/Common/FileManager/constants';
import { UNIT_NAME_INVISIBLE_CHARS, UNIT_NAME_MAX_BYTES, UNIT_RESERVED_NAMES } from '@/src/utils/org-units/constants';
import { UnitNameError, UnitNameErrorKind } from '@/src/utils/org-units/models';

const encoder = new TextEncoder();

/**
 * The first reason a new unit name cannot be used, or `null`. The name is checked as it will be sent, so
 * surrounding whitespace is trimmed first, and an empty name has no error (the form just keeps Create disabled).
 */
export const getUnitNameError = (rawName: string): UnitNameError | null => {
  const name = rawName.trim();
  if (!name) {
    return null;
  }

  // A fresh global copy of the folder set, so every offending character can be listed.
  const forbidden = [...new Set(name.match(new RegExp(CREATE_FOLDER_FORBIDDEN_CHARS.source, 'g')) ?? [])];
  if (forbidden.length) {
    return { kind: UnitNameErrorKind.FORBIDDEN_CHARS, chars: forbidden };
  }
  if (UNIT_NAME_INVISIBLE_CHARS.test(name)) {
    return { kind: UnitNameErrorKind.INVISIBLE_CHARS };
  }
  if (name.startsWith('.') || name.endsWith('.')) {
    return { kind: UnitNameErrorKind.EDGE_DOT };
  }
  if (UNIT_RESERVED_NAMES.has(name.toLowerCase())) {
    return { kind: UnitNameErrorKind.RESERVED };
  }
  if (encoder.encode(name).length > UNIT_NAME_MAX_BYTES) {
    return { kind: UnitNameErrorKind.TOO_LONG };
  }
  return null;
};
