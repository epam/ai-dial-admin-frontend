# Tasks

## 1. Core contract and provider discovery

- [x] 1.1 Update `src/models/dial/resource.ts`, `src/components/Assets/Platform/Plugins/models.ts`, `src/components/Assets/Platform/utils.ts` and `src/app/[lang]/platform-plugins/actions.ts` to use canonical `pluginId` and `{ pluginId, settings }` only; verify action tests cover read/create/update, trimming, ETag and `If-None-Match`, and reject accidental legacy/metadata fields.
- [x] 1.2 Add a typed direct-Core provider client and plugin server action in `src/server/core/` and `src/app/[lang]/platform-plugins/actions.ts`; verify tests assert the caller token, `/v1/admin/plugin-providers`, successful empty/populated results, malformed responses and 403/request failures.
- [x] 1.3 Add provider metadata models and selection-state helpers for the plugin feature; verify unit tests cover missing description/schema, stale IDs and loading/error versus empty states without mutating resource data.

## 2. Plugin settings and validation

- [x] 2.1 Preserve JSON syntax and object-shape safety for plugin settings without client-side schema validation; verify tests cover invalid JSON, non-object values and draft retention.
- [x] 2.2 Build reusable Settings content for the create wizard and detail view using `SchemaUIRenderer` and the existing JSON editor; verify component tests cover JSON default, schema/no-schema and unsupported-form fallback, data preservation across both views, unknown keys, and read-only mode.
- [x] 2.3 Keep JSON text, object values and syntax/object-shape validity in a persistent parent across view, step and tab changes; verify tests cover invalid JSON navigation, provider changes with preserved settings and no schema-based client blocking, discard, whole-entry JSON mode, and Core 422 draft retention.

## 3. Plugin wizard and details

- [x] 3.1 Replace the plugin branch in `src/components/Assets/Platform/CreatePlatformEntity.tsx` with a dedicated two-step wizard using `Steps` and `StepperModalButtons`; verify focused tests cover identity validation, provider selection, disabled progression, creation success/error and navigation.
- [x] 3.2 Refactor `src/components/Assets/Platform/Plugins/CreateProperties.tsx` and `Properties.tsx` for PluginId and read-only provider metadata, plus read-only schema display using the App Runner `SchemaGrid` pattern; verify tests cover provider changes, absent metadata, inaccessible providers and config-file/read-only views.
- [x] 3.3 Update `src/components/Assets/Platform/Plugins/View.tsx`, `TabsContent.tsx` and `src/utils/tabs/utils.ts` for Properties and Settings tabs; verify save/discard, ETag, whole-entry JSON, schema display and success/error notification tests.
- [x] 3.4 Update plugin i18n keys in `src/constants/i18n.ts` and `src/locales/en.ts`; preserve the existing staged removal of the settings hint and preview notice, and verify locale and accessible-name component tests.
- [x] 3.5 Update `src/components/Assets/Platform/Plugins/CreateProperties.tsx` and `Properties.tsx` so PluginId and Targets appear before optional nonblank Description and detail-only Schema; reconcile the proposal, design, delta and consolidated platform-plugins spec, and verify OpenSpec validation.
- [x] 3.6 Update plugin Properties and wizard tests to cover field order, optional metadata, loading, provider changes and retained settings; verify the focused Vitest suites pass.

## 4. Plugin base URLs and applications

Tasks 4.1–4.4 record the completed initial unfiltered implementation; target-aware behavior below supersedes it.

- [x] 4.1 Keep `src/server/config-entities/read-plugin-options.ts` name-only without per-instance or provider reads; verify tests cover pagination, both sources, Platform precedence, partial failures and no content reads.
- [x] 4.2 Update `src/components/BaseControls/BaseUrlControl/` and `InterfacesField/` to offer all listed plugin instances without target filtering; verify missing references, suffixes, source switching, read-only state and override-path validation.
- [x] 4.3 Wire the unfiltered options into platform model/router/translator pages and their inline translators; verify their component/page tests retain existing source, validation and notification behavior.
- [x] 4.4 Enable plugin selection only for platform-bucket application entity/passthrough base URLs and inline translators, including the platform application creation Interfaces step; verify create/detail tests cover field casing, inheritance, success/error outcomes, URL-only non-platform applications and unaffected application endpoint sources.
- [x] 4.5 Extend `src/server/config-entities/read-plugin-options.ts` and its underlying readers to resolve each deduplicated winning instance's `pluginId` from its source and join provider targets with the caller's credentials, using bounded concurrency; verify pagination, Platform precedence, empty targets, partial source failures and unknown compatibility on individual or provider reads.
- [x] 4.6 Update `src/components/BaseControls/BaseUrlControl/` and `InterfacesField/` and their owning flows to select by `model`, `router`, `application` or `translator` as appropriate, including standalone and inline translators; surface an accessible localized unknown-compatibility warning and preserve saved references, suffixes, and platform-bucket gating.
- [x] 4.7 Add focused unit and component tests for target matching, incompatible and empty-target providers, mixed known/unknown instances, warnings, source precedence, unavailable metadata, retained references, application create/detail, passthrough fields and inline versus standalone translator fields.

## 5. Coverage and documentation

- [x] 5.1 Complete unit and component coverage for all new and changed code, including cross-tab/provider transitions, JSON syntax and object-shape safety, Core validation failures, unavailable provider data and unfiltered application paths; verify all focused Vitest suites pass from `apps/ai-dial-admin/` using the project's centralized mocks.
- [x] 5.2 Update `openspec/specs/platform-plugins/spec.md` Purpose to describe provider IDs and schema-aware settings, and update any affected `docs/` behavior during implementation; verify the consolidated documentation agrees with the delta specs and Core PR #2335.
- [x] 5.3 Reconcile `openspec/specs/platform-plugins/spec.md`, `openspec/specs/deployment-entity-base-url/spec.md`, `openspec/specs/deployment-interfaces-config/spec.md`, and `openspec/specs/application-source/spec.md` with target-aware selection and update any affected `docs/` behavior.

The user declined the optional automated browser-verification task for the target-filtering and metadata-presentation scenarios.

## 6. Final quality checks

- [x] 6.1 Run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; verify all pass or report failures with their output and signal.
- [x] 6.2 After target-filtering implementation and documentation updates, rerun `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; report any failures with their output and signal.
- [x] 6.3 After metadata-presentation updates, rerun `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, and `npm run test`; report any failures with their output and signal.
