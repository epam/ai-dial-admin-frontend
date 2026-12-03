import { DeploymentsMode } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { DeploymentsDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { POLICY_OBJECT_ALL } from '@/src/utils/policies/validation';

/** Core's mark of a package reference in a policy's `object`. */
export const POLICY_PACKAGE_PREFIX = '@';

export const ALL_DEPLOYMENTS: DeploymentsDraft = { mode: DeploymentsMode.All, names: [] };

export const isPackageReference = (entry: string): boolean => entry.startsWith(POLICY_PACKAGE_PREFIX);

export const toPackageReference = (packageName: string): string => `${POLICY_PACKAGE_PREFIX}${packageName}`;

export const isDeploymentsValid = (deployments: DeploymentsDraft): boolean => {
  switch (deployments.mode) {
    case DeploymentsMode.All:
    case DeploymentsMode.Unsupported:
      return true;
    case DeploymentsMode.Package:
      return !!deployments.packageName;
    default:
      return deployments.names.length > 0;
  }
};

export const deploymentsToObject = (deployments: DeploymentsDraft): string | string[] => {
  switch (deployments.mode) {
    case DeploymentsMode.All:
      return POLICY_OBJECT_ALL;
    case DeploymentsMode.Package:
      return toPackageReference(deployments.packageName ?? '');
    case DeploymentsMode.Unsupported:
      return deployments.rawObject ?? POLICY_OBJECT_ALL;
    default:
      return deployments.names;
  }
};

/**
 * A stored `object` as the control shows it: `"*"` or nothing is every model, one `@name` is a package, a list of
 * names a selection. Packages mixed with names, or several packages, are `Unsupported` and kept as stored.
 */
export const objectToDeployments = (object?: string | string[]): DeploymentsDraft => {
  if (object == null || object === POLICY_OBJECT_ALL) return ALL_DEPLOYMENTS;

  const entries = Array.isArray(object) ? object : [object];
  if (!entries.some(isPackageReference)) return { mode: DeploymentsMode.Specific, names: entries };

  const [only] = entries;
  if (entries.length === 1 && only.length > POLICY_PACKAGE_PREFIX.length) {
    return { mode: DeploymentsMode.Package, names: [], packageName: only.slice(POLICY_PACKAGE_PREFIX.length) };
  }
  return { mode: DeploymentsMode.Unsupported, names: [], rawObject: object };
};

/** The draft with only the fields its mode uses, so a popup that switched modes does not carry the old choice along. */
export const normalizeDeployments = (deployments: DeploymentsDraft): DeploymentsDraft => {
  switch (deployments.mode) {
    case DeploymentsMode.All:
      return ALL_DEPLOYMENTS;
    case DeploymentsMode.Package:
      return { mode: DeploymentsMode.Package, names: [], packageName: deployments.packageName };
    case DeploymentsMode.Unsupported:
      return deployments;
    default:
      return { mode: DeploymentsMode.Specific, names: deployments.names };
  }
};
