# Tasks

## 1. Shared field, models and i18n

- [x] 1.1 Create `components/EntityMainProperties/AnalyticsSecured/AnalyticsSecuredField.tsx`: a ui-kit `Switch` whose `labelProps` carry the label and a `caption` (the kit renders it as an info button beside the label), taking `isOn`, `hintKey`, `onChange(isOn)` and `disabled`. The switch reads `useIsReadOnlyAdmin()`, and the field renders nothing unless `featureFlags.analyticsEnabled` is true. Verify with `AnalyticsSecured/tests/AnalyticsSecuredField.spec.tsx`: label and switch by role, the info button's accessible name equals the hint, toggling calls `onChange`, disabled for a read-only admin and when `disabled`, and absent when analytics is disabled.
- [x] 1.2 Add `analyticsSecured?: boolean` to the platform model, interceptor and router resource types in `models/dial/resource.ts` and to `DialAliasResource` in `models/dial/alias.ts`; add `analytics_secured?: boolean` to the application and toolset resource types in `models/dial/resource.ts`. Verify with `npm run typecheck` and `npm run typecheck:specs` at zero.
- [x] 1.3 Add an `AnalyticsSecuredI18nKey` enum (label plus per-entity hints: model, application, toolset, interceptor, router, alias) to `constants/i18n.ts` and `locales/en.ts`. Verify no key is missing with `npm run typecheck` and that `locales` stays in step with the enum.

## 2. Platform models, interceptors and routers

- [x] 2.1 Render the field in `Assets/Platform/Models/Properties.tsx`, writing `analyticsSecured: isOn ? true : undefined`. Verify with cases in `Platform/Models/tests/` for the `platform-models` scenarios: shown with analytics enabled and hidden without it, on → saved payload has `true`, off → field absent, unset resource not dirty, read-only admin disabled.
- [x] 2.2 Render the field in `Assets/Platform/Interceptors/Properties.tsx` (interceptor-specific hint). Verify with the matching cases in `Platform/Interceptors/tests/`.
- [x] 2.3 Render the field in `Assets/Platform/Routers/Properties.tsx` in both `proxy` and `decision` modes (router hint). Verify with the matching cases in `Platform/Routers/tests/`, including the mode switch keeping the value.

## 3. Applications, toolsets and aliases

- [x] 3.1 Render the field in `Assets/Entities/Apps/Properties.tsx`, hidden when `isPublication`, writing `analytics_secured: isOn ? true : undefined`. Verify with cases in `Assets/Entities/Apps/tests/` for Platform and Public applications, the publication form omitting it, the create flow omitting it, and the saved payload losing the field when turned off.
- [x] 3.2 Render the field in `Assets/Entities/Toolsets/View/Properties.tsx`, hidden when `isPublication`, next to `forward_per_request_key`. Verify with cases in `Assets/Entities/Toolsets/View/tests/` for Platform and Public toolsets, the publication form omitting it, and the saved payload.
- [x] 3.3 Render the field in `Assets/Entities/Aliases/View/Properties.tsx` (alias hint), writing `analyticsSecured: isOn ? true : undefined`. Verify with cases in `Aliases/View/tests/` for Platform and Public aliases, a config.json alias unchangeable, and the saved write containing or lacking the field.
- [x] 3.4 Pin the round-trip of the field through the server layer, which passes resource bodies through without a field list: a read keeps it through each `merge*Resource` helper and `AssetApi.put` sends it unchanged. Verify with the table-driven cases in `server/core/tests/asset-metadata.spec.ts` and `asset-api.spec.ts`.

## 4. Quality gate

- [x] 4.1 Run `node .claude/skills/ui-kit-review/scan-diff.mjs`, resolve or justify every hit, then run `openspec validate add-analytics-secured-flag --strict` and confirm the delta specs still match the behavior built.
- [x] 4.2 Run the quality checks: `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs`, then `npm run test` as the final gate. Verify all exit zero.
