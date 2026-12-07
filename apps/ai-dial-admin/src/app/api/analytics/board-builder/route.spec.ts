import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  BoardBuilderErrorCode,
  BoardBuilderPhase,
  BoardBuilderStep,
  BoardCheckRule,
} from '@/src/models/analytics/board-builder';
import { runPhase } from '@/src/server/board-builder/run-phase';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';
import { TOKEN_MOCK } from '@/src/utils/tests/mock/api.mock';

import { POST } from './route';

vi.mock('@/src/utils/auth/auth-request');
vi.mock('@/src/utils/env/get-auth-toggle');
vi.mock('@/src/server/board-builder/run-phase');

const BODY = { phase: BoardBuilderPhase.Understand, message: 'Why did costs go up?', state: {} };
const OUTCOME = {
  result: { phase: 'understand' },
  reviewed: false,
  attempts: 1,
  usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
};

const makeRequest = (body: unknown, signal?: AbortSignal) =>
  new NextRequest('http://localhost/api/analytics/board-builder', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
    signal,
  });

describe('POST /api/analytics/board-builder', () => {
  beforeEach(() => {
    vi.mocked(getUserToken).mockResolvedValue(TOKEN_MOCK);
    vi.mocked(getIsEnableAuthToggle).mockReturnValue(true);
    vi.mocked(runPhase).mockImplementation(async ({ onProgress }) => {
      onProgress({ step: BoardBuilderStep.CallingBuilder, attempt: 1 });
      return { outcome: OUTCOME as never };
    });
  });

  test('refuses an unauthenticated request without running a phase', async () => {
    vi.mocked(getUserToken).mockResolvedValue(undefined);
    const response = await POST(makeRequest(BODY));
    expect(response.status).toBe(401);
    expect(runPhase).not.toHaveBeenCalled();
  });

  test('streams progress, then the result, and closes', async () => {
    const response = await POST(makeRequest(BODY));
    expect(response.headers.get('content-type')).toBe('text/event-stream');
    expect(await response.text()).toBe(
      `event: progress\ndata: ${JSON.stringify({ step: 'calling_builder', attempt: 1 })}\n\n` +
        `event: result\ndata: ${JSON.stringify(OUTCOME)}\n\n`,
    );
    expect(runPhase).toHaveBeenCalledWith(expect.objectContaining({ request: BODY, token: TOKEN_MOCK }));
  });

  test('streams a single error event when the builder is not configured', async () => {
    const error = {
      code: BoardBuilderErrorCode.NotConfigured,
      reasons: [{ target: 'builder', rule: BoardCheckRule.Contract, detail: 'The board builder is not configured.' }],
    };
    vi.mocked(runPhase).mockResolvedValue({ error });
    expect(await (await POST(makeRequest(BODY))).text()).toBe(`event: error\ndata: ${JSON.stringify(error)}\n\n`);
  });

  test('streams the invalid-request error for a phase without its prerequisite state', async () => {
    const error = {
      code: BoardBuilderErrorCode.InvalidRequest,
      reasons: [
        { target: 'request', rule: BoardCheckRule.Contract, detail: 'Build needs the confirmed Propose output.' },
      ],
    };
    vi.mocked(runPhase).mockResolvedValue({ error });
    const text = await (await POST(makeRequest({ ...BODY, phase: BoardBuilderPhase.Build }))).text();
    expect(text).toBe(`event: error\ndata: ${JSON.stringify(error)}\n\n`);
  });

  test('streams an error event instead of ending silently when the phase throws', async () => {
    vi.mocked(runPhase).mockRejectedValue(new TypeError('fetch failed'));
    const error = {
      code: BoardBuilderErrorCode.BuilderFailed,
      reasons: [{ target: 'server', rule: BoardCheckRule.Contract, detail: 'The phase stopped on a server error.' }],
    };
    expect(await (await POST(makeRequest(BODY))).text()).toBe(`event: error\ndata: ${JSON.stringify(error)}\n\n`);
  });

  test('passes an aborted signal to the phase when the client disconnects', async () => {
    const client = new AbortController();
    vi.mocked(runPhase).mockImplementation(async ({ signal }) => {
      client.abort();
      expect(signal.aborted).toBe(true);
      return { error: { code: BoardBuilderErrorCode.Cancelled, reasons: [] } };
    });
    expect(await (await POST(makeRequest(BODY, client.signal))).text()).toBe('');
  });
});
