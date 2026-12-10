# Proposal

## Why

DIAL Core now lets an application act on a user's own data through a **star** resource dependency
(`target.url = "*"`), once the user consents or an administrator approves the application's list
(ai-dial-core #2446, #2454). Clients are expected to declare the star in new applications and to let an
administrator approve the list explicitly. Admin Panel does neither: its dependency editor rejects `*`,
newly created applications carry no declaration, and the Admin consent block exists only on the
Assets ▸ Applications detail view, not where an administrator reviews a publication.

## What Changes

- The `Resource Dependencies` editor accepts the star as one dependency entry: a single `*` target per
  declaration, rights `Read` / `Write`, `Required` off by default, with the star's own rules instead of the
  path rules (it is not a path, and Core clamps `Write` on `applications` / `toolsets` itself).
- A new public-bucket or platform-bucket application is created with the star already declared
  (`link_id: "all"`, `target.url: "*"`, `access: ["READ","WRITE"]`, `required: false`). There is no control
  for it in the creation modal. Copy, import and "save as new version" keep the source's declaration.
- The Approve / Re-Approve dialog warns when the saved declaration holds the star: an approval gives the
  application the data of **every** calling user, with that user's rights, an administrator's included.
- The application publication detail view gets a `Resource Dependencies` tab, so an administrator can
  review the declaration and approve it on the publication's review copy; Core moves the approval with the
  application when the publication is approved. The same block keeps working on the published application.

## Capabilities

### New Capabilities

- `application-publication-resource-dependencies`: the `Resource Dependencies` tab of an application
  publication, and the Admin consent block bound to the publication's review copy.

### Modified Capabilities

- `application-resource-dependencies`: the star entry in the editor, its validation and persistence shape,
  and the star warning in the approve confirmation.
- `assets-application-creation`: a created application declares the star by default.

## Impact

- Code: `Assets/Entities/Apps/ResourceDependencies/` (validation, modal, grid, approve dialog),
  `Assets/Entities/Apps/utils.ts` (`getInitialApplicationAsset`), `Publications/View` and
  `Publications/Assets/Application`, `utils/tabs/utils.ts` (publication tabs), `server/core/admin-consent-api.ts`
  (path of a review copy), `locales/en.ts` and `constants/i18n.ts`.
- API: the existing Core endpoints `GET|POST|DELETE /v1/admin-consent/{deployment_id}` only; no new calls.
  Core accepts the star in a declaration and in the grant body, and reads `access` case-insensitively.
- Behaviour: every newly created application can, after a user consents (or an administrator approves),
  read and write that user's data. This is intended, and it is why the creation default is unapproved and
  the approve dialog states the reach.

## Non-goals

- No bulk action and no migration: existing applications keep their declarations.
- No approval of an application in another user's unpublished bucket; Core answers `403`.
- No user-consent UI (that is Chat's: asking the user, "My consents").
- No admin-backend (`Applications`) support; it keeps its `Dependencies` tab.
- No automatic approval, anywhere.
