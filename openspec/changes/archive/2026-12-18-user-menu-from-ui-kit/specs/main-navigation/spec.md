## MODIFIED Requirements

### Requirement: Desktop account menu
The desktop footer SHALL show the account menu described by the `app-header` "User avatar" requirement: the kit `UserMenu`, with the avatar and the user's name while navigation is expanded and the avatar alone while it is collapsed. Its popover SHALL open above the trigger, remain inside the viewport and be operable by keyboard in both navigation states.

#### Scenario: Open the account menu from the footer
- **WHEN** the user activates the desktop footer avatar
- **THEN** the account menu opens within the viewport with Appearance and, for a signed-in user, Log out, and can be operated by keyboard

#### Scenario: Collapsed navigation
- **WHEN** desktop navigation is collapsed
- **THEN** the footer trigger shows the avatar without the user's name
