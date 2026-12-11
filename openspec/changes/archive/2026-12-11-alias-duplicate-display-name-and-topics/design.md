# Design

## Context

See the proposal and `aliases` spec delta. Core's `StoredAliases` accepts both snake_case and camelCase spellings but serializes `displayName` and `descriptionKeywords`. The frontend alias model and write allowlist already use the camelCase fields. Core omits empty keyword lists and falls back to the target's keywords in deployment listings.

## Goals / Non-Goals

**Goals:** Keep alias values consistent from controls through the existing create and update payloads without changing other entities' field mappings.

**Non-Goals:** Change Core's API, topic inheritance or the alias creation wizard.

## Decisions

1. **Distinguish alias display fields from application/toolset fields in the shared duplicate popup.** `DUAL_BUCKET_VIEWS` contains all three, but only application and toolset resources use `display_name`. For aliases, read and update `displayName`; retain the existing branch for application/toolset and existing handling for the other entity types. Reusing the shared popup preserves its validation and duplicate flow. Replacing it with an alias-only popup would duplicate behavior unnecessarily.

2. **Reuse `TopicsControl` on alias Properties and map the alias route to `descriptionKeywords`.** The control currently selects `topics`, `description_keywords` or `descriptionKeywords` by route; passing the alias route alone would select `topics`, which the alias payload drops. Add alias handling to the existing camelCase mapping and wire the existing alias edit callback. A separate alias control or writing snake_case would duplicate the control or conflict with the frontend model and write allowlist.

3. **Keep existing save, discard and access behavior.** Topics are part of the selected alias, so the detail view's state, etag, JSON editor, notifications and read-only context continue to apply. Do not fetch the target to populate inherited keywords: Properties edits the alias's own override, not its resolved listing.

## Risks / Trade-offs

- Shared route handling could change other entities → test aliases alongside application/toolset and model/interceptor cases.
- An empty override falls back to the target in Core listings → preserve Core behavior and test clearing the alias's own keywords without implying an empty listing.
- Config-file and read-only administrators must not edit topics → cover both read-only paths using the existing access context.

## Migration Plan

No data migration or new backend contract is needed. Deploy the frontend normally; rollback restores the previous controls without changing stored aliases.
