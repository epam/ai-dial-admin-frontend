import { Token } from '@/src/models/auth';
import { AdminConsentStatus, ApprovedResource, ResourceAccess } from '@/src/models/dial/resource-dependency';
import { ServerActionResponse } from '@/src/models/server-action';
import { encodeCorePath } from '@/src/server/publications/path';
import { isPlatformBucketPath, PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';
import { CoreApi } from './core-api';

interface CoreAdminConsentStatus extends Omit<AdminConsentStatus, 'grantedResources'> {
  grantedResources?: { url: string; access?: ResourceAccess[] }[];
}

// Core keys a platform application by its bare name (`admin-consent/{name}`); public ones by their full path.
const getAdminConsentUrl = (appPath: string): string =>
  isPlatformBucketPath(appPath)
    ? `v1/admin-consent/${encodeCorePath(appPath.slice(PLATFORM_ROOT_FOLDER.length + 1))}`
    : `v1/admin-consent/applications/${encodeCorePath(appPath)}`;

// Core compares the reviewed list with the application's current one and answers 409 when they differ.
const toGrantBody = (resources: ApprovedResource[]) => ({
  resources: resources.map(({ path, access }) => ({ url: path, access })),
});

export const toAdminConsentStatus = (status: CoreAdminConsentStatus): AdminConsentStatus => {
  const { grantedResources, ...rest } = status;
  return {
    ...rest,
    ...(grantedResources && {
      grantedResources: grantedResources.map(({ url, access }) => ({ path: url, access: access ?? [] })),
    }),
  };
};

export class AdminConsentApi extends CoreApi {
  async getStatus(token: Token, appPath: string): Promise<ServerActionResponse<AdminConsentStatus>> {
    const res = await this.getAction(getAdminConsentUrl(appPath), token);
    return res.success && res.response ? { ...res, response: toAdminConsentStatus(res.response) } : res;
  }

  grant(token: Token, appPath: string, resources: ApprovedResource[]): Promise<ServerActionResponse> {
    return this.postAction(getAdminConsentUrl(appPath), toGrantBody(resources), token);
  }

  withdraw(token: Token, appPath: string): Promise<ServerActionResponse> {
    return this.sendActionRequest(getAdminConsentUrl(appPath), 'DELETE', token);
  }
}
