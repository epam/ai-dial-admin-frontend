import { describe, expect, test } from 'vitest';

import { ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { LinkFormValues, LinkTargetType } from '../../models';
import { hasLinkErrors, isDeclarationFull, validateLink } from '../validate-link';

const valid: LinkFormValues = { linkId: 'hidden', type: LinkTargetType.Model, name: 'm', isPublic: false };

describe('validateLink', () => {
  test('accepts a complete link', () => {
    expect(hasLinkErrors(validateLink(valid, []))).toBe(false);
  });

  test('rejects a blank link ID', () => {
    expect(validateLink({ ...valid, linkId: '  ' }, []).linkId?.key).toBe(ResourceDependenciesI18nKey.LinkIdRequired);
  });

  test('rejects a link ID used by any other entry, requests included', () => {
    expect(validateLink(valid, ['a', 'hidden']).linkId?.key).toBe(ResourceDependenciesI18nKey.LinkIdDuplicate);
  });

  test('requires a target', () => {
    expect(validateLink({ ...valid, name: '' }, []).target?.key).toBe(ResourceDependenciesI18nKey.TargetRequired);
    expect(validateLink({ ...valid, type: undefined }, []).target?.key).toBe(
      ResourceDependenciesI18nKey.TargetRequired,
    );
  });

  test('accepts a kept raw URL as the target', () => {
    expect(hasLinkErrors(validateLink({ ...valid, type: undefined, name: '', rawUrl: 'models/other/x' }, []))).toBe(
      false,
    );
  });
});

describe('isDeclarationFull', () => {
  test('counts the whole array against the limit of 100', () => {
    expect(isDeclarationFull(new Array(99).fill(0))).toBe(false);
    expect(isDeclarationFull(new Array(100).fill(0))).toBe(true);
    expect(isDeclarationFull(undefined)).toBe(false);
  });
});
