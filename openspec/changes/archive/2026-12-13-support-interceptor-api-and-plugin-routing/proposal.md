# Proposal

## Why

Core routes interceptor traffic per API and supports in-process plugin URLs, but the platform interceptor form exposes only the chat interface and rejects plugin URLs. Administrators cannot reliably configure or understand which requests their guardrails receive without editing JSON.

## What Changes

- Extend the Core-backed platform interceptor form to configure Chat Completions (also used for embeddings), Responses, and Anthropic Messages, including their per-interface options and legacy Responses endpoint.
- Reuse plugin-aware base URL and translator controls for interceptors, preserving plugin paths and existing or unavailable references. Explain unsupported combinations without claiming runtime health.
- Preserve legacy configuration on unrelated edits, respect read-only and existing save/error behavior, and prevent new invalid plugin/override-path combinations.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-interceptors`: expose legacy Responses routing and safe interceptor resource round-trips.
- `deployment-interfaces-config`: allow the three supported interceptor interfaces, interface-specific modes, fallback, and plugin-aware routing controls.
- `platform-plugins`: include platform interceptor and inline translator base URLs in the existing plugin-selection contract.

## Impact

The platform interceptor page, resource type and shared `InterfacesField`/`BaseUrlControl` are affected, along with option loading, localization and tests. Shared controls are also used by models, applications, routers and translators, so their existing behavior must remain intact. The Core APIs remain `GET/PUT /v1/interceptors/platform/{name}`, plugin metadata/config and provider discovery; no backend API change is proposed. The checked-out Core `deployment-interfaces-config` spec and `MessagesInterceptorApiTest` establish that Anthropic token counting is intercepted, contrary to the supplied note.

## Non-goals

- Changing the admin-backend-owned interceptor entity workflow, interceptor attachment, chain order, Core routing, or plugin management.
- Inferring runtime health, guaranteeing plugin compatibility, or adding deployment-wide attach-picker coverage analysis.
- Browser verification: the user declined the optional automated verification task.
