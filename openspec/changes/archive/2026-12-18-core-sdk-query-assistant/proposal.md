## Why

Last phase of the Core SDK epic (#5629, issue #5637). `QueryAssistantApi.chatCompletion` is the one Core call that still
builds its own `openai/deployments/.../chat/completions` URL. The issue calls it a "streamed" completion, but it is not:
it sends `stream: false` and returns one JSON body through the `queryAssistant` server action. The issue's decision —
SDK streaming or hand-written — is therefore settled by the code: there is no stream to carry, and the SDK has a plain
operation for the route.

## What Changes

- **Decision recorded:** the call moves to the SDK. Nothing is streamed, so no streaming path is adopted or built;
  adding streaming to the Queries UI would be a new feature with its own proposal.
- `QueryAssistantApi.chatCompletion` calls `sendChatCompletionRequest` through `sdkAction`, keeping its signature and the
  `ServerActionResponse<ChatCompletionResponse>` envelope.
- The route, `api-version=2024-10-21`, body `{ messages, stream: false }` and headers are unchanged; the deployment is
  encoded once before it reaches the SDK path segment.
- The response type is asserted through `sdkAction<ChatCompletionResponse>`: the SDK's own 200 type (`choices` optional,
  `finish_reason` nullable, a `text/event-stream` variant declared) is never compared with it. The runtime body is
  unchanged.
- The hand-written URL and `API_VERSION` string building are deleted.
- The issue's "streamed response reaches the UI unchanged" criterion becomes "the envelope reaches the UI unchanged",
  and "stream completion and stream errors" become the success and failure matrix (403, 404, 500, abort).

## Capabilities

### New Capabilities

### Modified Capabilities
- `core-client`: "streamed chat completion" leaves the hand-written list; the query-assistant completion joins the
  SDK-backed calls, with scenarios for the request and for failures.

## Non-goals

- Streaming chat completion in the UI, or the `/openai/v1/chat/completions` route.
- Changing the server action, the Queries UI or any caller.

## Impact

`apps/ai-dial-admin/src/server/core/query-assistant-api.ts` and `tests/query-assistant-api.spec.ts`; the
`queries/tests/actions.spec.ts` is expected to stay green. No UI surface.
