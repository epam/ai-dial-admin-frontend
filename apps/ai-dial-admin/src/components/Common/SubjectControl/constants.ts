/** What the control is set to. Not related to the holder `SubjectMode` of org units. */
export enum SubjectMode {
  /** No rules at all; only offered where an empty list means nobody, such as the secured-subjects setting. */
  Nobody = 'nobody',
  Everyone = 'everyone',
  Specified = 'specified',
  /** Stored rules the control cannot express; shown as they are and kept untouched. */
  Foreign = 'foreign',
}

export enum ClaimType {
  Email = 'email',
  Role = 'role',
  Custom = 'custom',
}

/** Subject rule sources Core resolves itself. */
export const SUBJECT_SOURCE_EVERYONE = 'sub';
export const SUBJECT_SOURCE_EMAIL = 'email';
export const SUBJECT_SOURCE_ROLES = 'roles';

export const CLAIM_TYPES: ClaimType[] = [ClaimType.Email, ClaimType.Role, ClaimType.Custom];

/** Claim names that have a type of their own, so a custom claim cannot reuse them. */
export const RESERVED_CLAIM_NAMES: readonly string[] = [
  SUBJECT_SOURCE_EMAIL,
  SUBJECT_SOURCE_ROLES,
  SUBJECT_SOURCE_EVERYONE,
];

export const MAX_SUBJECT_VALUE_LENGTH = 256;

export enum EntryError {
  InvalidEmail = 'invalidEmail',
  InvalidValue = 'invalidValue',
  InvalidName = 'invalidName',
  ReservedName = 'reservedName',
}
