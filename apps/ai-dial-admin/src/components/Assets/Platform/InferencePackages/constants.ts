export enum DeploymentKind {
  Model = 'model',
  Alias = 'alias',
}

/** How Core names a public-bucket alias on a call's budget chain: by its url, not its bare name. */
export const PUBLIC_ALIAS_PREFIX = 'aliases/public/';

export const PACKAGE_NAME_FORBIDDEN_CHARACTERS = ['/', '@', '%'];

export enum PackageCreateStep {
  Properties = 'properties',
  Deployments = 'deployments',
}
