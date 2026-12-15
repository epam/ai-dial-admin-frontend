# Proposal

## Why

Applications published from Chat can lack the default wildcard dependency supplied to applications created in Admin (#5866). Separately, request row actions can stop responding after saving until the page is refreshed (#5865).

## What Changes

- On application publication, append the existing default `all` / `*` request after the submitted dependencies when neither that ID nor another star is present. Preserve all submitted entries and do not grant admin consent implicitly.
- Keep request edit, duplicate and delete actions working against the current declaration after changes and saves, following the delegated-links handler pattern from #5810.
- Cover conflicting IDs, existing stars, the declaration limit, publication failures and repeated row actions with regression tests.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `application-publication-resource-dependencies`: Specify the default dependency and failure behavior at application publication.
- `application-resource-dependencies`: Require request row actions to keep working against the current declaration after saving.

## Impact

- Application publication approval, Core application resource updates, and the existing review-copy consent flow.
- `Requests.tsx` and its tests; existing delegated-links behavior remains unchanged.
- No new Core endpoint or dependency is planned. Exact update sequencing must account for Core consent and concurrency semantics.

## Non-goals

- Change declarations of other publication types or unpublish actions.
- Automatically grant or re-grant admin consent, or change the creation-time default for applications.
- Change delegated-link behavior or add editing controls to the publication dependency grid.
