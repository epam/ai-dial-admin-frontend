/**
 * What Core writes for a package (`packages/platform/<name>`): a named set of deployment names that a budget
 * policy references as `@<name>`. Core rejects any other field on a write, so `name` and `status`, which a
 * read adds, are not part of the write shape.
 */
export interface DialPackage {
  deployments?: string[];
  description?: string;
}
