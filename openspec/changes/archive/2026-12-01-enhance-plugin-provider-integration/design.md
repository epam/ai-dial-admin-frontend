# Design

## Context

The plugin create flow currently uses the generic platform form, while detail owns one draft and an independent whole-entity JSON toggle. `readPluginOptions` supplies only instance names from Platform metadata and config-file names. Core PR #2335 returns provider metadata separately and only returns `pluginId` in an instance. See `proposal.md` for the requested behavior.

The caller's token is used for direct Core requests. The provider-list endpoint is admin-only; provider metadata, instance detail and the two name sources can fail independently. The current renderer seeds internal form state from `data` and does not expose a complete validation result.

## Goals / Non-Goals

**Goals:** Maintain one lossless instance/settings draft across steps, tabs and views; filter configured instances by provider target without altering persisted references; preserve existing user edits and read-only behavior.

**Non-Goals:** Generate provider schemas, modify Core or provider JARs, support the pre-PR Core contract, offer plugin choices on non-platform applications or upstreams, or alter the independent application endpoint-source fields.

## Decisions

### D1. Separate provider metadata from instance content

Add a typed Core client and server action for `GET /v1/admin/plugin-providers`, using the caller's token, plus a model for `id`, `targets`, and optional `description`, `directory`, `version`, `settingsSchema`. Show the PluginId label and an accessible loader instead of the selector during loading, and show the selector afterwards without separate empty or error messages. Show Targets immediately after PluginId even when metadata is unavailable, followed by Description only if nonblank; on detail, show the read-only schema after those fields only if provided. The create Properties step has no schema section. Load once per page/modal context and pass results down; do not use elevated credentials or fetch in every row. Create requires a selection from the loaded providers. On an existing instance whose provider is missing or whose list cannot be loaded, retain and display its ID; never replace it automatically. The provider selector offers loaded IDs and no free-text creation.

Rename the internal resource/form field to `pluginId` and write only trimmed `pluginId` plus `settings` (`If-None-Match` / ETag remain unchanged). Core PR #2335 is a minimum dependency. Provider metadata is derived from the current selection, never merged into or persisted with the resource. Keep existing whole-entry JSON editing, ensuring the serializer never emits both `type` and `pluginId`.

**Alternative:** Continue sending deprecated `type` for old Core. Rejected: the user chose the new Core contract and the requested selector also requires the new endpoint.

### D2. One draft, two presentations, persistent validation

Add a dedicated plugin wizard beside the existing modal branches, using one Popup, Steps and StepperModalButtons. Reuse feature-local Properties and Settings content in creation and detail; detail keeps its existing ETag, notifications, dirty state, discard and whole-entry JSON mode. Keep ID/provider validity and settings validity in a parent that survives step, tab and view switches. Advance and create/save only when the relevant draft is valid; preserve name uniqueness and the existing read-only semantics.

Settings has one object draft, initialized to `{}`, and a separate JSON text draft. Start in JSONEditor. Form uses `SchemaUIRenderer` with the selected provider's complete schema, not the narrowed catalog-schema adapter; remount when needed for provider changes/discard without replacing values with renderer defaults. Preserve unknown keys and never silently erase settings when changing providers, switching modes or discarding. If JSON text is syntactically invalid or not an object, keep the text and block mode/step transitions that would discard it as well as save/create; let the user correct it. A provider change preserves the settings without schema-based client blocking. A schema-less provider keeps JSON editing and displays an explanation with Form disabled. If the schema is unavailable or cannot be faithfully represented in Form, explain that state and keep JSON editing available, not a misleading partial form.

Validate only JSON syntax and the requirement that settings be an object on the client, regardless of presentation; do not validate against the provider schema or load schema references. Core is authoritative for schema and provider-specific checks; surface a 422 in the existing error notification and retain the draft. Tests must establish how unsupported renderer schemas fall back to JSON rather than being partially edited.

**Alternatives:** Use only form-generated values or clear settings on provider change. Rejected: either can silently lose user data. Client-side draft-07 schema validation is not part of this change; Core owns schema enforcement.

### D3. Filter configured instances by provider targets

Reuse the existing plugin-option reader to list Platform metadata and config-file names with the caller's token. Combine successful results and deduplicate with Platform precedence before resolving each winning instance's `pluginId` from its own source. Join those IDs to the caller-authorized provider list. Fetch once per owning flow rather than once per field or row; bound concurrent instance reads so large populations do not create an uncontrolled request burst. The selector continues to write `dial-plugin://<instance-name>`, never a provider ID, and does not persist provider metadata.

Pass enough compatibility data to filter each field separately: use `model`, `application`, or `router` for the corresponding entity base URL and passthrough interfaces; use `translator` for both standalone and custom inline translators. Provider targets are lowercase strings from Core. A provider with an empty target list is known to support no targets, and an instance whose known provider lacks the field's target is excluded from new choices. A missing or failed instance read, missing provider, failed provider list, or unusable provider metadata makes compatibility unknown: retain the instance as selectable and show an accessible localized warning, without presenting the result as fully verified. Keep source-list partial/total failure warnings and surviving names independently of compatibility warnings.

Gate application create and detail controls on the actual destination bucket: Core rejects plugin URLs outside `platform` because plugin code can access platform pod credentials. Non-platform applications retain URL-only controls; frontend filtering is not a security boundary and Core does not enforce targets. Existing saved values, including known-incompatible, unknown, missing, or suffixed references, remain displayed and unchanged unless explicitly replaced. Preserve syntax-only existence validation, source-switch behavior, override-path validation, read-only restrictions, deduplication and pagination.

**Alternative:** Offer every configured instance without compatibility information. Rejected: it lets users select providers known not to support the destination.

## Risks / Trade-offs

- [A valid Core schema exceeds UI renderer support] → Fall back to JSON instead of dropping fields or pretending unsupported widgets are complete; Core validates the submitted settings.
- [Provider list is missing, forbidden, empty, or stale across Core pods] → Keep loaded instance IDs and drafts. The selector is shown without a separate error message; create requires an available provider.
- [Instance or provider compatibility data is incomplete] → Keep unknown instances selectable with an accessible warning; hide only known-incompatible choices, retain saved references, and keep source failure warnings separate.
- [Resolving every instance increases latency and request volume] → Resolve once per owning flow with bounded concurrency; preserve successful options and warn on partial failures.
- [A shared control regression affects application/model/router flows] → Test interface inheritance, inline translators, config-file/read-only views and unaffected interceptor/upstream controls.
- [Edits in inactive views silently bypass validation] → Keep the settings draft and JSON syntax/object validity above the active step/tab, cover invalid JSON across switches and Core rejection draft retention, and preserve the existing whole-entity mode.

## Migration Plan

1. Deploy Core containing PR #2335 before this frontend; the frontend depends on canonical `pluginId` and provider discovery. Core accepts old `type` inputs and normalizes stored output.
2. Deploy the frontend; no client-side data migration or provider metadata write is needed. Keep pre-existing staged UI edits and update the superseded notice requirement.
3. For rollback to a Core predating PR #2335, coordinate Core's documented rewrite of canonical plugin blobs and config files back to `type` before rolling back Core. Old pods in a mixed rollout cannot read canonical `pluginId` blobs; avoid writes during the incompatible window. Rolling back only the frontend reintroduces its empty-provider edit issue against new Core.
