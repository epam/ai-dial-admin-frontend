## Why

Closes out the Core SDK migration (epic #5629, issue #5828). Phase 4 moved `AssetApi` onto
`@epam/ai-dial-typescript-sdk` but left three read-only clients that build their own `v1/...` URLs:
`CatalogSchemasApi`, `AppRunnerSchemaApi` and `ConfigFileApi`. The SDK (0.3.9) has an operation for every call.

## What Changes

- `CatalogSchemasApi` reads through `listCatalogSchemas` and `getCatalogSchema`.
- `AppRunnerSchemaApi` reads through `getCustomApplicationSchema`.
- `ConfigFileApi` reads through a per-type table (`CONFIG_FILE_SDK_OPS`) of `listFileConfig*` / `getFileConfig*`
  operations, keeping its refusal of unreadable types, its `ConfigFileReadResult` envelope and its "no `items`
  array" failure.
- All three keep returning the `ServerActionResponse` envelope (`sdkAction`), as `getAction` did.
- The hand-written URL constants of the three clients are deleted.
- Accepted difference: a bodiless SDK `GET` carries no `Content-Type`, where `BaseApi` sent `application/json`.

## Capabilities

### New Capabilities

### Modified Capabilities
- `core-client`: the SDK-backed list gains the three clients, with scenarios for each.

## Non-goals

- Streamed or non-streamed query-assistant chat completion (#5637).
- Changing any caller, UI or Core route.

## Impact

`apps/ai-dial-admin/src/server/core/{catalog-schemas-api,app-runner-schema-api,config-file-api,config-file-sdk-ops,models}.ts`,
`src/constants/config-file-core.ts` and their specs. No UI surface.
