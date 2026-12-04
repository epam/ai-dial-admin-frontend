import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';
import { SubjectRule } from '@/src/models/dial/subject';

/** One value the user added: `source` is the claim, `value` one of its targets. */
export interface SubjectTag {
  source: string;
  value: string;
}

export interface SubjectDraft {
  mode: SubjectMode;
  tags: SubjectTag[];
  /** Set only for `SubjectMode.Foreign`: stored rules the control cannot express, kept untouched. */
  rules?: SubjectRule[];
}
