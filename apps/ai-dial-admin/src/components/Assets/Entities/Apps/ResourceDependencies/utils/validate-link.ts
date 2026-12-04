import { ResourceDependenciesI18nKey } from '@/src/constants/i18n';
import { MAX_DECLARED_DEPENDENCIES } from '../constants';
import { LinkFormErrors, LinkFormValues, ValidationIssue } from '../models';
import { validateLinkId } from './validate-dependency';

export const validateLinkTarget = ({ type, name, rawUrl }: LinkFormValues): ValidationIssue | null =>
  (type && name.trim()) || rawUrl?.trim() ? null : { key: ResourceDependenciesI18nKey.TargetRequired };

/** `otherLinkIds` are the link IDs of every other entry of the declaration, requests included. */
export const validateLink = (values: LinkFormValues, otherLinkIds: string[]): LinkFormErrors => {
  const errors: LinkFormErrors = {};
  const linkIdIssue = validateLinkId(values.linkId, otherLinkIds);
  const targetIssue = validateLinkTarget(values);
  if (linkIdIssue) {
    errors.linkId = linkIdIssue;
  }
  if (targetIssue) {
    errors.target = targetIssue;
  }
  return errors;
};

export const hasLinkErrors = (errors: LinkFormErrors): boolean => Object.keys(errors).length > 0;

/** The limit counts every entry of the declaration, requests and links together. */
export const isDeclarationFull = (all?: unknown[]): boolean => (all?.length ?? 0) >= MAX_DECLARED_DEPENDENCIES;
