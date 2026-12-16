# Proposal

## Why

The skill explorer cannot unpack an archive into a skill, and the Skills list lacks Copy to. This makes importing bundled files and copying whole skills into authorized organization units difficult.

## What Changes

- Add ZIP import to the shared skill explorer menus, preserving paths and using existing upload review, conflict handling, and staged Save/Discard.
- Offer Copy to for whole skills, grouping folders and bulk selections, including authorized organization-unit destinations; keep Move to unavailable.
- Reuse the destination picker and Core resource-copy operation, adapting recursive folder traversal to skill metadata and reporting partial failures.
- Update relevant specifications and cover both features with focused tests.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `skills`: ZIP import and copying skill resources and grouping folders.
- `skill-publications`: ZIP import in the shared pending-publication explorer.
- `folder-destination-picker`: skill copying independently of Move to.

## Non-goals

- Import a ZIP as a new skill from the Skills list, change the manifest through archive import, or add archive export.
- Move or rename skills, copy files within a skill, modify Core, or add Copy to for Projects.

## Impact

The shared explorer affects skill details and pending Skill Publications. FileManager, folder actions and Core integration need skill-specific handling without changing other asset types. Core's resource-copy endpoint handles whole-skill copies and destination authorization; ZIP extraction needs archive security controls and upload limits.
