import {
  CORE_TEST_URL,
  JSON_RESPONSE_INIT,
  sentHeaders,
  sentRequest,
  TOKEN_MOCK,
} from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { READABLE_CONFIG_FILE_TYPES } from '@/src/constants/config-file-core';
import { ConfigFileEntityType, ConfigFileFailureReason } from '@/src/types/config-file-entity';
import { ConfigFileApi } from '../config-file-api';
import { CONFIG_FILE_SDK_OPS } from '../config-file-sdk-ops';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const BASE = `${CORE_TEST_URL}v1/admin/config/file`;

/** Every readable type with the path segment Core serves it under. */
const READABLE_TYPES: ConfigFileEntityType[] = [
  ConfigFileEntityType.Aliases,
  ConfigFileEntityType.Applications,
  ConfigFileEntityType.CatalogSchemas,
  ConfigFileEntityType.Interceptors,
  ConfigFileEntityType.Models,
  ConfigFileEntityType.Plugins,
  ConfigFileEntityType.Roles,
  ConfigFileEntityType.Routers,
  ConfigFileEntityType.Routes,
  ConfigFileEntityType.Schemas,
  ConfigFileEntityType.Settings,
  ConfigFileEntityType.Toolsets,
  ConfigFileEntityType.Translators,
];

/** [label, name, expected path segment]. The name is encoded once with `encodeURIComponent`. */
const NAMES: Array<[string, string, string]> = [
  ['a plain name', 'default', 'default'],
  ['a name with a separator', 'a/b', 'a%2Fb'],
  ['a name with a space', 'a b', 'a%20b'],
  ['a name with : # ? % and +', 'a:b#c?d%e+f', 'a%3Ab%23c%3Fd%25e%2Bf'],
  ['a non-ASCII name', 'é/ü', '%C3%A9%2F%C3%BC'],
];

describe('Server :: Core :: ConfigFileApi', () => {
  const instance = new ConfigFileApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('every readable type has an SDK operation pair, and Keys has none', () => {
    expect([...READABLE_CONFIG_FILE_TYPES].sort()).toEqual([...READABLE_TYPES].sort());
    for (const type of READABLE_CONFIG_FILE_TYPES) {
      expect(CONFIG_FILE_SDK_OPS[type]).toBeDefined();
    }
    expect(CONFIG_FILE_SDK_OPS[ConfigFileEntityType.Keys]).toBeUndefined();
  });

  test.each(READABLE_TYPES)('listNames sends GET v1/admin/config/file/%s and returns the names', async (type) => {
    fetch.mockResponseOnce(JSON.stringify({ items: [{ name: 'first' }, { name: 'second' }] }), JSON_RESPONSE_INIT);

    const result = await instance.listNames(TOKEN_MOCK, type);

    const request = sentRequest(fetch);
    expect(request.url).toBe(`${BASE}/${type}`);
    expect(request.method).toBe('GET');
    expect(request.body).toBeNull();
    expect(Object.fromEntries(sentHeaders(fetch))).toEqual({
      accept: 'application/json',
      authorization: `Bearer ${TOKEN_MOCK?.access_token}`,
    });
    expect(result.success && result.data).toEqual(['first', 'second']);
  });

  test.each(READABLE_TYPES)('getEntity sends GET v1/admin/config/file/%s/{name}', async (type) => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'default', endpoint: 'http://x' }), JSON_RESPONSE_INIT);

    const result = await instance.getEntity(TOKEN_MOCK, type, 'default');

    const request = sentRequest(fetch);
    expect(request.url).toBe(`${BASE}/${type}/default`);
    expect(request.method).toBe('GET');
    expect(request.body).toBeNull();
    expect(result.success && result.data).toEqual({ name: 'default', endpoint: 'http://x' });
  });

  test.each(NAMES)('getEntity encodes the name once for %s', async (_label, name, encoded) => {
    fetch.mockResponseOnce(JSON.stringify({ name }), JSON_RESPONSE_INIT);

    await instance.getEntity(TOKEN_MOCK, ConfigFileEntityType.Interceptors, name);

    expect(sentRequest(fetch).url).toBe(`${BASE}/interceptors/${encoded}`);
  });

  test('listNames returns an empty list for an empty population', async () => {
    fetch.mockResponseOnce(JSON.stringify({ items: [] }), JSON_RESPONSE_INIT);

    const result = await instance.listNames(TOKEN_MOCK, ConfigFileEntityType.Roles);

    expect(result.success && result.data).toEqual([]);
  });

  test.each([
    [403, 'Forbidden'],
    [404, 'Not found'],
    [500, 'boom'],
  ])('listNames reports a %s as a failure rather than an empty list', async (status, body) => {
    fetch.mockResponseOnce(body, { status });

    const result = await instance.listNames(TOKEN_MOCK, ConfigFileEntityType.Roles);

    expect(result.success).toBe(false);
    expect(!result.success && result.failure.reason).toBe(ConfigFileFailureReason.RequestFailed);
    expect(!result.success && result.failure.status).toBe(status);
  });

  // The parser was written from Core's source, not a sampled response. If the real envelope differs,
  // treating it as an empty population would hide half the options behind a silent pass.
  test('listNames reports a body that is not the documented items envelope as a failure', async () => {
    fetch.mockResponseOnce(JSON.stringify({ items: { first: {} } }), JSON_RESPONSE_INIT);

    const result = await instance.listNames(TOKEN_MOCK, ConfigFileEntityType.Interceptors);

    expect(result.success).toBe(false);
    expect(!result.success && result.failure.reason).toBe(ConfigFileFailureReason.RequestFailed);
  });

  test('listNames reports a plain-text body as a failure rather than an empty list', async () => {
    fetch.mockResponseOnce('not json at all', { headers: { 'content-type': 'text/plain' } });

    const result = await instance.listNames(TOKEN_MOCK, ConfigFileEntityType.Interceptors);

    expect(result.success).toBe(false);
    expect(!result.success && result.failure.reason).toBe(ConfigFileFailureReason.RequestFailed);
  });

  test('getEntity reports a 404 distinguishably, since callers branch on it', async () => {
    fetch.mockResponseOnce('Not found', { status: 404 });

    const result = await instance.getEntity(TOKEN_MOCK, ConfigFileEntityType.Settings, 'global');

    expect(!result.success && result.failure.status).toBe(404);
  });

  test('getEntity reads the settings singleton by its fixed global name', async () => {
    fetch.mockResponseOnce(JSON.stringify({ name: 'global' }), JSON_RESPONSE_INIT);

    await instance.getEntity(TOKEN_MOCK, ConfigFileEntityType.Settings, 'global');

    expect(sentRequest(fetch).url).toBe(`${BASE}/settings/global`);
  });

  test('listNames refuses Keys without issuing a request', async () => {
    const result = await instance.listNames(TOKEN_MOCK, ConfigFileEntityType.Keys);

    expect(fetch.mock.calls).toHaveLength(0);
    expect(!result.success && result.failure.reason).toBe(ConfigFileFailureReason.TypeNotReadable);
  });

  test('getEntity refuses Keys without issuing a request', async () => {
    const result = await instance.getEntity(TOKEN_MOCK, ConfigFileEntityType.Keys, 'some-key');

    expect(fetch.mock.calls).toHaveLength(0);
    expect(!result.success && result.failure.reason).toBe(ConfigFileFailureReason.TypeNotReadable);
  });
});
