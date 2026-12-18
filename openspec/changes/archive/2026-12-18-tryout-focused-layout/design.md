# Design

## Context

`AppContext` owns the navigation preference and the shared sidebar. The Try Out hooks currently toggle the stored navigation state and track whether they closed the menu; some callers bypass the common open hook, and unmount cleanup calls the raw sidebar close function. `DetailHeader` renders Help separately from its action wrappers. Some Try Out triggers close the sidebar on unmount, so removing the trigger with its hidden actions would close the panel immediately.

## Goals / Non-Goals

**Goals:** Centralize the temporary Try Out layout lifecycle, keep the saved navigation preference intact, and preserve mounted action state and accessible controls.

**Non-Goals:** Changing other sidebar layouts, Try Out content, navigation routes, or the responsive behavior outside a Try Out session.

## Decisions

### Represent a Try Out session explicitly

Track a Try Out session separately from generic `sidebar.show` and sidebar position. Route deployment, toolset, and evaluation entry points, including the test-case list, through the same session lifecycle. Opening another Try Out while one is active must not overwrite the original navigation state; ending or replacing the session must clear the temporary layout exactly once. Generic sidebars and bottom drawers do not opt in.

The alternative, inferring Try Out from `sidebar.show` or a CSS class, would also affect unrelated panels or couple behavior to presentation.

### Separate temporary collapse from the saved preference

Keep the user's navigation preference unchanged in local storage and derive the displayed collapsed state while a Try Out session is active. Disable the navigation expansion control, with an accessible explanation, and allow navigation through the collapsed rail. Ending the session, including close, unmount, navigation, or replacement, returns to the previous preference. This avoids the current toggle-and-restore sequence and its stale-state and persistence risks.

### Hide actions without unmounting them

Use the Try Out session state in the page-header action regions and the separate `DetailHeader` Help control. Keep the affected actions mounted while hiding them from layout, keyboard navigation, and the accessibility tree; keep Save and Discard available when the current edit state offers them. Preserve existing read-only, mobile, and adaptive-action behavior when the panel closes.

Conditional unmounting is unsuitable because Try Out triggers have close-on-unmount cleanup. Hiding all header contents would also remove Save and Discard.

## Risks / Trade-offs

- [Stale cleanup closes a replacement panel] → Make session ownership and close/replacement behavior explicit, and test repeated opens and unmounts.
- [Hidden controls remain focusable or retain focus] → Use an accessible hiding mechanism and move focus to the Try Out panel when its trigger becomes hidden; restore focus to a visible, appropriate control on close.
- [The disabled toggle is confusing, especially below `lg`] → Explain the temporary restriction accessibly and retain an operable panel close control.
- [Shared header or sidebar changes affect unrelated pages] → Exercise representative deployment, toolset, and evaluation entry points and verify other sidebar and drawer behavior stays unchanged.
