import { DialPackage } from '@/src/models/dial/package';

const isBlank = (value?: string): boolean => value == null || value.trim() === '';

/**
 * The only fields Core accepts on a package write. A read adds `name`, `status` and the merge layer's
 * `_metadata`, which Core rejects with a 400, so the body is built from the two it takes instead of stripped.
 */
export const toPackagePayload = (entity: DialPackage): DialPackage => ({
  deployments: entity.deployments ?? [],
  ...(isBlank(entity.description) ? {} : { description: entity.description }),
});
