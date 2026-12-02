import { DeploymentsMode } from '@/src/components/Assets/Platform/PolicyAssignments/constants';
import { DeploymentsDraft } from '@/src/components/Assets/Platform/PolicyAssignments/models';
import { POLICY_OBJECT_ALL } from '@/src/utils/policies/validation';

export const ALL_DEPLOYMENTS: DeploymentsDraft = { mode: DeploymentsMode.All, names: [] };

export const isDeploymentsValid = (deployments: DeploymentsDraft): boolean =>
  deployments.mode === DeploymentsMode.All || deployments.names.length > 0;

export const deploymentsToObject = (deployments: DeploymentsDraft): string | string[] =>
  deployments.mode === DeploymentsMode.All ? POLICY_OBJECT_ALL : deployments.names;

/** A stored `object` as the control shows it: `"*"` or nothing is every model, anything else a name list. */
export const objectToDeployments = (object?: string | string[]): DeploymentsDraft => {
  if (object == null || object === POLICY_OBJECT_ALL) return ALL_DEPLOYMENTS;
  return { mode: DeploymentsMode.Specific, names: Array.isArray(object) ? object : [object] };
};
