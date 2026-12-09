import { toPackageReference } from '@/src/utils/policies/deployments';

/** Whether a policy's stored `object` names one of the packages, as `"@name"` or as an entry of a list. */
export const isPolicyReferencingPackages = (object: string | string[] | undefined, packageNames: string[]): boolean => {
  if (object == null) return false;
  const references = new Set(packageNames.map(toPackageReference));
  const entries = Array.isArray(object) ? object : [object];
  return entries.some((entry) => references.has(entry));
};
