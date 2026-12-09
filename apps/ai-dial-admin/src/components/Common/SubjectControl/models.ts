import { ClaimType, EntryError, SubjectMode } from '@/src/components/Common/SubjectControl/constants';
import { SubjectRule } from '@/src/models/dial/subject';

/** One value the user added: `source` is the claim, `value` one of its targets. */
export interface SubjectTag {
  source: string;
  value: string;
}

/** What is wrong with the entered values and the claim name; absent when valid. */
export interface EntryErrors {
  valuesError?: EntryError;
  nameError?: EntryError;
}

/** One group of tags in the "Assigned to" block. */
export interface TagGroup {
  type: ClaimType;
  tags: SubjectTag[];
}

export interface SubjectDraft {
  mode: SubjectMode;
  tags: SubjectTag[];
  /** Set only for `SubjectMode.Foreign`: stored rules the control cannot express, kept untouched. */
  rules?: SubjectRule[];
}
