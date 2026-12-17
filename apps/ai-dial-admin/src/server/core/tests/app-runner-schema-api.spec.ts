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

import { AppRunnerSchemaApi } from '../app-runner-schema-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

describe('Server :: Core :: AppRunnerSchemaApi', () => {
  const instance = new AppRunnerSchemaApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test.each(SPECIAL_CHARACTER_IDS)(
    'resolvedSchema sends GET v1/application_type_schemas/schema?id= for %s',
    async (_l, id, encoded) => {
      fetch.mockResponseOnce(JSON.stringify({ $id: id }), JSON_RESPONSE_INIT);

      const result = await instance.resolvedSchema(TOKEN_MOCK, id);

      const request = sentRequest(fetch);
      expect(request.url).toBe(`${CORE_TEST_URL}v1/application_type_schemas/schema?id=${encoded}`);
      expect(request.method).toBe('GET');
      expect(request.body).toBeNull();
      expect(Object.fromEntries(sentHeaders(fetch))).toEqual({
        accept: 'application/json',
        authorization: `Bearer ${TOKEN_MOCK?.access_token}`,
      });
      expect(result.success).toBe(true);
      expect(result.response).toEqual({ $id: id });
    },
  );

  test.each([
    [403, 'Forbidden'],
    [404, 'Schema not found'],
    [500, 'boom'],
  ])('a %s read is reported as a failure carrying the status', async (status, body) => {
    fetch.mockResponseOnce(body, { status });

    const result = await instance.resolvedSchema(TOKEN_MOCK, 'https://host/missing');

    expect(result.success).toBe(false);
    expect(result.status).toBe(status);
  });
});
