import type { DIAL_ANALYTICS_SDK } from '@epam/ai-dial-typescript-sdk';

import { Token } from '@/src/models/auth';
import { ServerActionResponse } from '@/src/models/server-action';
import { getAnalyticsSdk } from '@/src/server/analytics/sdk-client';
import { BaseApi } from '@/src/server/base-api';
import type { CoreSdkCall, CoreSdkResult } from '@/src/server/core/models';
import { ErrorObject, getError, getErrorMessage } from '@/src/utils/api/error';
import { getAuthorizationHeader } from '@/src/utils/auth/api-headers';

export class AnalyticsServiceApi extends BaseApi {
  protected get sdk(): DIAL_ANALYTICS_SDK {
    return getAnalyticsSdk(this.config.host);
  }

  protected async sdkAction<T extends object = object>(
    token: Token | undefined,
    call: CoreSdkCall,
  ): Promise<ServerActionResponse<T>> {
    const result = await runSdkCall(token, call);
    if (!result) {
      return { success: false, status: 0, errorMessage: 'Request cancelled' };
    }

    const { data, error, response } = result;
    const etag = response.headers.get('etag') || undefined;

    if (!response.ok) {
      const body = serializeErrorBody(error);
      this.setLoggerRequestInfoError(response);
      this.setLoggerRequestError(body, response);
      return this.toFailure(this.parseErrorBody(body, response.status), response, etag);
    }

    const parsed = parseSdkBody(data, response);
    if ((parsed as ErrorObject | null)?.error) {
      return this.toFailure(parsed as ErrorObject, response, etag);
    }

    return { success: true, response: parsed as T, etag };
  }

  private toFailure<T extends object>(
    errObject: ErrorObject,
    response: Response,
    etag: string | undefined,
  ): ServerActionResponse<T> {
    return {
      success: false,
      errorMessage: getErrorMessage(errObject, response.status),
      errorHeader: getError(errObject),
      status: response.status,
      requestId: response.headers.get('traceparent') || undefined,
      etag,
    };
  }
}

const runSdkCall = async (token: Token | undefined, call: CoreSdkCall): Promise<CoreSdkResult | null> => {
  try {
    return await call({ headers: getAuthorizationHeader(token), parseAs: 'text' });
  } catch (error) {
    if ((error as Error).name === 'AbortError') {
      return null;
    }
    throw error;
  }
};

const serializeErrorBody = (error: unknown): string => {
  if (error == null) {
    return '';
  }

  return typeof error === 'string' ? error : JSON.stringify(error);
};

const parseSdkBody = (raw: unknown, response: Response): unknown => {
  if (typeof raw !== 'string') {
    return raw ?? '';
  }

  if (response.headers.get('content-type')?.includes('text/plain')) {
    return raw;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};
