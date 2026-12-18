import { IF_MATCH, IF_NONE_MATCH } from '@/src/constants/api-headers';
import { Token } from '@/src/models/auth';
import { DownloadedFile } from '@/src/models/download';
import { ServerActionResponse } from '@/src/models/server-action';
import { streamRequest } from '@/src/utils/api/create-stream-request';
import { ErrorObject, getError, getErrorMessage, getParsedError } from '@/src/utils/api/error';
import { fileRequest } from '@/src/utils/api/file-request';
import { getFileName } from '@/src/utils/api/get-file-name';
import { getTotalCount } from '@/src/utils/api/get-total-count';
import { sendRequest } from '@/src/utils/api/send-request';
import { getApiHeaders, getAuthorizationHeader } from '@/src/utils/auth/api-headers';
import { requestRegistry } from '@/src/utils/api/request-registry';
import { errorLog } from './logger';
import { normalizeUrl } from '../utils/url';

export interface BaseApiConfig {
  host?: string;
}

export class BaseApi {
  protected config: BaseApiConfig;

  constructor(config: BaseApiConfig) {
    this.config = { ...config, host: normalizeUrl(config.host) };
  }

  /**
   * Parses a failed-response body into the flat `ErrorObject` shape consumed by
   * `getError` / `getErrorMessage`. Override in subclasses whose upstream returns
   * a different error shape (e.g. the direct DIAL Core client).
   */
  protected parseErrorBody(error: string, _status: number): ErrorObject {
    return getParsedError(error);
  }

  protected async deleteAction(url: string, token?: Token): Promise<ServerActionResponse> {
    return this.sendActionRequest(url, 'DELETE', token);
  }

  /**
   * `etag` undefined omits `If-Match` entirely — a create against a resource known not to exist yet,
   * where sending `If-Match` at all (even `*`) would assert the opposite. A defined value (including
   * `DEFAULT_ETAG`) is sent as-is; callers that know the resource exists but have no specific value to
   * compare pass `DEFAULT_ETAG` explicitly.
   */
  protected async putActionWithEtag<T extends object>(
    url: string,
    dto: T,
    token: Token,
    etag: string | undefined,
  ): Promise<ServerActionResponse> {
    return this.putAction<T>(url, dto, token, etag ? { [IF_MATCH]: etag } : undefined);
  }

  protected async putAction<T extends object>(
    url: string,
    dto: T,
    token?: Token,
    initHeaders?: HeadersInit,
  ): Promise<ServerActionResponse> {
    return this.sendActionRequest<T>(url, 'PUT', token, dto, initHeaders);
  }

  protected async patchAction<T extends object>(
    url: string,
    dto: T,
    token?: Token,
    initHeaders?: HeadersInit,
  ): Promise<ServerActionResponse> {
    return this.sendActionRequest<T>(url, 'PATCH', token, dto, initHeaders);
  }

  protected async post<T extends object, R>(
    url: string,
    dto: T,
    token?: Token,
    initHeaders?: HeadersInit,
  ): Promise<R | null> {
    return this.sendRequest<object, R>(url, 'POST', dto, token, initHeaders) as Promise<R | null>;
  }

  protected async postAction<T extends object>(
    url: string,
    dto: T,
    token?: Token,
    initHeaders?: HeadersInit,
    signal?: AbortSignal,
  ): Promise<ServerActionResponse> {
    return this.sendActionRequest<T>(url, 'POST', token, dto, initHeaders, signal);
  }

  protected async postFiles(
    url: string,
    dto: FormData,
    token?: Token,
    method?: string,
    extraHeaders?: HeadersInit,
  ): Promise<ServerActionResponse> {
    const headers = { ...getAuthorizationHeader(token), ...extraHeaders };
    return fileRequest(`${this.config.host || ''}${url}`, headers, dto, method).then((res) => {
      return this.handleResponse(res, method || 'POST');
    });
  }

  protected get<R extends object>(url: string, token?: Token, headers?: HeadersInit): Promise<R | null> {
    return this.sendRequest<object, R>(url, 'GET', void 0, token, headers) as Promise<R | null>;
  }

  /**
   * A GET whose success body is plain text whatever `Content-Type` the service sends. `get` parses a body without
   * `text/plain` as JSON first, which consumes it, so a bare string such as a version comes back as `''`.
   * Any failure, a 403 included, and a cancelled request resolve to `null`.
   */
  protected async getText(url: string, token?: Token, headers?: HeadersInit): Promise<string | null> {
    const res = await this.fetchRegistered(url, 'GET', token, undefined, headers);

    if (isEnvelope(res) || isFailedRequest(res)) {
      return null;
    }

    return res.text();
  }

  protected head<R extends object>(url: string, token?: Token, headers?: HeadersInit): Promise<R | null> {
    return this.sendRequest<object, R>(url, 'HEAD', void 0, token, headers) as Promise<R | null>;
  }

  protected getActionWithEtag(url: string, etag: string, token?: Token): Promise<ServerActionResponse> {
    return this.sendActionRequest(url, 'GET', token, void 0, { [IF_NONE_MATCH]: etag });
  }

  protected getActionWithMatchEtag(url: string, etag: string, token?: Token): Promise<ServerActionResponse> {
    return this.sendActionRequest(url, 'GET', token, void 0, { [IF_MATCH]: etag });
  }

  protected getAction(url: string, token?: Token): Promise<ServerActionResponse> {
    return this.sendActionRequest(url, 'GET', token);
  }

  protected streamRequest(url: string, fileName: string, token?: Token, isPreview?: boolean): Promise<Response> {
    return streamRequest(`${this.config.host || ''}${url}`, fileName, token, isPreview);
  }

  protected async sendActionRequest<T extends object>(
    url: string,
    type: string,
    token?: Token,
    dto?: T,
    initHeaders?: HeadersInit,
    signal?: AbortSignal,
  ): Promise<ServerActionResponse> {
    const res = await this.fetchRegistered(url, type, token, dto, initHeaders, signal);
    return isEnvelope(res) ? res : this.handleResponse(res, type);
  }

  /**
   * A POST whose success body is a file to hand to the browser as-is, whatever its content type — unlike
   * `sendRequest`, which returns the raw response only for `application/octet-stream` and parses the rest.
   * A failure resolves to the same envelope every other action returns, so the caller can report the
   * service's own message.
   */
  protected async postDownloadAction<T extends object>(
    url: string,
    dto: T,
    token?: Token,
    signal?: AbortSignal,
  ): Promise<ServerActionResponse<DownloadedFile>> {
    const res = await this.fetchRegistered(url, 'POST', token, dto, undefined, signal);

    if (isEnvelope(res)) {
      return res;
    }

    if (isFailedRequest(res)) {
      return this.handleResponse(res, 'POST');
    }

    const totalCount = getTotalCount(res);

    return {
      success: true,
      response: {
        blob: await res.blob(),
        fileName: getFileName(res) || '',
        ...(totalCount != null && { totalCount }),
      },
    };
  }

  /**
   * `signal` belongs to whoever asked for the request — a route handler passing its client's. It is
   * combined with the registry's own rather than replacing it, so logout still cancels everything while a
   * caller that has gone away cancels only its own.
   */
  private async fetchRegistered<T extends object>(
    url: string,
    type: string,
    token?: Token,
    dto?: T,
    initHeaders?: HeadersInit,
    signal?: AbortSignal,
  ): Promise<Response | ServerActionResponse> {
    const requestId = crypto.randomUUID();
    const controller = requestRegistry.register(requestId);

    try {
      return await sendRequest(
        `${this.config.host || ''}${url}`,
        type,
        { ...getApiHeaders(token), ...initHeaders },
        dto,
        signal ? AbortSignal.any([controller.signal, signal]) : controller.signal,
      );
    } catch (error) {
      // Request cancelled during logout, this is expected
      if ((error as Error).name === 'AbortError') {
        return {
          success: false,
          status: 0,
          errorMessage: 'Request cancelled',
        };
      }
      throw error;
    } finally {
      requestRegistry.unregister(requestId);
    }
  }

  protected async sendRequest<T extends object, R>(
    url: string,
    type: string,
    dto?: T,
    token?: Token,
    initHeaders?: HeadersInit,
  ): Promise<Response | R | null | undefined> {
    const requestId = crypto.randomUUID();
    const controller = requestRegistry.register(requestId);

    try {
      const res = await sendRequest(
        `${this.config.host || ''}${url}`,
        type,
        { ...getApiHeaders(token), ...initHeaders },
        dto,
        controller.signal,
      );

      if (isFailedRequest(res)) {
        const traceparent = res.headers.get('traceparent');
        errorLog(`Request status ${res.status}`);
        errorLog(`Request error Url  ${res.url}`);
        errorLog(`Request error traceparent  ${traceparent}`);

        if (res.status === 403) {
          return void 0;
        }

        return res.text().then((error) => {
          errorLog(`Request error ${res.status} ${error}`);
          return null;
        });
      }

      if (res.headers.get('content-type')?.includes('application/octet-stream')) {
        return res;
      }

      return getResponse<R>(type, res, false);
    } catch (error) {
      // Request cancelled during logout, this is expected
      if ((error as Error).name === 'AbortError') {
        return null;
      }
      throw error;
    } finally {
      requestRegistry.unregister(requestId);
    }
  }

  private handleResponse(res: Response, type: string): Promise<ServerActionResponse> {
    const etag = res.headers.get('etag') || undefined;

    if (isFailedRequest(res)) {
      this.setLoggerRequestInfoError(res);

      return res.text().then((error) => {
        const errObject = this.parseErrorBody(error, res.status);
        this.setLoggerRequestError(error, res);
        return {
          success: false,
          errorMessage: getErrorMessage(errObject, res.status),
          errorHeader: getError(errObject),
          status: res.status,
          requestId: res.headers.get('traceparent') as string | undefined,
          etag,
        };
      });
    }

    return getResponse<unknown>(type, res, true).then((r) => {
      if ((r as ErrorObject).error) {
        return {
          success: false,
          errorMessage: getErrorMessage(r as ErrorObject, res.status),
          errorHeader: getError(r as ErrorObject),
          status: res.status,
          requestId: res.headers.get('traceparent') as string | undefined,
          etag,
        };
      }
      return { success: true, response: r, etag };
    });
  }

  protected setLoggerRequestInfoError(res: Response) {
    errorLog(`Request status ${res.status}`);
    errorLog(`Request error Url  ${res.url}`);
  }

  protected setLoggerRequestError(error: string, res: Response) {
    const errObject = getParsedError(error);
    errorLog(`Request error ${res.status}`);
    errorLog(`${errObject.error} ${errObject.message}`);
  }
}

// `fetchRegistered` answers a cancelled request with an envelope instead of a response.
const isEnvelope = (res: Response | ServerActionResponse): res is ServerActionResponse => 'success' in res;

const isFailedRequest = (res: Response) => {
  return !(res.status >= 200 && res.status < 300);
};

const getResponse = async <T>(type: string, res: Response, shouldKeepRawText: boolean): Promise<T> => {
  const contentType = res.headers.get('content-type');
  if (contentType && contentType.includes('text/plain')) {
    return (await res.text()) as T;
  }

  if (type === 'DELETE') {
    return (await res.text()) as T;
  }

  // Read the body once as text and parse it by hand: a body consumed by a failed `res.json()` could not be read again
  // as the raw-text fallback.
  const raw = await res.text().catch(() => '');
  if (!raw.trim()) {
    return '' as T;
  }

  try {
    return JSON.parse(raw) as T;
  } catch {
    // Value reads keep the old falsy `''` so truthiness guards still skip a non-JSON body (e.g. an HTML login page).
    return (shouldKeepRawText ? raw : '') as T;
  }
};
