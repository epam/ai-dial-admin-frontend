## 1. Client

- [x] 1.1 Move `QueryAssistantApi.chatCompletion` to `sdkAction` with `sendChatCompletionRequest`, pre-encoding the deployment and sending `api-version` as the SDK query param; call `this.sdkAction<ChatCompletionResponse>(...)`, let `Content-Type` come from the SDK body serialization (no `params.header`; the body cast is the only one, see design), keep its signature, document with JSDoc that the deployment is encoded here and must not be pre-encoded, and delete the hand-built URL (`API_VERSION` stays as the query value)

## 2. Tests

- [x] 2.1 Rewrite `server/core/tests/query-assistant-api.spec.ts` on the `config-file-api.spec.ts` template: literal URL, exact header set, body `{ messages, stream: false }`, special-character deployment ids, envelope on success, failure matrix (403, 404, 500 with `requestId` from `traceparent`, abort, a 200 body with an `error` field), and a deployment id with slashes (`applications/public/query-helper__0.0.1` sent as `%2F`)
- [x] 2.2 Confirm `app/[lang]/queries/tests/actions.spec.ts` stays green (it mocks `@/src/app/api/api`, so no change is expected); add a `test-mocks/` controller only if the full run shows a spec reaching the real client (`getCoreSdk` throws on an empty `DIAL_CORE_API_URL`)

## 3. Quality checks

- [x] 3.1 Run `npm run typecheck`, `npm run typecheck:specs`, `npm run lint`, `npm run lint:specs`, prettier, `openspec validate core-sdk-query-assistant --strict` and the full `npm run test`

No browser verification task: the change has no UI surface, only a server-side client contract.
