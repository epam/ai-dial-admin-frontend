# Proposal

## Why

On the plugin create popup and the plugin details page, the selected provider's description is a separate,
disabled textarea under the Targets field. It looks like an editable instance field that has been locked, so
users wonder why they cannot change it and what it belongs to. It is helper text about the chosen PluginId, and
should read as such.

## What Changes

- The provider description is shown as the caption under the PluginId selector (the 2.0 `Select` has a `caption`
  prop) instead of a separate disabled Description field.
- The caption appears only when the description is non-blank, and follows the selected provider.
- The disabled Description control is removed from the plugin Properties.
- Targets stays a read-only field, unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `platform-plugins`: "Provider metadata follows PluginId" - Description moves from a following field to a caption
  on PluginId.

## Impact

- `components/Assets/Platform/Plugins/CreateProperties.tsx`, shared by the create popup (`CreatePluginModal`) and
  the details page (`Properties.tsx`).
- Specs `CreateProperties.spec.tsx`, `Properties.spec.tsx`, `CreatePluginModal.spec.tsx`, `View.spec.tsx` that
  assert the Description field.
- No server, model or i18n change expected.

## Non-goals

- Changing Targets or the read-only Schema section.
- Truncating or expanding long descriptions; the caption wraps.
- Touching `DescriptionControl`, which other entities still use.
