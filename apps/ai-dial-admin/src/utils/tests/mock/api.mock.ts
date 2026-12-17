import { Token } from '@/src/models/auth';

export const TEST_URL = 'test/';
// SDK-backed Core calls build a `Request`, which rejects a relative URL such as `TEST_URL`.
export const CORE_TEST_URL = 'http://core.test/';
export const ANALYTICS_TEST_URL = 'http://analytics.test/';
export const RESPONSE_MOCK = { success: true };
export const TOKEN_MOCK = {
  access_token: 'access_token_mock',
  token: 'access_token_mock',
} as unknown as Token;

export const JSON_RESPONSE_INIT = { headers: { 'content-type': 'application/json' } };

interface FetchCallsMock {
  mock: { calls: Array<[unknown, RequestInit?]> };
}

/** The `Request` the SDK built for call `index`: `openapi-fetch` hands `coreFetch` a `Request`, not a URL string. */
export const sentRequest = (fetchMock: FetchCallsMock, index = 0): Request => fetchMock.mock.calls[index][0] as Request;

/** `coreFetch` sends its own headers (the request's plus a default `Accept`) as the init, which replace the request's. */
export const sentHeaders = (fetchMock: FetchCallsMock, index = 0): Headers =>
  new Headers(fetchMock.mock.calls[index][1]?.headers);

/** [label, id, expected single-encoded form]: ids a schema `$id` or entity name may carry. */
export const SPECIAL_CHARACTER_IDS: Array<[string, string, string]> = [
  ['a URL id', 'https://host/agent', 'https%3A%2F%2Fhost%2Fagent'],
  ['an id with a space', 'https://host/a b', 'https%3A%2F%2Fhost%2Fa%20b'],
  ['an id with : / # ? % and +', 'a:b/c#d?e%f+g', 'a%3Ab%2Fc%23d%3Fe%25f%2Bg'],
  ['a non-ASCII id', 'é/ü', '%C3%A9%2F%C3%BC'],
];
