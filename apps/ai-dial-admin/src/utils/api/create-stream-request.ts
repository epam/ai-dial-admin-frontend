import { contentTypes } from '@/src/constants/file';

import { Token } from '@/src/models/auth';
import { errorObjLog } from '@/src/server/logger';
import { getAuthorizationHeader } from '@/src/utils/auth/api-headers';
import { getFileNameFromContentDisposition } from './get-file-name';
import { sendRequest } from './send-request';

export const streamRequest = async (
  url: string,
  fileName: string,
  token?: Token,
  isPreview?: boolean,
): Promise<Response> => {
  try {
    const res = await sendRequest(url, 'GET', getAuthorizationHeader(token));
    return toStreamResponse(res, fileName, isPreview);
  } catch (e) {
    errorObjLog(e, 'Stream request failed');
    return new Promise(() => null);
  }
};

/**
 * Shapes an upstream download response for the browser, shared by `streamRequest` and the Core SDK stream path.
 */
export const toStreamResponse = (res: Response, fileName: string, isPreview?: boolean): Response => {
  // Forward an upstream failure as-is: streaming its (empty) body under a 200 and the file's
  // content type makes the client report an empty/corrupt file instead of the real error.
  if (!res.ok) {
    return new Response(null, { status: res.status });
  }
  const reader = res.body as ReadableStream<Uint8Array>;
  const stream = createReadableStream(reader);
  const headers = new Headers();
  const resolvedFileName = getFileNameFromContentDisposition(res.headers.get('Content-Disposition')) || fileName;
  const upstreamType = res.headers.get('Content-Type');
  // A preview is rendered by the browser, and every response carries `nosniff`: an image or PDF that Core hands
  // back as a generic `application/octet-stream` would not display, so such a type is replaced by the file's own.
  const isGenericType = !upstreamType || upstreamType.toLowerCase().startsWith('application/octet-stream');
  // Browsers download text/markdown even with inline disposition; preview it as plain text.
  const contentType =
    isPreview && resolvedFileName.toLowerCase().endsWith('.md')
      ? 'text/plain; charset=utf-8'
      : (isPreview && isGenericType ? getContentType(resolvedFileName) : null) ||
        upstreamType ||
        getContentType(resolvedFileName);
  if (contentType) {
    headers.append('Content-Type', contentType);
  }

  headers.append(
    'Content-Disposition',
    isPreview ? 'inline' : `attachment; ${buildFilenameDisposition(resolvedFileName)}`,
  );
  return new Response(stream, { headers });
};

export const createReadableStream = (stream: ReadableStream<Uint8Array>): ReadableStream => {
  return new ReadableStream({
    start(controller) {
      const reader = stream.getReader();

      function push() {
        reader
          .read()
          .then(({ done, value }) => {
            if (done) {
              controller.close();
              return;
            }
            controller.enqueue(value);
            return push();
          })
          .catch((err) => {
            controller.error(err);
          });
      }

      push();
    },
  });
};

export const getContentType = (fileName: string): string | null => {
  const extension = fileName.split('.').pop()?.toLowerCase();

  if (extension && contentTypes[`.${extension}`]) {
    return contentTypes[`.${extension}`];
  }

  return null;
};

/**
 * Builds the `filename=`/`filename*=` pair for a `Content-Disposition` header (RFC 6266/5987).
 * `Headers` values must be Latin1-only (the Fetch API converts them to a `ByteString`) — any
 * character outside that range (e.g. `™`, U+2122) throws at `headers.append(...)` otherwise.
 * The ASCII fallback substitutes such characters; `filename*=UTF-8''<percent-encoded>` carries
 * the exact name for clients that support it.
 */
export const buildFilenameDisposition = (fileName: string): string => {
  const asciiFileName = fileName.replace(/[^\x20-\x7E]/g, '_').replace(/"/g, "'");
  const encodedFileName = encodeURIComponent(fileName);
  return `filename="${asciiFileName}"; filename*=UTF-8''${encodedFileName}`;
};
