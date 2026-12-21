# Proposal

## Why

Try Out competes with the main navigation and page-header actions for horizontal space. Its current menu restoration is tied to specific close handlers and temporarily changes the saved navigation preference.

## What Changes

- While any deployment, toolset, or evaluation Try Out is open, temporarily collapse the main navigation and prevent expansion; restore its prior state when Try Out ends.
- Hide page-header actions from Delete through Help while keeping any available Save and Discard actions usable. Restore the actions when Try Out ends.
- Keep Try Out triggers mounted while their header actions are hidden, and leave other right panels and bottom drawers unchanged.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `main-navigation`: Temporarily collapse and lock navigation expansion for Try Out, restoring the prior state afterwards.
- `app-header`: Hide the relevant page-header actions during Try Out without hiding Save or Discard.

## Impact

The change affects the shared `AppContext`, Try Out open/close paths, the navigation toggle, and detail-header action wrappers. Deployment, toolset, and evaluation Try Outs share the behavior; unrelated sidebar users must retain their current behavior. No backend or API changes are expected.

## Non-goals

- Applying the layout to other right panels, Analytics AI, or bottom drawers.
- Changing Try Out request behavior, entity editing, or persistent navigation preferences.
