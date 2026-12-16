# Design

## Context

See `proposal.md` for the motivation. `FileManager` derives write access from the current route namespace and folder path, then removes `uploadFiles` from the Create menu whenever the selected path is a unit root. This shared action is Import for applications, toolsets and prompts, and Files for the Files listing.

`BaseAssetList` and `FilesList` pass the selected folder to their existing import handlers. Asset imports resolve entries relative to that destination; Files uploads use their own Core-backed path. A comment on the existing menu restriction claims unit folders cannot receive imported resources, but the reason and present Core behavior have not been verified.

The local DIAL Core checkout's `docs/org-units.md` describes write grants for files, prompts, applications and toolsets inside units. Its `OrgUnitApiTest.testMovesStayInsideTheirUnit` writes a file directly under a nested unit root after creating that unit. `OrgUnitEditApiTest` and `OrgUnitToolSetAdminApiTest` also exercise direct prompt, application and toolset PUTs under unit roots. The frontend asset importer writes individual resources through `AssetApi.put`, and the file importer uploads each file by its resolved path; neither submits the unit folder itself as the resource.

## Goals / Non-Goals

- Expose the existing route-specific action at a unit root without weakening authorization or changing other unit-folder restrictions.
- Preserve direct destination paths and existing error handling instead of inventing a fallback destination.
- Do not introduce a new import workflow or API contract.

## Decisions

### Use the existing toolbar and import flows

Remove or narrowly relax the unit-root-specific `uploadFiles` filter in `FileManager`, while retaining `getToolbarOptions` and the existing `isReadOnly` gate. The existing route-specific actions determine which entries appear; views without an upload action must not acquire one. This is preferable to separate unit-specific buttons or duplicate import handlers because ordinary folders already use the required dialogs and destination flow.

### Keep the selected unit root as the destination

Continue passing the current folder through `customUploadFileAction` and the existing `BaseAssetList` or `FilesList` handler. Preserve archive hierarchy and flat-import settings as currently implemented. Verify selected-root paths, including nested units, through the relevant flows and Core contract. Do not redirect to `public/` or create a child folder as a workaround: either would change the user's selected destination.

### Keep failure handling explicit

Core remains authoritative for write access and import results. Keep existing progress, success, partial failure, and error notifications. The old comment claims an import restriction but does not establish whether it still exists; if Core rejects direct unit-root imports, identify the contract or backend dependency before claiming end-to-end support rather than silently changing destination semantics.

## Risks / Trade-offs

- [The original restriction may reflect a Core limitation] → Confirm the Core-backed resource and file write contracts for unit roots and exercise the existing paths; surface any backend dependency instead of bypassing it.
- [The shared toolbar also serves other views] → Cover all four requested routes, normal folders, read-only access, and unaffected views in focused tests.
- [A missing selected-folder argument can fall back to `public/`] → Test the actual menu callback through both asset and file listing handlers with the exact unit root destination.

## Migration Plan

No data migration is needed. Deploy the frontend change after confirming Core support; rollback restores the prior menu filter.
