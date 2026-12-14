import { Token } from '@/src/models/auth';
import { ServerActionResponse } from '@/src/models/server-action';
import { encodeCorePath } from '@/src/server/publications/path';
import { CoreApi } from './core-api';

export class ExternalServiceConsentApi extends CoreApi {
  grant(token: Token, appPath: string, serviceId: string): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) =>
      this.sdk.grantExternalServiceConsent(encodeCorePath(appPath), encodeURIComponent(serviceId), init),
    );
  }

  withdraw(token: Token, appPath: string, serviceId: string): Promise<ServerActionResponse> {
    return this.sdkDelete(token, (init) =>
      this.sdk.withdrawExternalServiceConsent(encodeCorePath(appPath), encodeURIComponent(serviceId), init),
    );
  }
}
