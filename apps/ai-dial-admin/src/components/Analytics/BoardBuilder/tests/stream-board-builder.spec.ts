import { beforeEach, describe, expect, test, vi } from 'vitest';

import {
  streamBoardBuilder,
  toRequestFailure,
} from '@/src/components/Analytics/BoardBuilder/utils/stream-board-builder';
import { ApiRoute } from '@/src/constants/api-routes';
import { BoardBuilderPhase, BoardBuilderStep } from '@/src/models/analytics/board-builder';

const REQUEST = { phase: BoardBuilderPhase.Understand, message: 'Why?', state: {} };
const RESULT = { phase: BoardBuilderPhase.Understand, understood_as: 'What?' };

const streamResponse = (chunks: string[], init: ResponseInit = {}) =>
  new Response(
    new ReadableStream({
      start(controller) {
        chunks.forEach((chunk) => controller.enqueue(new TextEncoder().encode(chunk)));
        controller.close();
      },
    }),
    { status: 200, headers: { 'content-type': 'text/event-stream' }, ...init },
  );

const handlers = () => ({ onProgress: vi.fn(), onResult: vi.fn(), onError: vi.fn() });

describe('streamBoardBuilder', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });

  test('posts the request and dispatches progress and the result, even when an event spans two chunks', async () => {
    const progress = `event: progress\ndata: ${JSON.stringify({ step: BoardBuilderStep.CallingBuilder, attempt: 1 })}\n\n`;
    const result = `event: result\ndata: ${JSON.stringify({ result: RESULT, reviewed: false, attempts: 1 })}\n\n`;
    vi.mocked(fetch).mockResolvedValue(streamResponse([progress + result.slice(0, 20), result.slice(20)]));
    const spies = handlers();

    await streamBoardBuilder(REQUEST, new AbortController().signal, spies, 'failed');

    expect(fetch).toHaveBeenCalledWith(
      ApiRoute.AnalyticsBoardBuilder,
      expect.objectContaining({ method: 'POST', body: JSON.stringify(REQUEST) }),
    );
    expect(spies.onProgress).toHaveBeenCalledWith({ step: BoardBuilderStep.CallingBuilder, attempt: 1 });
    expect(spies.onResult).toHaveBeenCalledWith(RESULT);
    expect(spies.onError).not.toHaveBeenCalled();
  });

  test('dispatches an error event', async () => {
    const error = { code: 'phase_failed', reasons: [] };
    vi.mocked(fetch).mockResolvedValue(streamResponse([`event: error\ndata: ${JSON.stringify(error)}\n\n`]));
    const spies = handlers();

    await streamBoardBuilder(REQUEST, new AbortController().signal, spies, 'failed');

    expect(spies.onError).toHaveBeenCalledWith(error);
  });

  test('reports a non-stream answer as a request failure', async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response('{"error":"unauthorized"}', { status: 401, headers: { 'content-type': 'application/json' } }),
    );
    const spies = handlers();

    await streamBoardBuilder(REQUEST, new AbortController().signal, spies, 'failed');

    expect(spies.onError).toHaveBeenCalledWith(toRequestFailure('failed'));
  });

  test('rejects when the request is aborted', async () => {
    vi.mocked(fetch).mockRejectedValue(new DOMException('aborted', 'AbortError'));

    await expect(streamBoardBuilder(REQUEST, new AbortController().signal, handlers(), 'failed')).rejects.toThrow();
  });
});
