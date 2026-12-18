## Why

The account menu is hand-built on the kit `Dropdown`: its own avatar button, its own menu header, a Settings
dialog that holds a single theme select, and two workarounds (a focus-guard `tabindex` patch and a remount on
resize). DIAL Chat already uses the kit's 2.0 `UserMenu` for the same job. Moving Admin onto it gives both
products one account menu and removes the local copy. This is the first step of moving Admin's layout chrome to
the UI kit 2.0.

## What Changes

- The mobile header and the desktop navigation footer render the kit `UserMenu` instead of the local
  `Dropdown` + `AvatarButton`.
- The trigger shows the avatar alone in the mobile header and in collapsed navigation, and the avatar with the
  user's name in expanded navigation, as in Chat.
- The theme is chosen in the menu's Appearance submenu and applies at once. The Settings dialog, which only
  held the theme select, is removed together with its translation keys.
- Log out stays behind the existing confirmation. It is shown only when authentication is enabled and a session
  exists.
- The Login row for a missing session is dropped: with authentication enabled the proxy signs the user in
  before any page renders, so the row was only reachable during the session load.
- `AvatarButton`, `UserIcon`, the focus-guard patch and the resize remount are deleted.

## Non-goals

- Help stays a separate header button; its link depends on the current page.
- Footer actions (Import, Export, System properties) and the home page are separate migration steps.
- No product links or help sections in the menu yet.

## Capabilities

### Modified Capabilities

- `app-header`: the user avatar requirement describes the kit user menu; the sidebar toggle no longer shares its
  button with the avatar.
- `main-navigation`: the desktop account menu is the kit user menu.

## Impact

- `apps/ai-dial-admin/src/components/Header/User/UserMenu/UserMenu.tsx` rewritten; `Header.tsx` and
  `Menu/MenuContent/MenuContent.tsx` pass `isCompact`.
- Deleted: `Header/User/AvatarButton.tsx`, `Header/User/UserMenu/UserIcon.tsx`, `SettingsModal/`.
- i18n: `Header.Appearance` added; `SettingsModal.*` and `Auth.Login` removed.
