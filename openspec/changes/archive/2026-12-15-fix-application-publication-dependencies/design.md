# Design

## Context

See `proposal.md`. `getInitialApplicationAsset` adds `DEFAULT_STAR_DEPENDENCY` only to Admin's creation draft. Publication approval currently sends only the publication path to Core; `resolvePublication` loads the pending review copy, and the existing publication update path can PUT asset resources. The dependency grid on a publication remains read-only and admin consent is keyed to the copy's declaration.

`Requests.tsx` uses object identity and closures over a particular render, whereas `DelegatedLinks.tsx` already uses stable row handlers, a latest-state ref and `link_id` lookup to cope with retained AG Grid callbacks.

## Goals / Non-Goals

**Goals:** Preserve the submitted declaration and ordering, avoid overwriting newer data, make publication retries safe, and make stale grid callbacks act on current request data.

**Non-Goals:** Introduce a new Core API, mutate unrelated resources, or infer or grant admin consent.

## Decisions

### Prepare the review copy before approval

For application add actions, read the current pending application resource on the server, append a clone of `DEFAULT_STAR_DEPENDENCY` when eligible, and persist the review copy before invoking Core's publication approval. Restrict the preparation to application resources that will be added; do not rely on a stale client-side copy. Use the current resource version or equivalent concurrency protection; on conflict or unreadable data, report an error and do not approve. Verify the available asset read/write contracts and review-copy mutability during implementation rather than assuming an unconditional PUT is safe.

Core's `ResourceController` returns the application content ETag and accepts `If-Match` on PUT; `AssetApi.getMergedWithEtag` and `AssetApi.put` expose those operations. Require a real ETag rather than the `*` no-precondition sentinel. Core's `PublicationService.approvePublication` copies each added application from its review URL to its target. Administrators have write access to review buckets, but a unit reviewer's review access is read-only: if the wildcard must be added, that reviewer receives a write error and cannot publish unless another authorized user prepares the copy. If a skip condition already applies, no write is needed. The application PUT can withdraw user-authored consent or leave an admin consent record stale, so no consent state is assumed by this frontend. The application publication button explicitly requests preparation; other callers of the generic approval API keep their existing behavior.

Appending before approval ensures an update failure cannot be reported as a successful publication. If the update succeeds but approval fails, the pending review copy can already contain the star: report the approval error, refresh the review state, and make retry idempotent. A post-approval PUT was rejected because it could leave a published application without the required dependency while reporting failure or success inconsistently.

Retain all existing entries in order, including delegated links. Skip insertion if any entry has link ID `all` or an existing request targets `*`; do not rewrite either entry. If neither skip applies and the whole declaration is at Core's 100-entry limit, fail before approval and surface an error. This preserves unique IDs and Core's one-star rule.

### Preserve explicit admin consent

Do not call the consent grant endpoint as part of publication. Adding a request changes the declaration; let Core report its resulting consent state, including a stale prior grant where applicable. Existing grants on unchanged declarations follow the current publication behavior. Approval of a publication is not approval of the new wildcard's resource access.

### Match request actions against latest state

Use the established `DelegatedLinks.tsx` pattern in `Requests.tsx`: stable callbacks read a ref containing the latest full declaration, requests, limit and change handler; find a request by its unique `link_id` and duplicate the current object rather than the retained row object. Merge into the latest full declaration so links and their ordering survive. Keep modal and star-specific rules unchanged. Looking up by reference or merely recreating column definitions is insufficient when a cell renderer retains an old callback or row object.

## Risks / Trade-offs

- **Two operations are not atomic** -> Keep the review-copy update before approval, propagate errors and make retries idempotent; do not claim a rollback if Core cannot provide one.
- **Consent changes when the wildcard is appended** -> Never grant automatically; reflect Core's actual status and retain the existing re-approval flow.
- **Concurrent edits or multiple resources** -> Read current data, guard updates against lost writes, and test each eligible resource as well as partial failures. Confirm Core's supported concurrency behavior before implementation.
- **A write can occur between preparation and approval** -> Core exposes no shared transaction or approval precondition for the review copy. The conditional PUT prevents overwriting concurrent edits, but cannot prevent a later edit before approval; an atomic guarantee requires a Core change.

## Migration Plan

No backfill: only subsequent application publication approvals prepare the default. Reverting the change stops new automatic additions; it does not remove dependencies already persisted.
