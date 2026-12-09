# toolset-auth-controls Specification

## Purpose
Defines how the Log In and Log Out controls and the Authentication status on toolset views behave once an auth action completes, so the screen never shows a state the backend has already changed. Added by change `fix-toolset-auth-status-refresh` (issue #5752): `ResourceAuthButtons` (Assets, Platform and Publications toolset views) and `Toolsets/Auth/AuthButtons` (AI Gateway > Toolsets) re-read server state with `router.refresh()` instead of pushing the page's own URL. The header wrappers already omit these buttons while a form has unsaved changes, so a refresh is only reachable from a clean form.

## Requirements

### Requirement: Status and buttons update after a successful sign-out
After a toolset sign-out completes successfully, the system SHALL show the toolset's current server-side authentication state in the header buttons and the Authentication status without a manual page reload.

#### Scenario: Single-level sign-out
- **GIVEN** a toolset with authentication enabled that the user is logged in to at one level
- **WHEN** the user clicks Log Out and the sign-out succeeds
- **THEN** the success notification is shown
- **AND** the Log Out button is replaced by Log In and the Authentication status shows the logged-out state, without a page reload

#### Scenario: Two-level sign-out of one level
- **GIVEN** a toolset the user is logged in to at both the user and organization levels
- **WHEN** the user confirms Log Out for only one level and it succeeds
- **THEN** the Authentication status shows the remaining logged-in level and both Log In and Log Out stay available

### Requirement: Status and buttons update after a successful sign-in
After a non-OAuth toolset sign-in (API key) completes successfully, the system SHALL show the toolset's current server-side authentication state in the header buttons and the Authentication status without a manual page reload.

#### Scenario: API-key sign-in
- **GIVEN** a toolset with API-key authentication that the user is not logged in to
- **WHEN** the user submits a key and the sign-in succeeds
- **THEN** the success notification is shown
- **AND** the Log Out button appears and the Authentication status shows the logged-in state, without a page reload

### Requirement: Partial multi-level failure still reflects what changed
When an auth action covers several credential levels and at least one level succeeds, the system SHALL show an error notification for each failed level and SHALL still show the refreshed authentication state.

#### Scenario: One of two levels fails to sign out
- **GIVEN** a toolset the user is logged in to at both levels
- **WHEN** the user logs out of both and one request succeeds while the other fails
- **THEN** an error notification is shown for the failed level
- **AND** the Authentication status reflects the level that was signed out

#### Scenario: Every level fails
- **WHEN** every requested level fails
- **THEN** only error notifications are shown and the displayed state is unchanged
