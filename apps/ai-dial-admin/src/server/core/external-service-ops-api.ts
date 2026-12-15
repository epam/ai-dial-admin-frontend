import { Token } from '@/src/models/auth';
import { ServerActionResponse } from '@/src/models/server-action';
import { CoreApi } from './core-api';

export class ExternalServiceOpsApi extends CoreApi {
  signIn(token: Token, body: Record<string, unknown>): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) => this.sdk.externalServiceSignIn({ ...init, body }));
  }

  signOut(token: Token, body: Record<string, unknown>): Promise<ServerActionResponse> {
    return this.sdkAction(token, (init) => this.sdk.externalServiceSignOut({ ...init, body }));
  }
}
