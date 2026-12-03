import { DeploymentKind } from '@/src/components/Assets/Platform/InferencePackages/constants';

/** One row of the deployments picker: `id` is what a package stores, `label` what the grid shows. */
export interface DeploymentRow {
  id: string;
  label: string;
  /** Unset for a stored member that no listed model or alias matches. */
  kind?: DeploymentKind;
}

/** A package offered to a policy: its name is what the policy stores (as `@<name>`). */
export interface PackageOption {
  name: string;
  description?: string;
}
