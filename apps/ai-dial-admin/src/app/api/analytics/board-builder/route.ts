import { cookies, headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

import { BOARD_BUILDER_TIMEOUT_MS } from '@/src/constants/analytics/board-builder';
import {
  BoardBuilderErrorCode,
  BoardBuilderEvent,
  BoardBuilderEventType,
  BoardBuilderRequest,
  BoardCheckRule,
} from '@/src/models/analytics/board-builder';
import { runPhase } from '@/src/server/board-builder/run-phase';
import { errorObjLog } from '@/src/server/logger';
import { requestRegistry } from '@/src/utils/api/request-registry';
import { getUserToken } from '@/src/utils/auth/auth-request';
import { getIsEnableAuthToggle } from '@/src/utils/env/get-auth-toggle';

const UNAUTHORIZED = 401;

const encoder = new TextEncoder();

const serializeEvent = ({ type, data }: BoardBuilderEvent): Uint8Array =>
  encoder.encode(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`);

export async function POST(req: NextRequest) {
  const isAuthRequired = getIsEnableAuthToggle();
  const token = await getUserToken(isAuthRequired, headers(), cookies());

  if (isAuthRequired && !token) {
    return NextResponse.json({ error: { message: 'Not authenticated' } }, { status: UNAUTHORIZED });
  }

  const request = (await req.json().catch(() => null)) as BoardBuilderRequest | null;
  const requestId = crypto.randomUUID();
  const controller = requestRegistry.register(requestId);
  const signal = AbortSignal.any([controller.signal, req.signal, AbortSignal.timeout(BOARD_BUILDER_TIMEOUT_MS)]);

  const stream = new ReadableStream<Uint8Array>({
    async start(streamController) {
      const send = (event: BoardBuilderEvent) => {
        if (!signal.aborted) streamController.enqueue(serializeEvent(event));
      };
      try {
        const { outcome, error } = await runPhase({
          request: request ?? ({} as BoardBuilderRequest),
          token,
          signal,
          onProgress: (data) => send({ type: BoardBuilderEventType.Progress, data }),
        });
        if (outcome) send({ type: BoardBuilderEventType.Result, data: outcome });
        if (error) send({ type: BoardBuilderEventType.Error, data: error });
      } catch (err) {
        errorObjLog(err, 'Board builder phase failed');
        send({
          type: BoardBuilderEventType.Error,
          data: {
            code: BoardBuilderErrorCode.BuilderFailed,
            reasons: [
              { target: 'server', rule: BoardCheckRule.Contract, detail: 'The phase stopped on a server error.' },
            ],
          },
        });
      } finally {
        requestRegistry.unregister(requestId);
        streamController.close();
      }
    },
    cancel() {
      controller.abort();
      requestRegistry.unregister(requestId);
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
