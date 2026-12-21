## Why

Second step of moving Admin's layout chrome onto UI kit 2.0. The main navigation resizes through its own
`re-resizable` wiring with hand-drawn handle icons, and the right-edge drawer is a hand-built floating-ui dialog.
The kit has both: `ResizableContainer` (an accessible `separator` handle with keyboard resizing) and `SideDrawer`.

## What Changes

- The main navigation resizes through the kit `ResizableContainer`: the handle is a focusable separator named
  "Resize navigation" that also moves with the arrow keys. Width bounds, the saved width and the collapsed 64px
  rail are unchanged. The local resize icons are removed.
- The shared `Drawer` renders the kit `SideDrawer`. It keeps its behaviour: not mounted while closed, no close on
  an outside press, an Escape that closes a popup inside it does not close it. Width becomes a `width` prop (460px
  default, 600px for backfills); the backfill drawer's scrim close moves into `Drawer` as `closeOnScrimPress`.
- Footer actions show their tooltip on keyboard focus too (`Tooltip asChild`); the unused `MenuActions` is removed.

## Non-goals

- `SplitPane` stays on `re-resizable`: it splits vertically and the kit resizers are horizontal.
- `SidePanel` and the layout `Sidebar` slot are inline layout blocks with no kit counterpart.

## Capabilities

### Modified Capabilities

- `main-navigation`: the full-height navigation requirement names the keyboard-operable resize handle.

## Impact

- `components/SideBar/SideBar.tsx` (new `use-sidebar-width.ts`), `components/Common/Drawer/Drawer.tsx`,
  `components/Analytics/Common/BackfillSidebar/BackfillDrawer.tsx`, `components/Menu/MenuContent/MenuAction.tsx`.
- Deleted: `SideBar/ResizeIcons.tsx`, `Menu/MenuContent/MenuActions.tsx`, `CENTRAL_WINDOW_MIN_WIDTH`.
- i18n: `Menu.ResizeNavigation` added.
