# Proposal

## Why

Core now returns `pluginId` instead of `type` and exposes loaded plugin providers, their supported targets and optional settings schemas. The current Plugins UI still reads `type`, so a plugin fetched from the updated Core has an empty required provider field; it also cannot help users select providers or configure their settings.

## What Changes

- Rename the plugin UI field from Type to PluginId, select it from Core's loaded provider list, and align plugin reads and writes with the `pluginId` contract. Keep the configured instance ID distinct from its provider ID.
- Replace the generic single-page plugin creation form with a dedicated two-step wizard, following the existing policy, key and application creation patterns:
  - **Properties:** instance ID, PluginId, Targets, and the selected provider's nonblank read-only Description when available. Provider metadata updates when the selection changes.
  - **Settings:** a JSONEditor / Form selector, with JSONEditor selected initially, in a step with a minimum height of 540px. Form uses `SchemaUIRenderer` and the selected provider's settings schema.
- Split plugin details into Properties and Settings tabs. Properties shows the same provider fields and, after them, the selected provider's schema read-only when provided, following the App Runner parameters schema display. Settings offers the same JSONEditor / Form choice as creation.
- Keep existing settings when PluginId changes; do not block submission based on client-side schema validation. Require syntactically valid JSON objects, and let Core validate provider settings. If the provider has no schema, disable Form with an explanation while keeping JSONEditor available. Surface Core validation failures without discarding the draft.
- Filter configured plugin instances in supported base-URL controls by their providers' targets. Use the owning entity's target for entity and passthrough URLs and `translator` for standalone and custom inline translators. Keep instances with unknown compatibility selectable with an accessible warning; hide known incompatible instances from new choices. Enable plugin selection for platform-bucket application base URLs, supported passthrough interfaces and custom inline translators. Non-platform application controls remain URL-only because Core rejects plugin references there. Preserve previously saved references and path suffixes, including incompatible or unavailable options.
- Show a loader in place of PluginId while providers load and the selector otherwise, without separate empty, error or unavailable messages. Provider metadata is read-only and is not added to plugin write bodies. Preserve config-file and read-only behavior and retain the staged removal of the no-secrets hint and preview notice.

## Capabilities

### New Capabilities

None. The existing plugin and deployment capabilities own the changed behavior.

### Modified Capabilities

- `platform-plugins`: provider discovery and PluginId, the two-step creation flow, provider metadata and schema display, Settings editing, the write contract, and target-aware plugin instance selection.
- `deployment-entity-base-url`: plugin choices for entity-level base URLs, including platform-bucket applications, while preserving URL-only controls for non-platform applications.
- `deployment-interfaces-config`: plugin choices for supported interface and inline-translator base URLs, and platform-bucket application interface support with existing fallback and validation semantics.
- `application-source`: plugin choices and validation in the asset application creation wizard's Interfaces source mode when creating in the platform bucket.

## Impact

- **Frontend:** plugin models, actions and views under `apps/ai-dial-admin/src/`; the shared base-URL and interfaces controls; application create/detail option loading; i18n and tests. Reuse the existing `Steps` / `StepperModalButtons`, `SchemaUIRenderer`, `SchemaGrid` and base-URL patterns rather than introducing parallel controls. Shared-control changes must preserve other consumers, read-only views, whole-entity JSON editing and save/discard behavior.
- **Core:** direct use of `GET /v1/admin/plugin-providers`, an admin-only preview API, and the `pluginId` / `settings` resource contract from [Core PR #2335](https://github.com/epam/ai-dial-core/pull/2335). Core remains authoritative for settings and provider validation; targets are hints, not Core-enforced restrictions.
- **Compatibility and design:** require a Core version containing PR #2335; a legacy `type`-only Core is outside this change. Define the behavior for unavailable or unknown providers, schema-fetch failures, and draft-07 features that the form renderer cannot represent.
- **Existing work:** preserve the user's staged changes while implementing this change.

## Non-goals

- Changing Core APIs, provider JARs or schema validation rules.
- Enforcing provider targets in Core or treating frontend filtering as a security boundary.
- Changing plugin instance naming, deleting referenced plugins, or silently rewriting existing references.
- Adding plugin choices to non-platform application, interceptor or upstream fields, or changing application endpoint sources unrelated to the requested base-URL selection.
- Adding provider description, targets or schema to the persisted plugin resource.
