# Proposal

## Why

Users can create resources and folders in writable organizational-unit roots, but cannot choose Import or Files there, even though those actions are available in ordinary folders. This forces users to create a subfolder to import into a unit.

## What Changes

- Offer the existing Import action at writable unit roots for asset applications, toolsets, and prompts, and the existing Files upload action for files.
- Reuse the existing import dialogs, destination handling, formats, conflict resolution, progress, and notifications.
- Preserve read-only and unit ownership authorization and existing behavior for ordinary folders and other asset views.
- Verify the Core-backed import paths accept the unit root as a destination; do not silently redirect imports into a subfolder.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `org-units-folders-storage`: Allow the existing content import and upload actions in authorized unit root folders.

## Impact

- The shared `FileManager` toolbar affects the Applications, Toolsets, Prompts, and Files listings; other views must retain their current actions.
- Existing `BaseAssetList` and `FilesList` import handlers and Core-backed imports remain the integration paths.
- Component and import-flow tests must cover permissions and destination paths.

## Non-goals

- Changing import formats, conflict resolution, unit ownership, or authorization policies.
- Changing unit folder export or Move, Rename, and Delete restrictions.
- Adding import actions to Skills, Projects, Conversations, or other views that do not currently offer them.
