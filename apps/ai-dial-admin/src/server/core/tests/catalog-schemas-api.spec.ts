import {
  CORE_TEST_URL,
  JSON_RESPONSE_INIT,
  sentHeaders,
  sentRequest,
  SPECIAL_CHARACTER_IDS,
  TOKEN_MOCK,
} from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { CatalogSchemasApi } from '../catalog-schemas-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

describe('Server :: Core :: CatalogSchemasApi', () => {
  const instance = new CatalogSchemasApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('listSchemas sends GET v1/catalog_schemas/schemas with the exact headers and no body', async () => {
    fetch.mockResponseOnce(JSON.stringify([]), JSON_RESPONSE_INIT);

    await instance.listSchemas(TOKEN_MOCK);

    const request = sentRequest(fetch);
    expect(request.url).toBe(`${CORE_TEST_URL}v1/catalog_schemas/schemas`);
    expect(request.method).toBe('GET');
    expect(request.body).toBeNull();
    expect(Object.fromEntries(sentHeaders(fetch))).toEqual({
      accept: 'application/json',
      authorization: `Bearer ${TOKEN_MOCK?.access_token}`,
    });
  });

  test('listSchemas returns the option rows Core sends', async () => {
    const options = [{ $id: 'https://host/agent', 'dial:catalogDisplayName': 'Agent card' }];
    fetch.mockResponseOnce(JSON.stringify(options), JSON_RESPONSE_INIT);

    const result = await instance.listSchemas(TOKEN_MOCK);

    expect(result.success).toBeTruthy();
    expect(result.response).toEqual(options);
  });

  test.each(SPECIAL_CHARACTER_IDS)(
    'schema sends GET v1/catalog_schemas/schema?id= for %s',
    async (_label, id, encoded) => {
      fetch.mockResponseOnce(JSON.stringify({ $id: id }), JSON_RESPONSE_INIT);

      const result = await instance.schema(TOKEN_MOCK, id);

      const request = sentRequest(fetch);
      expect(request.url).toBe(`${CORE_TEST_URL}v1/catalog_schemas/schema?id=${encoded}`);
      expect(request.method).toBe('GET');
      expect(result.success).toBe(true);
    },
  );

  test.each([
    [403, 'Forbidden'],
    [404, 'Schema not found'],
    [500, 'boom'],
  ])('a %s read is reported rather than returned as an empty list', async (status, body) => {
    fetch.mockResponseOnce(body, { status });

    const result = await instance.schema(TOKEN_MOCK, 'https://host/missing');

    expect(result.success).toBeFalsy();
    expect(result.status).toBe(status);
  });
});
