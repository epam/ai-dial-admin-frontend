import { SubjectMode } from '@/src/components/Common/SubjectControl/constants';
import { SubjectDraft } from '@/src/components/Common/SubjectControl/models';

export const LARGE_ICON_SIZE = 32;

/** What a role without stored assignments shows. */
export const NOBODY_SUBJECT: SubjectDraft = { mode: SubjectMode.Specified, tags: [] };
