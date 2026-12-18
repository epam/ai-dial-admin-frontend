## Decisions

### D1. Admin sidebar on `ResizableContainer`, not the chat `NavigationSidebar`

Chat's `NavigationSidebar` (`@epam/ai-dial-navigation-panel`) takes a flat list of items; Admin's navigation is
groups with expandable entries and badges, and the package brings `@epam/ai-dial-chat-shared` and
`@epam/ai-dial-conversation-input` with it. Admin keeps its menu and moves only the resizable shell to the kit.

### D2. Width state in `use-sidebar-width`

The hook restores the saved width, bounds it by the viewport (432px max on desktop; up to 92% of the window below
`lg`, where the sidebar overlays the page) and saves it on resize stop. Collapsed, the container is disabled inside
a 64px wrapper, so the menu stays mounted and keeps its state.

### D3. `Drawer` wraps `SideDrawer` and keeps two guards

`SideDrawer` calls `onClose` without the event, so the inner-popup Escape guard runs in a capture-phase key handler
on a wrapper around the portaled drawer, which flags the Escape before the drawer's document listener sees it.
The scrim press is caught the same way: the drawer's overlay carries a marker class that a nested kit popup's
overlay does not.

## Risks

- The drawer takes the kit look (raised layer, header rule) instead of the sunken panel.
