import type { DIAL_ANALYTICS_SDK } from '@epam/ai-dial-typescript-sdk';

import { Token } from '@/src/models/auth';
import { DownloadedFile } from '@/src/models/download';
import { ServerActionResponse } from '@/src/models/server-action';
import {
  AnalyticsSdkCall,
  AnalyticsSdkParseAs,
  AnalyticsSdkResult,
  AnalyticsSdkSuccess,
  Wire,
} from '@/src/server/analytics/models';
import { getAnalyticsSdk } from '@/src/server/analytics/sdk-client';
import { BaseApi } from '@/src/server/base-api';
import { errorLog } from '@/src/server/logger';
import { ErrorObject, getError, getErrorMessage } from '@/src/utils/api/error';
import { getFileName } from '@/src/utils/api/get-file-name';
import { getTotalCount } from '@/src/utils/api/get-total-count';
import { getAuthorizationHeader } from '@/src/utils/auth/api-headers';

const FORBIDDEN = 403;

export const toWire = <T>(value: T): Wire<T> => value as unknown as Wire<T>;

export const toUncheckedBody = (value: unknown): never => value as never;

export class AnalyticsServiceApi extends BaseApi {
  protected get sdk(): DIAL_ANALYTICS_SDK {
    return getAnalyticsSdk(this.config.host);
  }

  protected async sdkAction<T extends object = object>(
    token: Token | undefined,
    call: AnalyticsSdkCall,
    signal?: AbortSignal,
  ): Promise<ServerActionResponse<T>> {
    const settled = await this.settle<T>(token, call, 'text', signal);
    if (isEnvelope(settled)) {
      return settled;
    }

    const parsed = parseSdkBody(settled.data, settled.response);
    if ((parsed as ErrorObject | null)?.error) {
      return this.toFailure(parsed as ErrorObject, settled.response, settled.etag);
    }

    return { success: true, response: parsed as T, etag: settled.etag };
  }

  protected async sdkDelete(token: Token | undefined, call: AnalyticsSdkCall): Promise<ServerActionResponse> {
    const settled = await this.settle(token, call, 'text');
    if (isEnvelope(settled)) {
      return settled;
    }

    return { success: true, response: typeof settled.data === 'string' ? settled.data : '', etag: settled.etag };
  }

  protected async sdkDownload(
    token: Token | undefined,
    call: AnalyticsSdkCall,
    signal?: AbortSignal,
  ): Promise<ServerActionResponse<DownloadedFile>> {
    const settled = await this.settle<DownloadedFile>(token, call, 'blob', signal);
    if (isEnvelope(settled)) {
      return settled;
    }

    const totalCount = getTotalCount(settled.response);

    return {
      success: true,
      response: {
        blob: settled.data instanceof Blob ? settled.data : new Blob([]),
        fileName: getFileName(settled.response) || '',
        ...(totalCount != null && { totalCount }),
      },
    };
  }

  protected async sdkStream(
    token: Token | undefined,
    call: AnalyticsSdkCall,
    signal?: AbortSignal,
  ): Promise<ServerActionResponse<Response>> {
    const settled = await this.settle<Response>(token, call, 'stream', signal);
    if (isEnvelope(settled)) {
      return settled;
    }

    return { success: true, response: settled.response };
  }

  protected sdkGet<R extends object>(token: Token | undefined, call: AnalyticsSdkCall): Promise<R | null> {
    return this.sdkValue<R>(token, call) as Promise<R | null>;
  }

  private async sdkValue<R>(token: Token | undefined, call: AnalyticsSdkCall): Promise<R | null | undefined> {
    const result = await runSdkCall(token, call, 'text');
    if (!result) {
      return null;
    }

    const { data, error, response } = result;

    if (!response.ok) {
      errorLog(`Request status ${response.status}`);
      errorLog(`Request error Url  ${response.url}`);
      errorLog(`Request error traceparent  ${response.headers.get('traceparent')}`);

      if (response.status === FORBIDDEN) {
        return undefined;
      }

      errorLog(`Request error ${response.status} ${serializeErrorBody(error)}`);
      return null;
    }

    return parseSdkBody(data, response) as R;
  }

  private async settle<T extends object = object>(
    token: Token | undefined,
    call: AnalyticsSdkCall,
    parseAs: AnalyticsSdkParseAs,
    signal?: AbortSignal,
  ): Promise<AnalyticsSdkSuccess | ServerActionResponse<T>> {
    const result = await runSdkCall(token, call, parseAs, signal);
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

    return { data, response, etag };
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

const isEnvelope = <T extends object>(
  settled: AnalyticsSdkSuccess | ServerActionResponse<T>,
): settled is ServerActionResponse<T> => 'success' in settled;

const runSdkCall = async (
  token: Token | undefined,
  call: AnalyticsSdkCall,
  parseAs: AnalyticsSdkParseAs,
  signal?: AbortSignal,
): Promise<AnalyticsSdkResult | null> => {
  try {
    return await call({ headers: getAuthorizationHeader(token), parseAs, ...(signal && { signal }) });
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

  if (!raw.trim()) {
    return '';
  }

  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};
