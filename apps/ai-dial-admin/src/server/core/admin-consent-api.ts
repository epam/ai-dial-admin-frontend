import { Token } from '@/src/models/auth';
import { AdminConsentStatus, ApprovedResource } from '@/src/models/dial/resource-dependency';
import { ServerActionResponse } from '@/src/models/server-action';
import { encodeCorePath } from '@/src/server/publications/path';
import { isPlatformBucketPath, PLATFORM_ROOT_FOLDER } from '@/src/utils/files/root-folder';
import { CoreApi } from './core-api';
import { SdkAdminConsentStatus, SdkGrantAdminConsentRequest } from './models';

// Core keys a platform application by its bare name (`admin-consent/{name}`); public ones by their full path.
const getAdminConsentId = (appPath: string): string =>
  isPlatformBucketPath(appPath)
    ? encodeCorePath(appPath.slice(PLATFORM_ROOT_FOLDER.length + 1))
    : `applications/${encodeCorePath(appPath)}`;

// Core compares the reviewed list with the application's current one and answers 409 when they differ.
const toGrantBody = (resources: ApprovedResource[]): SdkGrantAdminConsentRequest => ({
  resources: resources.map(({ path, access }) => ({ url: path, access })),
});

// The SDK declares every field optional; the admin model keeps them required with these defaults.
export const toAdminConsentStatus = (status: SdkAdminConsentStatus): AdminConsentStatus => {
  const { grantedResources, consented, ...rest } = status;
  return {
    ...rest,
    consented: consented ?? false,
    ...(grantedResources && {
      grantedResources: grantedResources.map(({ url, access }) => ({ path: url ?? '', access: access ?? [] })),
    }),
  };
};

export class AdminConsentApi extends CoreApi {
  async getStatus(token: Token, appPath: string): Promise<ServerActionResponse<AdminConsentStatus>> {
    const res = await this.sdkAction<SdkAdminConsentStatus>(token, (init) =>
      this.sdk.getApplicationAdminConsentStatus(getAdminConsentId(appPath), init),
    );
    // Only a successful, non-empty read is mapped; a failure or an empty body passes through as is.
    return res.success && res.response
      ? { ...res, response: toAdminConsentStatus(res.response) }
      : (res as ServerActionResponse<AdminConsentStatus>);
  }

  grant(token: Token, appPath: string, resources: ApprovedResource[]): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) =>
      this.sdk.grantApplicationAdminConsent(getAdminConsentId(appPath), { ...init, body: toGrantBody(resources) }),
    );
  }

  withdraw(token: Token, appPath: string): Promise<ServerActionResponse> {
    return this.sdkDelete(token, (init) => this.sdk.withdrawApplicationAdminConsent(getAdminConsentId(appPath), init));
  }
}
