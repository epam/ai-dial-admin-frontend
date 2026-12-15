# Design

## Context

`FileManager` receives destination requests from `@epam/ai-dial-react-file-manager` and renders `MoveDestinationPanel`, which shares the folder tree with form pickers. The move callback delegates to the asset and file list handlers, which call Core's move operation; folder moves use `changeFolder`. None of these move calls preserves the source. The existing entity duplicate flow fetches a full entity and creates a new one, but opens a different form and navigates after creation.

## Goals / Non-Goals

**Goals:**

- Provide Copy to wherever Move to is available, including folder rows, tree menus and bulk selections.
- Reuse destination selection and folder browsing while preserving source data and overwriting destination conflicts.
- Report full and partial results, respecting permissions and read-only behavior.

**Non-Goals:**

- Change Move to, drag-and-drop move, or the existing Duplicate form.
- Add the action to otherwise unsupported views or rows.
- Modify Core or the file-manager library.

## Decisions

1. Generalize the existing destination panel for copy mode, retaining the shared tree, search, folder creation, hidden-folder behavior, and cancellation. Use copy-specific text and disable the source folder and the selected folder and its descendants. Keep form-picker behavior unchanged.
2. Configure the existing Copy action in the file manager's row, tree, and bulk menus. Because the library does not apply its restriction hook to Copy, validate protected unit folders before starting any copy, including bulk copies.
3. Use Core's `POST /v1/ops/resource/copy` via the installed SDK, with `overwrite: true`, for each resource. Core checks source READ and destination WRITE, and additionally requires source WRITE for applications and toolsets. Core rejects folder copy, so walk paginated recursive metadata and copy its resource entries, including folder markers. Never use move to implement copy.
4. The library's destination request routes confirmation through an interactive conflict resolver, which permits alternatives to overwrite. The copy path must explicitly enforce the requested overwrite behavior while preserving the move flow.
5. Refresh the destination after success or a failed copy that may have written to it and report backend errors and request IDs. Core's standard copy semantics apply: protected application/toolset fields or credentials may not be copied, and referenced-file conflicts can fail after a destination write even with overwrite enabled. No backend change is in scope.

## Risks / Trade-offs

- The installed file-manager does not disable Copy using its restriction hook; reject protected unit folders before a request is confirmed, including bulk selections.
- Core's application and toolset copy can omit protected fields or credentials and can fail on referenced-file conflicts after writing the destination. These standard Core semantics are accepted.
- Overwriting is destructive to conflicting destination resources by request; source resources must never be deleted or modified.
- Permissions, versioned names, attachments, and backend error behavior require explicit coverage across supported types.
