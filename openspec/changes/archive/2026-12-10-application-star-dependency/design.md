# Design

## Context

See `proposal.md` for motivation. Facts about the current code and about Core that shape the approach:

- The `Resource Dependencies` tab (`Assets/Entities/Apps/ResourceDependencies/`) already owns the editor, the
  Admin consent block (`AdminConsent/`, `use-admin-consent.ts`) and the Core client (`server/core/admin-consent-api.ts`).
  Only the path rules in `utils/validate-dependency.ts` stand between a user and the star: `*` fails the
  type-root check and the wildcard check.
- Core already accepts the star in a declaration (`ResourceDependencyValidator`: one per list, never delegated,
  `READ`/`WRITE`), reads `access` case-insensitively, and compares the grant body with the declared list as
  plain `{url, access}` entries, so a star entry needs no special casing there. Admin consent may be given on
  config applications, public and review buckets and the administrator's own bucket; the approval moves with
  the application on publish (`AdminConsentService.moveAdminConsent`).
- A publication is enriched in `server/publications/resolver/resolve.ts`, which already picks the URL of the
  application it loads from the publication status: `reviewUrl` while pending, `targetUrl` once approved,
  `sourceUrl` once rejected. The consent block has to address that same URL.
- `admin-consent-api.ts` builds `v1/admin-consent/applications/{appPath}` for non-platform applications from a
  bucket-relative path (`public/my app__1.0`), whereas a publication carries full resource URLs
  (`applications/<bucket>/<path>`).
- `getInitialApplicationAsset` (`Assets/Entities/Apps/utils.ts`) is the one place a new application's initial
  body is assembled for both buckets.

## Goals / Non-Goals

**Goals:**
- Reuse the existing tab, consent block and client; add no second implementation of any of them.
- Keep the star's special rules in one place (validation util + modal), not scattered across components.

**Non-Goals:**
- No new Core endpoint, no change to how Core stores consent.
- No editing of a declaration inside a publication.

## Decisions

### D1. The star is entered as the literal path `*`

The modal's `Target path` field accepts `*`; no separate "Add star" button or toggle.

- Why: it is exactly the form Core stores and what an administrator reading Core's docs expects; the grid,
  JSON editor and modal then agree; zero new state in the modal or the form model (`DependencyFormValues`).
- Alternative: a dedicated "Add star" button with a fixed row. Rejected: a second entry point to one
  entry, a second place to keep in sync with the cap/duplicate rules, and no gain once the note under the
  field explains the star.

Implementation consequence: `validatePath` returns early for `*`; a new `isStarPath` helper in the same util
is the single definition. `validateAccess` skips the applications/toolsets write rule for it (it already
would, `*` is not in `WRITE_FORBIDDEN_TYPE_ROOTS`, but the test pins it). The one-star rule belongs to
`validateDependency`, which gets the other entries' paths next to `otherLinkIds`.

### D2. One-star rule needs the other entries, so the modal gets them

`DependencyModal` already receives `otherLinkIds` for the uniqueness rule. It receives, in the same way, whether
another entry is already the star (`hasOtherStar`), computed in `Requests.tsx` from the requests excluding the
edited one. The pure validator takes that boolean; it does not learn about the declaration.

### D3. Duplicate is not offered on the star

`utils/columns.tsx` already hides Duplicate when the cap is reached; the same predicate also hides it on a
star row. Alternative (duplicate with a different Link ID and let validation fail on save) rejected: Core
answers `400` and the user learns it only at Save.

### D4. Default star is added in `getInitialApplicationAsset`

The star is part of the initial asset for both destinations, before `...initialValues`, so a seeded
`resource_dependencies` (for example from an app runner) replaces it rather than being merged with it.

- Why: that function is the single assembly point; the modal, the create action and the post-create
  navigation stay untouched, and "no control in the modal" holds by construction.
- Alternative: add it in the server action `createApplication`. Rejected: it would also hit any other
  caller of the action (import, copy) and contradicts "copy and import keep the source's declaration".
- The entry is built from a constant (`DEFAULT_STAR_DEPENDENCY` in the `ResourceDependencies` feature's
  `constants.ts`, with `STAR_TARGET = '*'` and `DEFAULT_STAR_LINK_ID = 'all'`) and cloned on use, because the
  asset is mutated by the form.

### D5. Star warning is derived from the saved declaration

The approve confirmation (`AdminConsent/ConsentDialog.tsx`) already receives the saved resources
(`toApprovedResources`). It shows the warning when any of them has path `*`. No new prop.

### D6. Publication tab is the same component, in a read-only mode

`ResourceDependencies` / `Requests` get an `isReadOnly` prop (the links view already has one). In read-only
mode `Requests` renders the consent block and the grid without Add, Edit, Duplicate and Remove, and passes
`isDirty = false` because the declaration cannot change. The publication tab renders `Requests` directly:
the `Requests | Delegated links` switcher and the links grid are not shown, since Core ignores links in an
approval and a publication of a platform application does not exist.

- Why: one grid, one consent block, one set of tests for the behaviours that are shared.
- Alternative: a separate `PublicationResourceDependencies` component. Rejected: it would copy the
  state matrix and dialogs and drift.
- Alternative: make the grid editable on the publication. Rejected: the reviewer decides on what was
  submitted; an edit would also change the list under an existing approval and leave it `stale`.

### D7. The consent path of a publication comes from the same URL as the loaded application

`ApplicationDetails`/`TabsContent` already hold the enriched `PublicationApplication`. The server resolver, which
already chooses the URL by status, also exposes the application's bucket-relative path used for consent
(`resolvedPath`, derived from `resolveResourceUrl` by dropping the leading `applications/`). The tab passes it as
`appPath`; `AdminConsentApi.getAdminConsentUrl` is not changed, because it already expects that form for
non-platform applications.

- Why: a path derived anywhere else (for example always `reviewUrl`) would show the wrong copy once the
  publication is approved, and the status choice is already made in one tested place.
- A rejected publication resolves to the author's `sourceUrl`, which Core refuses (`403`); the existing
  "consent unavailable → no-data state" handles it without a special case.
- Alternative: always use `reviewUrl`. Rejected as above.

### D8. The publication save is unaffected

`isDeclarationDirty` is false on this tab and nothing edits `resource_dependencies`, so the publication's own
Save/Discard (`View.tsx`) neither sees nor sends anything new. Consent calls are immediate server actions and
do not go through the publication draft, as on `Assets ▸ Applications`.

## Risks / Trade-offs

- **A default star in every new application widens what an approved application can reach** → creation never
  approves; Admin consent starts `Not approved`; the approve dialog states the reach in the error colour;
  an administrator can remove the star before approving. Core's runtime still requires each user's consent
  or an explicit administrator approval.
- **Review-copy approval is lost if the publication is re-pointed at another source** (Core starts the new
  copy unapproved) → the block re-reads on open and shows `Not approved`; nothing is cached across views.
- **The publication view can be open while the review copy changes** → the grant carries the reviewed list
  and Core answers `409` on a mismatch; the status re-read after the error refreshes the grid.
- **A star in a list already holding a user-authored star** cannot exist (one per list); the validator and Core
  agree. A config file with several stars is a Core concern: Core uses the first.
- **Helper text for `*` adds i18n keys in two places** (modal note, dialog warning) → both are plain keys in
  `ResourceDependenciesI18nKey`; no duplication of wording between them beyond the shared meaning.

## Migration Plan

No data migration and no flag. Deploy as a normal release. Rollback is a revert: applications created in the
meantime keep a star in their stored declaration, which Core and the previous Admin Panel version treat as a
valid entry (the previous editor would show a row it cannot re-validate until the path is changed; saving the
application without touching that row sends it back unchanged).

## Open Questions

- Wording of the star note and the approve warning (English only for now, as for the rest of the feature);
  to be settled in review of the i18n keys, with no effect on the specs.
