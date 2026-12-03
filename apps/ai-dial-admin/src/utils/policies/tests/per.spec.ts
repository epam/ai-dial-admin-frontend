import { describe, expect, test } from 'vitest';

import { DEFAULT_SHARING } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { SharingDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { PolicyAssignmentsI18nKey } from '@/src/constants/i18n';
import { getSharingSummaryKey, hasSharingChanged, perToSharing, sharingToPer } from '@/src/utils/policies/per';

const SHAPES: [string[], SharingDraft][] = [
  [['subject'], { isPerSubject: true, isPerObject: false }],
  [[], { isPerSubject: false, isPerObject: false }],
  [['object'], { isPerSubject: false, isPerObject: true }],
  [['subject', 'object'], { isPerSubject: true, isPerObject: true }],
];

describe('perToSharing', () => {
  test.each(SHAPES)('reads %j as the matching checkboxes', (per, sharing) => {
    expect(perToSharing(per)).toEqual(sharing);
  });

  test('ignores the order of the stored entries', () => {
    expect(perToSharing(['object', 'subject'])).toEqual({ isPerSubject: true, isPerObject: true });
  });

  test('reads a missing per as the per-person default', () => {
    expect(perToSharing(undefined)).toEqual(DEFAULT_SHARING);
  });

  test('returns a copy of the default, not the shared constant', () => {
    expect(perToSharing(undefined)).not.toBe(DEFAULT_SHARING);
  });

  test('keeps a per with an unknown entry whole in rawPer', () => {
    expect(perToSharing(['subject', 'key'])).toEqual({
      isPerSubject: true,
      isPerObject: false,
      rawPer: ['subject', 'key'],
    });
  });

  test('keeps a per made only of unknown entries', () => {
    expect(perToSharing(['key']).rawPer).toEqual(['key']);
  });
});

describe('sharingToPer', () => {
  test.each(SHAPES)('writes %j for the matching checkboxes', (per, sharing) => {
    expect(sharingToPer(sharing)).toEqual(per);
  });

  test('writes a rawPer back as stored, whatever the checkboxes say', () => {
    expect(sharingToPer({ isPerSubject: false, isPerObject: false, rawPer: ['subject', 'key'] })).toEqual([
      'subject',
      'key',
    ]);
  });

  test('round-trips every known shape', () => {
    SHAPES.forEach(([per]) => expect(sharingToPer(perToSharing(per))).toEqual(per));
  });
});

describe('hasSharingChanged', () => {
  test('is false for the same combination', () => {
    expect(hasSharingChanged(DEFAULT_SHARING, { ...DEFAULT_SHARING })).toBe(false);
  });

  test('is true when a checkbox flips', () => {
    expect(hasSharingChanged(DEFAULT_SHARING, { isPerSubject: false, isPerObject: false })).toBe(true);
  });

  test('is false for an unexpressible per that is kept as stored', () => {
    const raw = perToSharing(['subject', 'key']);
    expect(hasSharingChanged(raw, perToSharing(['subject', 'key']))).toBe(false);
  });
});

describe('getSharingSummaryKey', () => {
  test.each([
    [{ isPerSubject: true, isPerObject: false }, false, PolicyAssignmentsI18nKey.SharingSummarySubject],
    [{ isPerSubject: false, isPerObject: false }, false, PolicyAssignmentsI18nKey.SharingSummaryPool],
    [{ isPerSubject: false, isPerObject: true }, false, PolicyAssignmentsI18nKey.SharingSummaryObject],
    [{ isPerSubject: true, isPerObject: true }, false, PolicyAssignmentsI18nKey.SharingSummarySubjectObject],
    [{ isPerSubject: false, isPerObject: true }, true, PolicyAssignmentsI18nKey.SharingSummaryModel],
    [{ isPerSubject: true, isPerObject: true }, true, PolicyAssignmentsI18nKey.SharingSummarySubjectModel],
  ])('picks the summary for %j with all models %s', (sharing, isAllModels, key) => {
    expect(getSharingSummaryKey(sharing, isAllModels)).toBe(key);
  });

  test('says nothing about models when no deployment split is chosen', () => {
    expect(getSharingSummaryKey({ isPerSubject: true, isPerObject: false }, true)).toBe(
      PolicyAssignmentsI18nKey.SharingSummarySubject,
    );
  });
});
