## 1. Clients

- [x] 1.1 Move `CatalogSchemasApi` and `AppRunnerSchemaApi` to `sdkAction` and delete their URL constants
- [x] 1.2 Add `config-file-sdk-ops.ts` and `ConfigFileSdkOps` in `models.ts`; move `ConfigFileApi` onto it and delete `CORE_CONFIG_FILE_URL`

## 2. Tests

- [x] 2.1 Rewrite `catalog-schemas-api.spec.ts` and `config-file-api.spec.ts`, add `app-runner-schema-api.spec.ts`: literal URLs, exact header sets, special-character ids and names, failure matrix, refusal, contract violation, table coverage
- [x] 2.2 Keep five component specs off Core: add `test-mocks/platform-app-runners.ts` (used by four) and mock `readCatalogSchemaOptions` in `roles-threading.spec.tsx`

## 3. Quality checks

- [x] 3.1 Run `npm run typecheck`, `npm run typecheck:specs`, `npm run lint`, `npm run lint:specs`, prettier, `openspec validate core-sdk-remaining-clients --strict` and the full `npm run test`

No browser verification task: the change has no UI surface, only server-side client contracts.
