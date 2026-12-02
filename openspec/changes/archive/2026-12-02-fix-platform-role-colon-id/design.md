# Design

## Context

`platform-models/[id]/page.tsx` calls `decodeURIComponent` on its route param before reading; `platform-roles/[id]/page.tsx` used the raw `params.id` (with a comment that Next had already decoded it) and fed it to `getRole` and, on a 404, `getConfigFileRole`. The read goes `getRole` → `assetApi.getMergedWithEtag(ROLE, path)` → `encodeCorePath`, the same `AssetApi` path models use. See proposal.md for the report.

## Goals / Non-Goals

**Goals:** the role page treats its route segment the way the models page does, so a colon-bearing role opens.

**Non-Goals:** Duplicate, the legacy `/roles` route, hardening the decode against malformed input.

## Decisions

**1. Mirror `platform-models`: one `decodeURIComponent` on `params.id`.** The product owner chose to repeat the models logic instead of investigating further. The decoded value is assigned to `path` once and used for both the platform and the config-file branch, so the fallback cannot receive a different name than the first read. (Models decode only for the platform read; using the decoded name for both is the consistent reading of the same intent.) *Alternative:* characterize first and fix the exact failing step. Not done: it would have cost a diagnosis with no Core to reproduce against.

**2. Local to the role page.** `getEntityPath`, `parseEncodedFlatPath` and `encodeCorePath` are shared by sibling flat entities and are not touched.

## Risks / Trade-offs

- **A name with a literal `%` that is not valid percent-encoding makes `decodeURIComponent` throw** → same behavior as the models page; accepted and recorded as a non-goal. The previous spec used `role %2F & more` as a literal-percent name; with a decode in place the page now takes an encoded segment, so that test passes `encodeURIComponent(name)`.
- **The root cause was not independently reproduced against Core** → the fix is the same decode step models rely on; if a colon role still 404s after this, the cause is elsewhere (Core or a shared helper) and needs a new issue.

## Open Questions

- Whether Duplicate recovers on its own once the read works; checked after this lands.
