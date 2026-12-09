import { OrgUnitSubject } from '@/src/models/dial/org-unit';

export const MAX_DISPLAY_NAME_LENGTH = 128;

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

export const isValidDisplayName = (value: string): boolean =>
  value.length <= MAX_DISPLAY_NAME_LENGTH && !CONTROL_CHARS.test(value);

/** Identity of a subject for diffing and de-duplication: claim, function and sorted lower-cased targets. */
export const subjectKey = (subject: OrgUnitSubject): string =>
  [subject.source, subject.function, ...[...(subject.targets ?? [])].map((t) => t.toLowerCase()).sort()].join('|');
