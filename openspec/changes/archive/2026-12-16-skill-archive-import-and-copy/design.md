# Design

## Context

See `proposal.md` for motivation. `SkillExplorer` is shared by asset details and pending publications. Its upload dialog validates candidates, resolves collisions and stages files; Save is owned by the surrounding view. The Skills list uses `FileManager`, but its action allowlists and `COPY_RESOURCE_TYPES` exclude skills. Core's copy API supports whole complex resources but not grouping folders; moves across organization-unit owners are restricted.

## Goals / Non-Goals

**Goals:** Preserve existing staging and destination-picker interactions; safely process untrusted ZIP files; copy a complete skill, including its files, without modifying the source.

**Non-Goals:** Introduce a second skill editor or a new Core endpoint; change other asset types' behavior; create empty grouping-folder markers while copying.

## Decisions

1. Add an explicit ZIP action to both shared Add menus. Decode entries into explicit relative-path/file candidates, then feed the existing upload review and staging pipeline; do not rely on `File.webkitRelativePath` for synthetic files. Preserve paths exactly beneath the chosen target rather than stripping a common top-level directory. The existing root-manifest rule and clash dialog apply. Importing directly to Core was rejected because it would bypass Save/Discard and publication save ordering.
2. Handle untrusted archives with bounded entry count and compressed/inflated sizes, CRC and overlap checks, symlink rejection, and traversal/absolute-path/invalid-path rejection before files enter staging. Adapt the shared `server/zip/zip-safety.ts` controls and limits at an appropriate trusted boundary; do not import its server-only configuration into browser code unmodified. Reject corrupt or unsafe archives with a localized error and no staged changes. Empty directories have no persisted representation. The existing Files ZIP prefix rule cannot be applied unchanged because skill archives contain paths relative to the selected target.
3. Enable copy for Skills independently of Move, without changing the shared Skills/Projects allowlist for Projects. Reuse the copy destination panel, read-only and unit-folder restrictions, conflict semantics and result notifications from the existing file manager. Allow authorized destination unit folders, but never copy an organization-unit folder itself as an ordinary grouping folder. Core enforces permissions and rejects skill roots colliding with unit folders.
4. Copy each whole skill with `POST /v1/ops/resource/copy`, using skill URLs and the existing overwrite behavior. For grouping folders use paginated recursive skill metadata to enumerate skill resource roots, remove the trailing slash Core's listing attaches to item URLs, preserve relative paths, and copy each root. Do not use the generic flat-resource metadata reader or copy files individually: neither preserves the complex-resource boundary. Skip empty folders as in the existing copy flow, reject copying into self/descendants, and report partial failures without deleting sources; refresh the destination even after possible partial writes.

## Risks / Trade-offs

- [Overwrite replaces an entire destination skill] → Match existing Copy to overwrite semantics and test that the source remains unchanged; report failures and partial completion clearly.
- [Malicious ZIPs exhaust memory or escape the target] → Bound compressed and actual inflated bytes, validate every path before use and reject unsafe entries and archives before staging.
- [Folder copies can partly succeed] → Do not claim atomicity; preserve sources, refresh destinations after attempts, surface errors and allow retry.
- [Shared explorer affects publications] → Reuse the same controls while retaining read-only gating and existing publication Save ordering.
- [Unit ownership and structure] → Reuse unit restrictions and let Core authorize each destination, including 403/409 responses; do not emulate a move.

## Migration Plan

Deploy the frontend with a Core version supporting whole-skill resource copy. No data migration is required; rolling back the frontend removes the new actions and leaves previously saved or copied skills intact.
