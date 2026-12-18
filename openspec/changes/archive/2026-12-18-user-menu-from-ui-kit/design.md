## Context

Chat renders the kit `UserMenu` from `components/Navigation/SidebarNavigation.tsx`, building its rows in
`hooks/navigation/useAccountMenu.tsx`. Admin renders its own `UserMenu` in two places: the mobile header
(`Header.tsx`) and the desktop navigation footer (`Menu/MenuContent/MenuContent.tsx`, `isInSidebar`).

## Decisions

### D1. One `UserMenu` wrapper, kit component inside

`Header/User/UserMenu/UserMenu.tsx` keeps its name and its two call sites and now wraps the kit `UserMenu`. It
maps the session (name, email, image), the themes from `ThemeContext` and the logout flow onto the kit props.
A new `isCompact` prop maps to the kit's `compact`: the header always passes it, the footer passes it while
navigation is collapsed. Placement stays as before: `bottom-end` in the header, `top-start` in the footer.

### D2. Appearance submenu instead of the Settings dialog

The Settings dialog only held a theme select with Save and Cancel. The kit's `appearance` submenu offers the same
choice and applies it at once, as Chat does. The kit hides the row with fewer than two themes, as Admin hid the
Settings row with no themes. The dialog and its keys are removed.

### D3. Log out only with a session

The kit offers a Log out row and no Login row. With authentication enabled, `proxy.ts` (`withAuth`) redirects
to sign-in before a page renders, so a page without a session exists only while `useSession` loads. The menu
hides Log out until the session is there instead of showing Login. With authentication disabled there is no
Log out, as before.

### D4. Trigger name

The trigger keeps the accessible name "Account settings" (`triggerAriaLabel`), so the header and footer tests
and screen-reader users keep the same name. When the session has no name, "Account settings" is also passed as
the kit's required `name`, and the initials avatar is built from it.

### D5. Avatar colour

Admin does not pass `avatarColor`; the kit picks the colour from the name, which matches the existing
requirement that the same user always gets the same colour.

## Risks

- The expanded footer trigger now shows the name next to the avatar, so the footer row is wider. The wrapper
  gets `min-w-0`, so the kit trigger can truncate a long name instead of pushing the actions out.
- The kit trigger replaces the local open state (close icon, tooltip). The kit's own states apply.
