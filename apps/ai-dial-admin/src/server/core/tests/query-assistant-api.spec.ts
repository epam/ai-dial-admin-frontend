import { QueryAssistantRole } from '@/src/models/analytics/query-assistant';
import {
  CORE_TEST_URL,
  JSON_RESPONSE_INIT,
  sentHeaders,
  sentRequest,
  TOKEN_MOCK,
} from '@/src/utils/tests/mock/api.mock';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import createFetchMock from 'vitest-fetch-mock';

import { QueryAssistantApi } from '../query-assistant-api';

const fetch = createFetchMock(vi);
fetch.enableMocks();

const BASE = `${CORE_TEST_URL}openai/deployments`;
const SUFFIX = 'chat/completions?api-version=2024-10-21';
const DEPLOYMENT = 'applications/public/query-helper__0.0.1';
const MESSAGES = [{ role: QueryAssistantRole.User, content: 'total cost by deployment' }];

/** [label, deployment, expected path segment]. The id is encoded once with `encodeURIComponent`, `/` included. */
const DEPLOYMENTS: Array<[string, string, string]> = [
  ['a plain id', 'dep', 'dep'],
  ['an id with slashes', DEPLOYMENT, 'applications%2Fpublic%2Fquery-helper__0.0.1'],
  ['an id with a space', 'a b', 'a%20b'],
  ['an id with : # ? % and +', 'a:b#c?d%e+f', 'a%3Ab%23c%3Fd%25e%2Bf'],
  ['a non-ASCII id', 'é/ü', '%C3%A9%2F%C3%BC'],
];

describe('Server :: Core :: QueryAssistantApi', () => {
  const instance = new QueryAssistantApi({ host: CORE_TEST_URL });

  beforeEach(() => {
    fetch.resetMocks();
  });

  test('chatCompletion posts to the deployment chat-completions endpoint with the exact header set', async () => {
    fetch.mockResponseOnce(JSON.stringify({ choices: [] }), JSON_RESPONSE_INIT);

    await instance.chatCompletion(MESSAGES, DEPLOYMENT, TOKEN_MOCK);

    const request = sentRequest(fetch);
    expect(request.method).toBe('POST');
    expect(request.url).toBe(`${BASE}/applications%2Fpublic%2Fquery-helper__0.0.1/${SUFFIX}`);
    expect([...sentHeaders(fetch).entries()].sort()).toEqual([
      ['accept', 'application/json'],
      ['authorization', 'Bearer access_token_mock'],
      ['content-type', 'application/json'],
    ]);
  });

  test('chatCompletion sends the messages with stream:false and nothing else', async () => {
    fetch.mockResponseOnce(JSON.stringify({ choices: [] }), JSON_RESPONSE_INIT);

    await instance.chatCompletion(MESSAGES, 'dep', TOKEN_MOCK);

    expect(JSON.parse(await sentRequest(fetch).text())).toEqual({ messages: MESSAGES, stream: false });
  });

  test.each(DEPLOYMENTS)('chatCompletion encodes %s once', async (_label, deployment, encoded) => {
    fetch.mockResponseOnce(JSON.stringify({ choices: [] }), JSON_RESPONSE_INIT);

    await instance.chatCompletion(MESSAGES, deployment, TOKEN_MOCK);

    expect(sentRequest(fetch).url).toBe(`${BASE}/${encoded}/${SUFFIX}`);
  });

  test('chatCompletion resolves to the success envelope carrying Core body unchanged', async () => {
    const body = {
      choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: '```sql\nSELECT 1\n```' } }],
    };
    fetch.mockResponseOnce(JSON.stringify(body), {
      ...JSON_RESPONSE_INIT,
      headers: { 'content-type': 'application/json', etag: 'e1' },
    });

    const res = await instance.chatCompletion(MESSAGES, DEPLOYMENT, TOKEN_MOCK);

    expect(res).toEqual({ success: true, response: body, etag: 'e1' });
  });

  test.each([
    [403, '{"error":{"message":"no"}}', 'no', 'Forbidden'],
    [404, 'nope', 'nope', 'Not Found'],
    [500, '{"error":"x"}', 'Error status: 500', 'x'],
  ])('chatCompletion reports a %s as a failure envelope with the request id', async (status, body, message, header) => {
    fetch.mockResponseOnce(body, { status, headers: { 'content-type': 'application/json', traceparent: 'tp-1' } });

    const res = await instance.chatCompletion(MESSAGES, DEPLOYMENT, TOKEN_MOCK);

    expect(res).toEqual({
      success: false,
      status,
      errorMessage: message,
      errorHeader: header,
      requestId: 'tp-1',
      etag: undefined,
    });
  });

  test('chatCompletion reports a 200 body carrying an error as a failure', async () => {
    fetch.mockResponseOnce(JSON.stringify({ error: 'Overloaded', message: 'model overloaded' }), JSON_RESPONSE_INIT);

    const res = await instance.chatCompletion(MESSAGES, DEPLOYMENT, TOKEN_MOCK);

    expect(res.success).toBe(false);
    expect(res.status).toBe(200);
    expect(res.errorMessage).toBe('model overloaded');
  });

  test('chatCompletion resolves an aborted request to the cancelled envelope', async () => {
    fetch.mockRejectOnce(new DOMException('Aborted', 'AbortError'));

    const res = await instance.chatCompletion(MESSAGES, DEPLOYMENT, TOKEN_MOCK);

    expect(res).toEqual({ success: false, status: 0, errorMessage: 'Request cancelled' });
  });
});
