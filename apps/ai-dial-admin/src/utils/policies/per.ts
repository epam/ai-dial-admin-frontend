import { DEFAULT_SHARING } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { SharingDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { PolicyPerKey } from '@/src/models/dial/policy';

const KNOWN_KEYS: string[] = Object.values(PolicyPerKey);

/**
 * Reads a stored `per` as the two checkboxes, ignoring the order of its entries. A missing `per` is the per-person
 * default; an entry other than `subject` or `object` is kept whole in `rawPer`, so it can be written back as stored.
 */
export const perToSharing = (per?: string[]): SharingDraft => {
  if (per == null) return { ...DEFAULT_SHARING };
  const sharing = { isPerSubject: per.includes(PolicyPerKey.SUBJECT), isPerObject: per.includes(PolicyPerKey.OBJECT) };
  return per.every((key) => KNOWN_KEYS.includes(key)) ? sharing : { ...sharing, rawPer: per };
};

/** Core checks the order, so the entries are always written as `[subject, object]`. */
export const sharingToPer = ({ isPerSubject, isPerObject, rawPer }: SharingDraft): string[] => {
  if (rawPer) return rawPer;
  const per: string[] = [];
  if (isPerSubject) per.push(PolicyPerKey.SUBJECT);
  if (isPerObject) per.push(PolicyPerKey.OBJECT);
  return per;
};

export const hasSharingChanged = (before: SharingDraft, after: SharingDraft): boolean =>
  JSON.stringify(sharingToPer(before)) !== JSON.stringify(sharingToPer(after));

/** For "all models" Core counts the matched object as the model, so the summary says model, not deployment. */
export const getSharingSummaryKey = (
  { isPerSubject, isPerObject }: SharingDraft,
  isAllModels: boolean,
): PolicyAssignmentsI18nKey => {
  if (!isPerObject)
    return isPerSubject ? PolicyAssignmentsI18nKey.SharingSummarySubject : PolicyAssignmentsI18nKey.SharingSummaryPool;
  const keys = isAllModels
    ? [PolicyAssignmentsI18nKey.SharingSummaryModel, PolicyAssignmentsI18nKey.SharingSummarySubjectModel]
    : [PolicyAssignmentsI18nKey.SharingSummaryObject, PolicyAssignmentsI18nKey.SharingSummarySubjectObject];
  return keys[Number(isPerSubject)];
};
