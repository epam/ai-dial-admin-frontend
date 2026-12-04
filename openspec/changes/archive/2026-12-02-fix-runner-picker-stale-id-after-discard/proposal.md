# Proposal

## Why

Issue #5749 (P2): on `Assets > Applications`, pick a runner and Apply, then Discard the edit, then reopen the picker:
the runner is gone ("No items found") until a full page reload.

Cause: `AppRunnersResource.handleRunnerSelect` writes the runner's resolved content `$id` back onto the option object
it was handed (`runner.$id = resolvedRunner.$id`), mutating the list in place. A Platform option's `$id` starts as its
resource name; after selection it becomes the content `$id`. Discard restores the form's previous value, but the list
keeps the rewritten ids, so the two no longer match.

## What Changes

- Stop rewriting list options. The picker list is read-only: every option keeps the `$id` it was built with (the
  resource name for a Platform runner), for the life of the component.
- Drop the `setRunnerOptions` re-spread that existed only to repaint after the mutation.
- The form value is still the resolved content `$id` (`onChangeValue(resolvedId, …)` is unchanged).
- Accepted consequence: when the stored `$id` is not a list entry (a Platform runner whose content `$id` differs from
  its resource name), reopening the picker shows no selected row and the Open control is absent. The field still shows
  the stored value, as the component already documents.

## Capabilities

### New Capabilities
<!-- None. -->

### Modified Capabilities
- `platform-app-runners`: the "Asset runners are selectable from asset applications" behaviour gains an explicit
  requirement that picking, applying and discarding never alters the options the picker offers.

## Impact

- `apps/ai-dial-admin/src/components/SourceField/Application/AppRunnersResource.tsx` (remove mutation and re-spread).
- `.../tests/AppRunnersResource.spec.tsx`: the header comment at line 92 and the per-test option rebuild exist only
  because of the mutation and become unnecessary; add a regression test.
- Only `AppRunnersResource` changes; `AppRunners` (admin-BE picker) and `resolveAppRunnerScheme` are untouched.

## Non-goals

- Keeping preselection or the Open control for an edited-`$id` Platform runner right after selection. A non-mutating
  `resolvedId → option` lookup would preserve both; it is deliberately not part of this fix.
- Changing the admin-BE `AppRunners` picker, the picker columns, or how `$id` is resolved.
