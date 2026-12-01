import { lookup } from 'node:dns/promises';
import { type LookupFunction, isIP } from 'node:net';

import { Agent, fetch as undiciFetch } from 'undici';

import { errorObjLog } from '@/src/server/logger';
import { buildFilenameDisposition, getContentType } from '@/src/utils/api/create-stream-request';

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:']);

const isPrivateIpv4 = (ip: string): boolean => {
  const [a = 0, b = 0] = ip.split('.').map(Number);
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
};

const isPrivateIpv6 = (ip: string): boolean => {
  const value = ip.toLowerCase();
  if (value === '::' || value === '::1') {
    return true;
  }
  const mappedDotted = value.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mappedDotted?.[1]) {
    return isPrivateIpv4(mappedDotted[1]);
  }
  // `new URL` normalizes IPv4-mapped addresses to hex groups (`::ffff:7f00:1`).
  const mappedHex = value.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (mappedHex?.[1] && mappedHex[2]) {
    const high = parseInt(mappedHex[1], 16);
    const low = parseInt(mappedHex[2], 16);
    return isPrivateIpv4(`${high >> 8}.${high & 255}.${low >> 8}.${low & 255}`);
  }
  return value.startsWith('fc') || value.startsWith('fd') || value.startsWith('fe80');
};

const isPrivateAddress = (ip: string): boolean => (isIP(ip) === 4 ? isPrivateIpv4(ip) : isPrivateIpv6(ip));

/**
 * Accepts only public http(s) hosts, so the proxy cannot be used to reach internal services.
 * Rejects early with a clear 400; the check that actually binds the connection is `publicOnlyLookup`.
 */
export const isPublicHttpUrl = async (rawUrl: string): Promise<URL | null> => {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return null;
  }
  if (!ALLOWED_PROTOCOLS.has(url.protocol)) {
    return null;
  }

  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (host.toLowerCase() === 'localhost') {
    return null;
  }
  try {
    const addresses = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
    return addresses.length > 0 && addresses.every(({ address }) => !isPrivateAddress(address)) ? url : null;
  } catch {
    return null;
  }
};

/**
 * Resolves the host at connect time and refuses non-public addresses. `isPublicHttpUrl` resolves the
 * host separately, so on its own it leaves a gap in which DNS can be swapped to an internal address
 * (DNS rebinding); validating inside the socket's own lookup leaves no gap. IP-literal hosts skip
 * the lookup, which is why `isPublicHttpUrl` still checks them.
 */
export const publicOnlyLookup: LookupFunction = (hostname, options, callback) => {
  void (async () => {
    try {
      const addresses = await lookup(hostname, { all: true });
      const [first] = addresses;
      if (!first || addresses.some(({ address }) => isPrivateAddress(address))) {
        callback(new Error('Host resolves to a non-public address'), '');
        return;
      }
      if (options.all) {
        callback(null, addresses);
        return;
      }
      callback(null, first.address, first.family);
    } catch (e) {
      callback(e as Error, '');
    }
  })();
};

const publicOnlyAgent = new Agent({ connect: { lookup: publicOnlyLookup } });

/**
 * Streams an external file through the app's own origin, so the browser can preview it without
 * the remote host sending CORS headers and can download it via `Content-Disposition: attachment`.
 */
export const streamExternalFile = async (rawUrl: string, isPreview: boolean): Promise<Response> => {
  const url = await isPublicHttpUrl(rawUrl);
  if (!url) {
    return new Response('Invalid file URL', { status: 400 });
  }

  try {
    // Redirects are refused: a redirect target would bypass the public-host check above.
    const res = await undiciFetch(url, { redirect: 'error', dispatcher: publicOnlyAgent });
    // Every upstream failure is a 502, so an upstream 401/404 is never read as this route's own result.
    if (!res.ok || !res.body) {
      return new Response('Failed to load file', { status: 502 });
    }

    const fileName = decodeURIComponent(url.pathname.split('/').pop() || 'file');
    const headers = new Headers();
    const contentType = res.headers.get('Content-Type') || getContentType(fileName);
    if (contentType) {
      headers.set('Content-Type', contentType);
    }
    headers.set('Content-Disposition', isPreview ? 'inline' : `attachment; ${buildFilenameDisposition(fileName)}`);
    return new Response(res.body as ReadableStream, { headers });
  } catch (e) {
    errorObjLog(e, 'External file request failed');
    return new Response('Failed to load file', { status: 502 });
  }
};
