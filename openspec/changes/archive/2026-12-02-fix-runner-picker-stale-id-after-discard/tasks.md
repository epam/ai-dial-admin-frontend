# Tasks

## 1. Regression test first

- [x] 1.1 In `SourceField/Application/tests/AppRunnersResource.spec.tsx` add a test: render with an edited-`$id` Platform option, pick and apply it, re-render with the original `selectedValue` (what Discard does), and assert the runner is still listed and every option's `$id` is unchanged. Verified: it fails on the old code (`AssertionError: expected [...] to deeply equal [...]`) and passes now.

## 2. Remove the mutation

- [x] 2.1 In `AppRunnersResource.tsx` delete the `runner.$id = resolvedRunner.$id` write and the `setRunnerOptions` re-spread inside `handleRunnerSelect`; leave `onChangeValue(resolvedId, …)` as is. Verified with `npm run typecheck`.
- [x] 2.2 Remove the spec's header comment about the write-back; keep the per-test option rebuild as plain test isolation. Verified: the whole `AppRunnersResource.spec.tsx` passes, including the "edited `$id`" test.
- [x] 2.3 Run the consumers' specs (`Assets/Entities/Apps`, `Assets/Platform/Applications`, `Applications/ParametersTab`) and verify they pass.

## 3. Quality gate

- [x] 3.1 Run `npm run typecheck`, `npm run typecheck:specs`, `npm run lint:specs`, Prettier and ESLint on the changed files; verify all exit 0.

## Workflow follow-up

- The browser-verification task was offered and declined; coverage is unit and component tests only.
- The spec-level scenarios for a stored `$id` the list does not carry (no selected row, no Open control) are covered by the existing test "a stored id missing from the list is still shown, without an Open control"; no new test was added for them.
- Archive after review.
