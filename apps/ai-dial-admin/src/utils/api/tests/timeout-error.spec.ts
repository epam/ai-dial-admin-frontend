import { describe, expect, test } from 'vitest';

import { isTimeoutError } from '@/src/utils/api/timeout-error';

const fetchFailed = (cause?: unknown): TypeError => new TypeError('fetch failed', { cause });

describe('Utils :: api :: isTimeoutError', () => {
  test('is true for a DOMException TimeoutError, as AbortSignal.timeout rejects with', () => {
    expect(isTimeoutError(new DOMException('timed out', 'TimeoutError'))).toBe(true);
  });

  test('is true for any object named TimeoutError', () => {
    expect(isTimeoutError({ name: 'TimeoutError' })).toBe(true);
  });

  test('is true for an Error named TimeoutError', () => {
    const error = new Error('timed out');
    error.name = 'TimeoutError';
    expect(isTimeoutError(error)).toBe(true);
  });

  test.each(['UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT'])(
    'is true for a fetch failure caused by %s',
    (code) => {
      expect(isTimeoutError(fetchFailed({ code }))).toBe(true);
    },
  );

  test('is false for a fetch failure with another cause code', () => {
    expect(isTimeoutError(fetchFailed({ code: 'ECONNREFUSED' }))).toBe(false);
  });

  test('is false for a fetch failure without a cause', () => {
    expect(isTimeoutError(fetchFailed())).toBe(false);
  });

  test('is false for a cause without a code', () => {
    expect(isTimeoutError(fetchFailed({ message: 'x' }))).toBe(false);
  });

  test('is false for a non-string cause code', () => {
    expect(isTimeoutError(fetchFailed({ code: 42 }))).toBe(false);
  });

  test('is false for an AbortError', () => {
    expect(isTimeoutError(new DOMException('Aborted', 'AbortError'))).toBe(false);
  });

  test.each([
    ['string', 'TimeoutError'],
    ['null', null],
    ['undefined', undefined],
    ['object without a name', {}],
    ['number', 504],
  ])('is false for a %s', (_, value) => {
    expect(isTimeoutError(value)).toBe(false);
  });
});
