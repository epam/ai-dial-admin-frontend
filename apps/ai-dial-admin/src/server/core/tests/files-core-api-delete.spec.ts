import { CORE_TEST_URL, TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { IF_MATCH } from '@/src/constants/api-headers';
import { FilesCoreApi } from '../files-core-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const sentRequest = (index = 0): Request => fetch.mock.calls[index][0] as unknown as Request;
/** `coreFetch` sends its own headers (the request's plus a default `Accept`) as the init, which replace the request's. */
const sentHeaders = (index = 0): Headers => new Headers(fetch.mock.calls[index][1]?.headers);

describe('Server :: Core :: FilesCoreApi :: deleteFile', () => {
  const instance = new FilesCoreApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('deleteFile rejects before calling Core when the etag is missing', async () => {
    await expect(instance.deleteFile(TOKEN_MOCK, 'bucket/f/doc.txt', '')).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });

  test('deleteFile sends If-Match when a concrete etag is supplied', async () => {
    fetch.mockResponseOnce('');

    const result = await instance.deleteFile(TOKEN_MOCK, 'bucket/f/my doc.txt', 'etag-1');

    expect(sentRequest().url).toBe(`${CORE_TEST_URL}v1/files/bucket/f/my%20doc.txt`);
    expect(sentRequest().method).toBe('DELETE');
    expect([...sentHeaders().keys()].sort()).toEqual(['accept', 'authorization', IF_MATCH.toLowerCase()].sort());
    expect(sentHeaders().get(IF_MATCH)).toBe('etag-1');
    expect(result).toMatchObject({ success: true, response: '' });
  });

  test.each([
    [403, 'Forbidden'],
    [404, 'Not Found'],
    [409, 'Conflict'],
    [500, 'Internal Server Error'],
  ])('a delete answered with %i resolves to a failed envelope', async (status, header) => {
    fetch.mockResponseOnce('Nope', { status });

    const result = await instance.deleteFile(TOKEN_MOCK, 'bucket/f/doc.txt', 'etag-1');

    expect(result).toMatchObject({ success: false, status, errorHeader: header, errorMessage: 'Nope' });
  });
});
