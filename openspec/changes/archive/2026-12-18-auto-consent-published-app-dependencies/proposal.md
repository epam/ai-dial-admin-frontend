# Proposal

## Why

Publication adds a default resource wildcard but leaves the resulting application without matching admin consent. Consequently, callers can still be asked for resource consent even after an administrator publishes the application.

## What Changes

- Automatically grant admin consent for each prepared application review copy before approving its publication, without an additional dialog.
- Grant the full current request list, including the default wildcard when present, using the publishing administrator's identity. Stop publication and report an error if the grant fails.
- Preserve the existing wildcard preparation, delegated-link handling and retry behavior. Core transfers a valid review-copy approval to the published application.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `application-publication-resource-dependencies`: automatically consent to the prepared request list during application publication and define failure and retry behavior.

## Non-goals

- Grant or migrate individual user consent, or bypass deployment consent.
- Change manual admin-consent actions, other publication types, or unpublish behavior.
- Backfill consent for previously published applications or add a Core API.

## Impact

- `prepare-application.ts` and `CorePublicationsApi` orchestrate the existing review-copy update, Core admin-consent API, and publication approval.
- Core requires a DIAL administrator to grant consent, approves the full ordered request list rather than individual entries, and can reject stale grants with `409`.
- Automatically approving the wildcard authorizes access within each caller's own permissions for all callers; reviewers without Core admin rights can no longer complete application publication through this flow.
