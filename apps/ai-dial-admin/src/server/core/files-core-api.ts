import { DEFAULT_LIST_LIMIT } from '@/src/constants/assets-core';
import { Token } from '@/src/models/auth';
import { DialFile } from '@/src/models/dial/file';
import { ServerActionResponse } from '@/src/models/server-action';
import { encodeCorePath } from '@/src/server/publications/path';
import { ResourceType } from '@/src/types/resource-type';
import { createHeadersForCreate, createIfMatchHeaders } from './asset-headers';
import { splitBucketPath } from './asset-sdk-ops';
import { CoreApi } from './core-api';
import { BucketPath, FileMetadataQuery } from './models';
import { asSdkMultipartBody } from './sdk-multipart';

/**
 * Core's `v1/files` client. Every call goes through the SDK with the path encoded by `encodeCorePath` (the SDK encodes
 * nothing) and its first segment split off as the bucket; a path that is only a bucket is sent with a trailing `/`.
 */
export class FilesCoreApi extends CoreApi {
  /**
   * Reads a file/folder metadata node (`GET /v1/metadata/files/{path}`). Files are not
   * versioned, so this carries `contentType`/`contentLength` instead of a `__version` suffix.
   */
  getFileMetadata(token: Token, path: string, recursive = false, nextToken?: string): Promise<DialFile | null> {
    // Key order is the query order. Core reads the continuation marker from the `token` query param but returns it
    // as `nextToken` in the response body - sending it back as `nextToken` is ignored and Core re-serves the first
    // page forever.
    const query: FileMetadataQuery = {
      recursive,
      permissions: false,
      limit: DEFAULT_LIST_LIMIT,
      ...(nextToken && { token: nextToken }),
    };
    const { bucket, path: rest } = splitFilePath(path);
    return this.sdkGet<DialFile>(token, (init) =>
      this.sdk.getFileMetadata(bucket, rest, { ...init, params: { query } }),
    );
  }

  /** Streams a file's content (`GET /v1/files/{path}`). */
  downloadFile(token: Token, path: string, fileName: string): Promise<Response> {
    return this.streamFile(token, path, fileName, false);
  }

  /** Streams a file's content for inline preview (`GET /v1/files/{path}`). */
  previewFile(token: Token, path: string, fileName: string): Promise<Response> {
    return this.streamFile(token, path, fileName, true);
  }

  /**
   * Uploads a single file (`PUT /v1/files/{path}`, multipart). Defaults to OVERRIDE semantics
   * (the shape the existing publications file-staging flow relies on); pass
   * `{ overwrite: false }` to instead reject with a precondition-failed response when the
   * target already exists (used by import's SKIP conflict-resolution policy).
   */
  uploadFile(
    token: Token,
    path: string,
    file: File,
    options: { overwrite?: boolean } = {},
  ): Promise<ServerActionResponse> {
    const form = new FormData();
    form.append('file', file);
    const overwrite = options.overwrite ?? true;
    const headers = createHeadersForCreate(overwrite);
    const { bucket, path: rest } = splitFilePath(path);
    return this.sdkAction(
      token,
      (init) => this.sdk.uploadFile(bucket, rest, { ...init, body: asSdkMultipartBody(form) }),
      headers,
    );
  }

  /**
   * Deletes a file (`DELETE /v1/files/{path}`). Requires a real etag and always sends
   * `If-Match` — the admin backend's `FileService.delete` silently ignored its etag
   * parameter and sent no conditional header at all; this is the deliberate bugfix
   * (design D5) rather than a like-for-like port.
   */
  deleteFile(token: Token, path: string, etag: string): Promise<ServerActionResponse> {
    if (!etag) {
      return Promise.reject(
        new Error('deleteFile requires a concrete etag — the admin backend silently ignored a missing one.'),
      );
    }
    const { bucket, path: rest } = splitFilePath(path);
    return this.sdkDelete(token, (init) => this.sdk.deleteFile(bucket, rest, init), createIfMatchHeaders(etag));
  }

  private streamFile(token: Token, path: string, fileName: string, isPreview: boolean): Promise<Response> {
    const { bucket, path: rest } = splitFilePath(path);
    return this.sdkStream(token, (init) => this.sdk.downloadFile(bucket, rest, init), fileName, isPreview);
  }
}

const splitFilePath = (path: string): BucketPath => splitBucketPath(encodeCorePath(path), ResourceType.FILE);
