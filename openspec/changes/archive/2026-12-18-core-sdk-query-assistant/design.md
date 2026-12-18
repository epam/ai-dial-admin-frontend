## Context

See proposal.md. A stub-`fetch` probe of SDK 0.3.9 against the hand-written client compared URL, headers and body for
deployment ids `dep`, `a/b`, `a b`, `a:b#c?d%e+f` and `é/ü`. With the id pre-encoded, the URL
(`/openai/deployments/<id>/chat/completions?api-version=2024-10-21`), the body (`{"messages":[...],"stream":false}`)
and the headers (`content-type: application/json`, `authorization`, `accept: application/json`) were identical.

## Goals / Non-Goals

**Goals:** identical request and envelope; no hand-built chat-completion URL left in `QueryAssistantApi`.

**Non-Goals:** streaming, the `/openai/v1` route, touching the server action or the UI.

## Decisions

- **SDK, not hand-written (the issue's decision).** The call is not streamed, and the SDK has an operation for the exact
  route, so nothing forces it to stay hand-written. Streaming support is irrelevant until a feature asks for it.
- **Deployment route kept.** `sendChatCompletionRequest(deployment_name, init)`, not `createChatCompletion`, which is
  `POST /openai/v1/chat/completions`, a different route with the deployment in the body. Alternative rejected.
- **Envelope, not value.** The caller and the server action expect `ServerActionResponse`, so `sdkAction` is used.
- **`api-version` as the SDK `query` param, deployment pre-encoded.** The SDK inserts a path segment as given, so
  `chatCompletion` passes `encodeURIComponent(deployment)`, with JSDoc that the SDK does not encode (a double-encode trap).
- **Response type asserted through the generic, not cast.** `chatCompletion` calls
  `this.sdkAction<ChatCompletionResponse>(...)`; `sdkAction` never sees the SDK's 200 type, so typecheck compares the two
  shapes nowhere. The SDK's `CreateChatCompletionResponse` is looser (optional `choices`, nullable `finish_reason`, a
  different message type, a declared `text/event-stream` variant). The call is `stream: false`, so the JSON shape is what
  arrives; the difference is type-level only.
- **`Content-Type` comes from the SDK's body serialization.** The operation types mark `Content-Type` a required header,
  but the probe showed `application/json` is sent without passing `params.header`; the call must not pass one, which
  would invite an `as` cast.
- **Request body asserted through one cast.** The SDK's `ChatCompletionRequest` types every optional sampling field as
  required and its message type is narrower than the local `QueryAssistantMessage` (`attachments` is `unknown[]` here), so
  the body `{ messages, stream: false }` is cast to `SdkChatCompletionRequest` at the one call site. The wire body is
  unchanged; changing the shared message model to satisfy the SDK was rejected as out of scope.
- **Deployment id: `encodeURIComponent`, so `/` becomes `%2F`.** A real id is `applications/public/query-helper__0.0.1`
  and is sent as one path segment, unlike the admin-consent and skill paths, which keep `/`. Do not "fix" it to
  `encodeCorePath`.
- **No timeout, as before.** Neither the hand-written path nor `sdkAction` bounds the request, so a slow assistant model
  waits equally on both; this change does not alter that.
- **Failure parity.** A failure carries `errorMessage`, `errorHeader`, `status`, `requestId` (from `traceparent`) and
  `etag` on both paths; the only difference is `requestId` being `undefined` rather than `null` when Core sends no
  `traceparent`. A 200 body with an `error` field is a failure on both paths.

## Risks / Trade-offs

- No typecheck guards SDK-vs-local type drift → the success spec pins the envelope body to the stubbed Core body, the
  only guard.
- Unverified against a live Core → the wire request is identical to the hand-written one, so no new route is exercised.
