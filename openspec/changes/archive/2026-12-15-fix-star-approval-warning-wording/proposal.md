# Proposal

## Why

The resource-dependency approval warning says the application can read and write every caller's data even when the saved star grants only read access (Issue #5861). Administrators need a warning that accurately describes the scope without inventing permissions.

## What Changes

- Make the existing star warning describe access as limited by the saved declaration, without asserting read and write rights.
- Preserve the warning's explanation of caller rights, administrator inclusion, and approval for all users.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `application-resource-dependencies`: The approval warning must not claim rights absent from the saved star declaration.

## Impact

- The `ResourceDependencies.StarApproveWarning` English localization and its approval-dialog tests.
- No API, permission, approval-flow, or shared-component changes.

## Non-goals

- Dynamically composing a different warning for each access combination.
- Changing the rights listed in the approval dialog or how consent is granted.
