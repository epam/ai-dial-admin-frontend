import { Token } from '@/src/models/auth';
import { ChatCompletionResponse, QueryAssistantMessage } from '@/src/models/analytics/query-assistant';
import { ServerActionResponse } from '@/src/models/server-action';
import { CoreApi } from './core-api';
import { SdkChatCompletionRequest } from './models';

const API_VERSION = '2024-10-21';

export class QueryAssistantApi extends CoreApi {
  /**
   * `deployment` is the unencoded deployment id (`applications/public/name`); it is encoded here, once, with
   * `encodeURIComponent`, so a `/` is sent as `%2F`. The SDK puts a path segment into the URL as given, so a caller
   * must not pre-encode it.
   */
  chatCompletion(
    messages: QueryAssistantMessage[],
    deployment: string,
    token: Token,
  ): Promise<ServerActionResponse<ChatCompletionResponse>> {
    return this.sdkAction<ChatCompletionResponse>(token, (init) =>
      this.sdk.sendChatCompletionRequest(encodeURIComponent(deployment), {
        ...init,
        params: { query: { 'api-version': API_VERSION } },
        // The SDK types every optional sampling field as required and its message type is narrower than ours
        // (`attachments` is `unknown[]`); the wire body is just `messages` and `stream`.
        body: { messages, stream: false } as unknown as SdkChatCompletionRequest,
      }),
    );
  }
}
