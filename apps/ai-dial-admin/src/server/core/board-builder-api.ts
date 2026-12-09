import { Token } from '@/src/models/auth';
import { BoardBuilderCompletion } from '@/src/models/analytics/board-builder';
import { QueryAssistantMessage } from '@/src/models/analytics/query-assistant';
import { ServerActionResponse } from '@/src/models/server-action';
import { CoreApi } from './core-api';

const API_VERSION = '2024-10-21';

export class BoardBuilderApi extends CoreApi {
  chatCompletion(
    messages: QueryAssistantMessage[],
    deployment: string,
    token: Token,
    signal?: AbortSignal,
  ): Promise<ServerActionResponse<BoardBuilderCompletion>> {
    const url = `openai/deployments/${encodeURIComponent(deployment)}/chat/completions?api-version=${API_VERSION}`;
    return this.postAction(url, { messages, stream: false }, token, undefined, signal) as Promise<
      ServerActionResponse<BoardBuilderCompletion>
    >;
  }
}
