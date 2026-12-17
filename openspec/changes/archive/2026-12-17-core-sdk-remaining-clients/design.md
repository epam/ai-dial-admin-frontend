## Context

See proposal.md. A stub-`fetch` probe of SDK 0.3.9 against the hand-written clients compared URL and headers for ids
containing a space, `: / # ? % +` and non-ASCII characters.

## Goals / Non-Goals

**Goals:** identical request URLs, methods and envelopes; no hand-built `v1/...` URL left in the three clients.

**Non-Goals:** switching to the value contract, or touching callers.

## Decisions

- **Envelope, not value.** The three clients return `ServerActionResponse` today, so they use `sdkAction`. The issue's
  "403 to `undefined`" wording describes `sdkGet`; adopting it would change every caller. Alternative rejected.
- **Query `id` is passed as the SDK `query` param.** The probe showed openapi-fetch encodes it exactly as
  `encodeURIComponent` did, once.
- **Config-file name is pre-encoded.** The SDK puts a path segment into the URL as given, so `ConfigFileApi` passes
  `encodeURIComponent(name)`; the probe confirmed the same URL as before.
- **Per-type table** `CONFIG_FILE_SDK_OPS` keyed by `ConfigFileEntityType`, in the shape of `ASSET_SDK_OPS`. `Keys` has an
  SDK pair but stays out of the table and of `READABLE_CONFIG_FILE_TYPES`. A spec pins that both sets match.
- **Component specs now mock the actions that reach these clients.** `getCoreSdk` throws on an empty `DIAL_CORE_API_URL`, where `getAction` with a relative host failed quietly into a failure envelope. Specs that rendered a component reaching `resolvedSchema` or `listSchemas` through an unmocked server action therefore raised unhandled rejections (confirmed by running each spec without its mock: deterministic, not order-dependent). The platform-runner actions are mocked through one `test-mocks` controller that keeps every other export real; `readCatalogSchemaOptions` is mocked in `roles-threading.spec.tsx`.

## Risks / Trade-offs

- Missing `Content-Type` on bodiless GETs → accepted, as in earlier phases; pinned by a header-set spec.
- Unverified against a live Core → URLs are identical to the hand-written ones, so no new route is exercised.
