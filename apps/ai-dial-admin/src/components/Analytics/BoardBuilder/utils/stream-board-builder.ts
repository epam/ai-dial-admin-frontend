import { BoardBuilderStreamHandlers } from '@/src/components/Analytics/BoardBuilder/models';
import { createSseParser, SseEvent } from '@/src/components/TryOut/utils/sse-parser';
import { ApiRoute } from '@/src/constants/api-routes';
import { APPLICATION_JSON_TYPE, SSE_STREAM_TYPE } from '@/src/constants/request-headers';
import {
  BoardBuilderError,
  BoardBuilderErrorCode,
  BoardBuilderEventType,
  BoardBuilderOutcome,
  BoardBuilderProgress,
  BoardBuilderRequest,
  BoardCheckRule,
} from '@/src/models/analytics/board-builder';

export const toRequestFailure = (detail: string): BoardBuilderError => ({
  code: BoardBuilderErrorCode.BuilderFailed,
  reasons: [{ target: 'request', rule: BoardCheckRule.Contract, detail }],
});

const dispatchEvent = (event: SseEvent, handlers: BoardBuilderStreamHandlers): void => {
  if (event.event === BoardBuilderEventType.Progress) handlers.onProgress(event.data as BoardBuilderProgress);
  if (event.event === BoardBuilderEventType.Result) handlers.onResult((event.data as BoardBuilderOutcome).result);
  if (event.event === BoardBuilderEventType.Error) handlers.onError(event.data as BoardBuilderError);
};

export const streamBoardBuilder = async (
  request: BoardBuilderRequest,
  signal: AbortSignal,
  handlers: BoardBuilderStreamHandlers,
  failureDetail: string,
): Promise<void> => {
  const response = await fetch(ApiRoute.AnalyticsBoardBuilder, {
    method: 'POST',
    headers: { 'Content-Type': APPLICATION_JSON_TYPE },
    body: JSON.stringify(request),
    signal,
  });
  const reader = response.body?.getReader();
  const isEventStream = response.headers.get('content-type')?.includes(SSE_STREAM_TYPE) ?? false;
  if (!response.ok || !isEventStream || !reader) {
    handlers.onError(toRequestFailure(failureDetail));
    return;
  }

  const decoder = new TextDecoder();
  const parser = createSseParser();
  for (;;) {
    const { done, value } = await reader.read();
    const events = done ? parser.flush() : parser.push(decoder.decode(value, { stream: true }));
    events.forEach((event) => dispatchEvent(event, handlers));
    if (done) return;
  }
};
