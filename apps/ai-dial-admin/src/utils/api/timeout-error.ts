/**
 * The `cause.code` values of undici's own timeouts. Node's `fetch` reports each of them as a `TypeError: fetch failed`
 * whose `cause` carries the code, not as a `TimeoutError`.
 */
const UNDICI_TIMEOUT_CODES = new Set(['UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT']);

/**
 * Whether a failed request timed out: a `TimeoutError` (from `AbortSignal.timeout`), or a `fetch` failure whose
 * `cause` is one of undici's connect, headers or body timeouts. Matched by `name`, as `runSdkCall` matches an
 * `AbortError`, so a `DOMException` counts in every runtime, including one where it does not extend `Error`.
 */
export const isTimeoutError = (error: unknown): boolean => {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const { name, cause } = error as { name?: unknown; cause?: unknown };
  if (name === 'TimeoutError') {
    return true;
  }

  const code = (cause as { code?: unknown } | null | undefined)?.code;
  return typeof code === 'string' && UNDICI_TIMEOUT_CODES.has(code);
};
