# Design

## Context

See `proposal.md` for the motivation. `FileManager` is shared by multiple asset views. Files plain uploads ultimately pass `File` objects to `importPlainFiles`, which constructs paths from `File.name`; ZIP imports construct paths from archive entries. Core's file client encodes path segments. The file-manager library also uses a name restriction to decide whether an item is actionable.

Chat's plain-upload sanitizer replaces UI-kit-forbidden characters in the base name, trims trailing base-name dots and whitespace, and limits the result to 255 UTF-8 bytes. It preserves the final extension where possible and runs before conflict resolution. Its ZIP importer instead preserves entry names. Admin intentionally differs for ZIPs to prevent new restricted names.

## Goals / Non-Goals

**Goals:**
- Separate validation for new names from the ability to operate on existing Core-valid names.
- Preserve exact names, contents, selected conflict policy, and archive safety across the Core boundary.
- Confine the behavior change to the Files view and Files import routes.

**Non-Goals:**
- Automatic migration of existing files or a shared library change across repositories.
- Identical ZIP sanitization to Chat; Chat currently does not sanitize ZIP entries.

## Decisions

### Separate creation and display policies

Use Chat's UI-kit naming rule for Files creation and rename validation, while allowing listed Core-valid files to be actionable subject to normal permissions and type restrictions. Do not weaken the shared `FORBIDDEN_NAME_SYMBOLS` constant or other asset views. Verify the actual file-manager props and defaults through the UI-kit MCP before selecting the override. Core remains authoritative for invalid storage paths.

The UI-kit MCP is unavailable in this environment. The checked-in Chat integration and the installed file-manager package's public declarations establish that `forbiddenSymbolsRegExp` controls name validation and `prepareUploadFileName` runs before upload conflict detection. Files uses the control-character-only override for listed rows and validates new names separately. MCP verification remains outstanding.

Alternative: reject all restricted existing names as Chat's display policy might. This leaves the reported already-uploaded files unusable and was explicitly declined.

### Sanitize plain names before conflict detection

Apply Chat's `sanitizeFileName` semantics to new plain uploads, using the same forbidden-symbol source, byte-aware truncation, base/extension handling and fallback. Validate the resulting name against the creation and Core constraints; if it remains invalid, fail the individual file with a clear error rather than creating another unusable file. Preserve the sanitized name through the upload dialog, multipart `File`/path and result; `handleDragAndDropFiles` currently passes only `fileContent`, whose original name can otherwise undo a dialog rename. Apply the same policy to every Files plain-import entry point, including server-side requests, before conflict checks.

Alternative: reject all names requiring transformation. Sanitization follows the Chat workflow and preserves usability while ensuring restricted new plain names are not stored.

### Sanitize archive segments without losing security or identity

First apply existing ZIP path-safety, prefix and size defenses to the original entry. Replace forbidden symbols in each resulting folder segment and validate it against the folder creation policy; sanitize each leaf with the plain-file policy, preserving relative structure or respecting flat import. Report entries that cannot become valid. Detect two entries mapping to the same final file path and distinct source directories mapping to the same sanitized directory, including flat-import collisions; fail affected collisions rather than silently merging or overwriting. For a final destination already present in Core, retain Admin's selected skip/overwrite policy and report the final destination. Never mutate the original existing path merely because its name sanitizes differently.

Alternative: preserve Chat's unsanitized archive paths. The user selected sanitization despite the divergence to avoid creating restricted names. Existing archive format and traversal protections remain unchanged; do not copy Chat's unrelated archive transport or deduplication policy.

### Preserve raw file identity through every operation

Trace the representation of list metadata, action paths, query parameters and Core requests. Encode a plain path once at each wire boundary and decode it once at the matching boundary, avoiding a second `decodeURIComponent` after `URLSearchParams` has already decoded a value. Audit preview, download, export, move, delete and nested folders; literal `%`, `%20`, and separators must not be confused. Keep existing API signatures unless the representation requires an explicit boundary adaptation.

Alternative: enable the row without auditing operations. That can expose actions that fail or target a different file, particularly for literal percent escapes.

## Risks / Trade-offs

- Sanitization changes the destination name and ZIP round trips may not preserve the original path → report the actual destination and validate conflicts on it.
- Files sharing normalized ZIP destinations can overwrite one another or merge directories → detect normalized collisions and fail them explicitly.
- Enabling existing names can break security or unrelated views → scope the override to Files and retain Core/path-traversal checks.
- Chat's sanitizer leaves some extensions or fallback names unchanged → validate its output rather than assuming every result is safe.

## Migration Plan

No data migration is needed. Deploy the Files-specific behavior; rollback restores the previous UI and upload rules without renaming stored resources.
