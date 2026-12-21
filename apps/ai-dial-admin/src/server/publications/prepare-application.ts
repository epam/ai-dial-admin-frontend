import {
  DEFAULT_STAR_DEPENDENCY,
  DEFAULT_STAR_LINK_ID,
  MAX_DECLARED_DEPENDENCIES,
  STAR_TARGET,
} from '@/src/components/Assets/Entities/Apps/ResourceDependencies/constants';
import { toApprovedResources } from '@/src/components/Assets/Entities/Apps/ResourceDependencies/utils/resources';
import { DEFAULT_ETAG } from '@/src/constants/api-headers';
import { APPLICATIONS_PREFIX } from '@/src/constants/publications-core';
import { Token } from '@/src/models/auth';
import { PublicationStatus } from '@/src/models/dial/publications';
import { DialApplicationResource } from '@/src/models/dial/resource';
import { ServerActionResponse } from '@/src/models/server-action';
import { AdminConsentApi } from '@/src/server/core/admin-consent-api';
import { ResourceType } from '@/src/types/resource-type';
import { CoreResourceAction, CoreResourceType, SdkPublication } from './models';
import { parseEncodedVersionedPath } from './path';
import { EnrichmentClients } from './resolver/types';

const failure = (message: string): ServerActionResponse => ({
  success: false,
  errorHeader: 'Unable to publish application',
  errorMessage: message,
});

export const prepareApplicationPublication = async (
  token: Token,
  publication: SdkPublication,
  clients: EnrichmentClients,
  adminConsent: Pick<AdminConsentApi, 'grant'>,
): Promise<ServerActionResponse> => {
  if (
    publication.status !== PublicationStatus.PENDING ||
    !publication.resourceTypes?.includes(CoreResourceType.APPLICATION)
  ) {
    return failure('The application publication is no longer pending.');
  }

  const resources = (publication.resources ?? []).filter(
    (resource) =>
      (resource.action === CoreResourceAction.ADD || resource.action === CoreResourceAction.ADD_IF_ABSENT) &&
      (resource.targetUrl?.startsWith(APPLICATIONS_PREFIX) || resource.sourceUrl?.startsWith(APPLICATIONS_PREFIX)),
  );
  if (resources.length === 0) {
    return failure('The application publication has no application to publish.');
  }

  for (const resource of resources) {
    if (!resource.reviewUrl?.startsWith(APPLICATIONS_PREFIX)) {
      return failure('The application review copy is unavailable.');
    }
    let path: string;
    try {
      path = parseEncodedVersionedPath(resource.reviewUrl, APPLICATIONS_PREFIX).path;
    } catch {
      return failure('The application review path is invalid.');
    }
    const result = await clients.getAsset(token, path, ResourceType.APPLICATION, DEFAULT_ETAG);
    if (!result.success || !result.response) {
      return result.success ? failure('The application review copy is unavailable.') : result;
    }
    const application = result.response as DialApplicationResource;
    let dependencies = application.resource_dependencies ?? [];
    if (
      !dependencies.some(
        (dependency) =>
          dependency.link_id === DEFAULT_STAR_LINK_ID ||
          (!dependency.delegate && dependency.target?.url === STAR_TARGET),
      )
    ) {
      if (dependencies.length >= MAX_DECLARED_DEPENDENCIES) {
        return failure('The application has the maximum number of resource dependencies.');
      }
      if (!result.etag || result.etag === DEFAULT_ETAG) {
        return failure('The application review copy has no version for a safe update.');
      }
      dependencies = [...dependencies, structuredClone(DEFAULT_STAR_DEPENDENCY)];
      const update = await clients.updateAsset(
        token,
        { ...application, resource_dependencies: dependencies },
        ResourceType.APPLICATION,
        result.etag,
      );
      if (!update.success) {
        return update;
      }
    }
    const requests = dependencies.filter((dependency) => !dependency.delegate);
    if (requests.length > 0) {
      const consent = await adminConsent.grant(token, path, toApprovedResources(requests));
      if (!consent.success) {
        return consent;
      }
    }
  }
  return { success: true };
};
