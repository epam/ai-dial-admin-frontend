# Design

## Context

PR 5869 prepares application review copies in `prepareApplicationPublication` before `CorePublicationsApi.approvePublication` invokes Core. The preparation appends the default star when needed with an ETag-protected update, but intentionally does not grant consent. Core can carry a review copy's admin approval to its public target when it publishes the application.

Core's `POST /v1/admin-consent/{deployment_id}` grants the full ordered list of resource requests, excluding delegated links, to all callers within their own access. Its `resources` body must match the current request list or Core returns `409`; the actor must be a Core administrator. This approval is separate from deployment and personal resource consent.

## Goals / Non-Goals

**Goals:** Prepare and automatically consent application review copies before publication, preserve existing declaration and publication behavior, fail visibly without claiming success, and make retries safe without a new consent dialog.

**Non-Goals:** Change personal consent or deployment consent, add a Core API, grant partial lists, backfill existing apps, or alter manual consent and non-application publication workflows.

## Decisions

### Grant the prepared review copy

Extend the application preparation pipeline to read each applicable review copy, preserve its existing default-star skip and ETag rules, and then grant admin consent before calling Core publication approval. Use the publishing user's token and the existing `AdminConsentApi` path encoding and grant mapping. Consent the ordered non-delegated resource requests after the update; do not derive the body from stale UI state. Exclude delegated links, even if sharing a helper that currently maps an unfiltered list. If the list has no requests, skip the grant, because Core rejects empty approval lists.

When the star already exists or an entry named `all` prevents insertion, grant the existing requests without changing the declaration. Automatic consent covers the entire list, not only the star, and regranting may update the recorded approver and time. Do not add a confirmation or disclosure: the existing Publish action triggers this behavior by design.

Granting after publication was rejected: the app could already be public while the grant fails, leaving a partial success that an approval retry cannot simply replay. A separate explicit consent confirmation was rejected by the requested workflow.

### Fail closed and retry current state

For each eligible application, a read, ETag update, or grant failure prevents the publication approval request. Surface Core's error through the existing publication error notification and refresh the review. In particular, `403` means the publishing actor cannot grant Core admin consent, and `409` means the reviewed request list changed. Do not substitute elevated credentials or silently continue.

The steps are not transactional. If a grant succeeds and a later grant or publication fails, earlier review copies can remain changed and consented. A retry re-reads current copies, does not duplicate the star, and grants their current lists again. Avoid automatic rollback: it could undo a prior or concurrent administrator approval.

### Scope and concurrency

Process only application add and add-if-absent review resources in the existing application preparation path; keep generic publication, removal, and other asset flows unchanged. Reuse Core's own list comparison as the grant-time concurrency check. A separate mutation can still occur after grant and before Core publishes: Core controls the resulting consent state, and the frontend has no shared transaction or publish precondition guaranteeing the declaration remains unchanged across both calls. Do not promise atomicity or silently re-consent a changed list without a fresh read.

## Risks / Trade-offs

- Automatic approval of `*` can grant broad READ and WRITE access within each caller's own reach, and can approve other declared requests. This is an intentional change from PR 5869's explicit-consent policy.
- A unit publication reviewer who is not a Core administrator may be able to approve publications but receive `403` on the consent grant; publication now fails instead of continuing without consent.
- Between grant and publication the review copy can change, leaving the final approval stale or absent; an atomic guarantee requires Core support.
- Failed multi-resource or publication operations can leave earlier review copies consented; retry and refresh must reflect actual Core state.
