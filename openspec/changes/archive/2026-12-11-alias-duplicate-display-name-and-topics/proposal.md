# Proposal

## Why

Duplicating an alias can ignore the display name entered in the popup (#5840). Alias topics are editable only through JSON (#5842), making common catalog metadata harder to manage.

## What Changes

- Preserve the popup's display name when duplicating a Public or Platform alias.
- Expose the existing Topics control on alias Properties, bound to the alias's `descriptionKeywords`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `aliases`: Use the entered duplicate display name and edit topics on the Properties tab.

## Non-goals

- Adding Topics to the create wizard or changing Core's topic inheritance behavior.
- Changing duplication behavior for other entity types or the Core API.

## Impact

The shared duplicate popup and Topics control need alias-specific field handling; existing application, toolset, model and interceptor behavior must remain intact. Alias details continue to use the existing Core alias save contract and notification handling.
