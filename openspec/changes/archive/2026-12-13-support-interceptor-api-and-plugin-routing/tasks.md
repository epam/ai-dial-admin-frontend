# Tasks

Browser verification was offered and declined by the user; no browser-verification task is included.

## 1. Interceptor resource and options

- [x] 1.1 Add `responsesEndpoint` to `src/models/dial/resource.ts` and the platform interceptor Properties form; verify valid and invalid legacy URLs and unchanged flat-field round-trips in `Platform/Interceptors/tests/Properties.spec.tsx` and `platform-interceptors/actions.spec.ts`.
- [x] 1.2 Load plugin and translator options independently in `src/app/[lang]/platform-interceptors/[id]/page.tsx`, pass them through `View.tsx` and `TabsContent.tsx`, and verify partial/unavailable options do not prevent resource loading in page/view tests.

## 2. Interface routing

- [x] 2.1 Expand the platform interceptor's allowlist in `src/constants/deployment-interfaces.ts` to the three supported types; test its interface selection and absence of embeddings, and verify the entity interceptor's existing endpoint view remains unchanged.
- [x] 2.2 Extend `BaseControls/InterfacesField/InterfacesField.tsx` and `InterfaceRow.tsx` for per-row mode availability, fallback, and non-destructive existing Anthropic translator handling; verify supported and existing unsupported modes and read-only behavior in `InterfacesField/tests/InterfacesField.spec.tsx`.
- [x] 2.3 Wire named and inline translators, per-interface defaults/headers/override paths, Core `base_url` casing and Anthropic token-count override into platform interceptors; verify payloads and missing translator preservation with component and action tests.

## 3. Plugin URLs and guidance

- [x] 3.1 Add opt-in plugin suffix editing and complete-versus-unavailable reference notices to `BaseControls/BaseUrlControl/BaseUrlControl.tsx` and helpers; add unit tests for suffix round-trip, explicit source changes, missing references, partial options, validation, accessibility and unchanged other consumers.
- [x] 3.2 Connect plugin-aware shared, interface and inline-translator fields in `Platform/Interceptors/Properties.tsx` and `InterfacesField`, using interceptor and translator targets respectively; verify target selection and inherited plugin/override-path conflict behavior with component tests.
- [x] 3.3 Add localized skip and translator warnings in interface controls and `src/constants/i18n.ts` / `src/locales/en.ts`; verify read-only display, save/discard and Core rejection retain the draft in `Platform/Interceptors/tests`.

## 4. Quality gates

- [x] 4.1 Run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run test`, and `node .claude/skills/ui-kit-review/scan-diff.mjs`; resolve or justify scan hits and verify all blocking checks pass.
