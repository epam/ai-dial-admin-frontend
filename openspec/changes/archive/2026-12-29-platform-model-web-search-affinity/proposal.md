# Proposal

## Why

Administrators cannot configure DIAL Core's per-model web search affinity from Assets > Models, even when Anthropic upstreams cannot read one another's encrypted search results. The setting and its upstream-ID prerequisite need an accessible, validated model-asset control.

## What Changes

- Add an off-by-default web search affinity switch to model asset properties, backed by Core's optional `webSearchAffinity` boolean.
- When enabled, require an ID for each configured upstream and explain the operational and privacy implications.
- Preserve absent values until explicitly changed and round-trip the setting through the existing Core model-resource API.
- Cover the control, validation, and persistence with automated tests.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-models`: expose and validate web search affinity on model assets only.
- `model-resources-core-api`: round-trip the field and correct the Core validation description for this setting.

## Impact

- `apps/ai-dial-admin/src/components/Assets/Platform/Models/Properties.tsx`, the shared upstream editor, model resource types, localization and their tests.
- DIAL Core model resources consume `webSearchAffinity` as described by ai-dial-core PR 2412; older Core versions do not accept the new field.
- The shared upstream editor also serves other surfaces, which must retain their current behavior.

## Non-goals

- Adding a switch to Entities > Models, Routes or any other asset.
- Implementing Core's request routing, encrypted-content stamping or provider behavior.
- Changing model availability based on provider or probing Core version support.
