---
name: ui-kit-review
description: Review a diff or pull request for @epam/ai-dial-ui-kit adoption — hand-rolled markup the kit already provides (ErrorText, CaptionText, StateScreen, Notification, LinkButton, Dropdown, Spinner, …), legacy Dial* components, ErrorText/CaptionText a11y wiring, icon stroke, and typography that does not come from the kit dial-*-text scale (raw Tailwind sizes, font CSS, unknown classes). Use when reviewing a PR or local changes for UI kit usage, or as the UI-kit pass of code-review-and-quality.
---

# UI kit review

Find the places in a change where code re-implements something
`@epam/ai-dial-ui-kit` already ships, or uses the kit in a way the installed
version no longer supports. Report verified findings only — a regex hit is a
candidate, not a finding.

The standing rules this review enforces live in `.claude/rules/components.md`
§5 (design system first, typography) and `.claude/rules/a11y.md`; this skill is
the procedure for checking a change against them.

## Inputs

| Mode         | Diff source                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Local        | uncommitted changes (`git diff HEAD`) — the default                                                                                |
| Branch       | the branch against its base, `--base origin/development`                                                                           |
| Pull request | only when the user gives a PR number or URL — `--pr <n>` (uses the `gh` CLI)                                                       |
| Whole repo   | an audit of all code, not a change — `--all` (every tracked line at `HEAD`; commit or stash first, uncommitted edits are not seen) |

Review comments on GitHub are written in English, and are posted only when
the user explicitly asks (AGENTS.md hard constraint); otherwise the report goes
to the chat.

## Workflow

1. **Collect candidates.** Run the scanner over the added lines, from the repo
   root:

   ```sh
   node .claude/skills/ui-kit-review/scan-diff.mjs [--base <ref> | --pr <n> | --all]
   ```

   It groups hits by signal (table below) and flags any `dial-*-text` class
   that the installed kit CSS does not define, and any scale step written
   without its `-text` suffix (`dial-small`, `dial-h3`). It reads added lines in
   `apps/*/src` and `.svg` assets under `apps/*/public`, and never decides anything. Without `node_modules` it
   skips the `dial-*-text` check (the bare-step check still runs) and reports every `Dial*` name, including
   admin's own `@/models` types (`DialRole`, `DialApplication`, …) — run
   `npm install` first.

2. **Pin the kit version.** Read `@epam/ai-dial-ui-kit` in the root
   `package.json`, and skim the matching section of
   `node_modules/@epam/ai-dial-ui-kit/dist/CHANGELOG.md` for behaviour the
   diff relies on (a dev version `x.y.z-dev.N` maps to release `x.y.z`).
   The `ai-dial-ui-kit` MCP server reads `dist/components-manifest.json` once,
   when it starts: after a kit bump in the same session, reconnect it (`/mcp`)
   before trusting a "not found" — a stale process still answers for the old
   version.

3. **Verify every candidate.** Read the surrounding code, then confirm the
   replacement with the `ai-dial-ui-kit` MCP tools (`getEntityDetails`,
   `searchEntity`, `getMigrationGuides`) — never grep the kit. A replacement
   counts only when the kit component keeps the behaviour, the theming hooks
   and the a11y semantics of the hand-rolled code. If it cannot, it is a kit
   gap, not a finding. Check `src/components/Common/` too: a shared wrapper
   there may already be the agreed replacement.

4. **Report** with the format below.

## Signals and what to check

| Signal                  | Usually means                                                        | Before flagging, check                                                                                                                                                                                                                                                                                                                         |
| ----------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `error-text-markup`     | `dial-tiny-text text-error` span/p → `ErrorText`                     | 14px+ screen-level messages (`dial-small-text`) are not field errors — consider `ErrorMessageNotification` instead                                                                                                                                                                                                                             |
| `caption-text-markup`   | `dial-tiny-text text-secondary` → `CaptionText`                      | `CaptionText` merges classes; markup whose classes a caller replaces changes behaviour when swapped                                                                                                                                                                                                                                            |
| `error-text-wiring`     | `ErrorText`/`CaptionText` has **no live-region role** since kit 0.16 | field error: `id` + the control's `aria-describedby` + `aria-invalid` (2.0 `Input`/`Textarea`/`Select` do it through their own `error`/`caption`/`ariaDescribedBy`); submit failure: `announce={LiveRegionPoliteness.Assertive}` — the scanner skips a tag that carries `announce`                                                             |
| `live-region`           | `role="alert"`/`aria-live` added                                     | it must be mounted **before** its text appears; a region rendered together with the message is not read reliably. Check every early-return branch (loading → error must keep the same node) and whether it sits inside an error boundary, which remounts its children. A toast through `NotificationContext` already is one (`a11y.md`)        |
| `dropdown-overlay-role` | `renderOverlay` with no `overlayRole` nearby                         | the overlay is `role="menu"` by default; free-form content or menu rows plus a button footer → `DropdownOverlayRole.Dialog` + `overlayAriaLabel`; content with its own role (a `dialog` card, a `tree`) → `None`. Pure menu-item overlays are fine                                                                                             |
| `spinner-name`          | `<Spinner>` with no `ariaLabel` or `aria-hidden`                     | it announces English `'Loading'`; inside an element that already names the state wrap it in `<span aria-hidden>`, otherwise pass `ariaLabel={t(…)}`                                                                                                                                                                                            |
| `alert-role-assumption` | a test queries `getByRole('alert')`                                  | if it targets an `ErrorText`, it passes only through a kit mock in `test-setup.tsx` — the real component has no role                                                                                                                                                                                                                           |
| `legacy-dial-component` | 1.0 `Dial*` component the kit still exports                          | MCP "Use instead"; `DialPagination`, `DialFileName`, `DialInputPopup` and the file-manager package have no 2.0 replacement. `a11y.md` already forbids reintroducing a 1.0 equivalent                                                                                                                                                           |
| `raw-control`           | raw `<button>`/`<select>`/`<textarea>`/checkbox/radio/`<mark>`       | underline link → `LinkButton`; styled button → `Button`/`IconButton`; deliberately unstyled rows, drop targets and full-row overlays are fine; a clickable grid cell must be a `<button>` (`BooleanButtonCellRenderer`, `components.md` §11); search matches → `Highlight`; an on/off `aria-pressed` chip → `ToggleChip`                       |
| `hand-rolled-popover`   | `document`/`window` `pointerdown`/`keydown` listeners                | `Dropdown` with `renderOverlay` gives positioning, collision, outside press, Escape and focus return; a non-menu panel takes `overlayRole` (`DropdownOverlayRole.Dialog` / `None`); selection-anchored UI cannot use it                                                                                                                        |
| `state-screen-layout`   | centred icon + heading + text + button                               | `StateScreen` renders an `h1` in a `section` — only for a whole screen (`Page403`, `Page404`, `PageMaintenance`); inside a panel or a grid's empty state use `ErrorMessageNotification` or `NoDataContent`                                                                                                                                     |
| `notification-markup`   | sunken rounded box with an alert glyph                               | `Notification` / `*MessageNotification`; warning and error variants default to `role="alert"` — pass `role="status"` for state that must not interrupt; a neutral sunken banner → `surface={NotificationSurface.Neutral}`                                                                                                                      |
| `hand-rolled-table`     | native `<table>`, `aria-sort` or an ARIA table/grid role             | the app grid (`src/components/Grid`, AG Grid) when the table sorts, filters, selects or shows an empty state; a small static read-only table (no tab stops, no sorting) may stay native                                                                                                                                                        |
| `widget-role`           | custom tabs, tooltip, switch, progress, dialog, menu                 | the matching kit component, unless the role describes content the kit does not draw                                                                                                                                                                                                                                                            |
| `inline-width-bar`      | track/fill bar                                                       | `ProgressBar`; a capacity or quota gauge → `role={ProgressBarRole.Meter}`                                                                                                                                                                                                                                                                      |
| `loading-placeholder`   | `animate-spin` / `animate-pulse`                                     | `Spinner` / `Skeleton`                                                                                                                                                                                                                                                                                                                         |
| `icon-stroke`           | Tabler icon without `stroke={DIAL_KIT_ICON_STROKE}`                  | filled glyphs and 48px+ empty-state art are exempt; multi-line JSX is not scanned, so read the props. An icon inside a labelled control also needs `aria-hidden` (`a11y.md`)                                                                                                                                                                   |
| `unknown-typography`    | a `dial-*-text` class the kit CSS lacks, or a bare step (`dial-small`) — it renders unstyled | a class `src/scss/app-theme.css` defines on purpose is not typography from the kit — check it there; otherwise look the name up with `getEntityDetails("typography")`                                                                                                                                                                          |
| `hand-rolled-badge`     | a `span` pill with a tint or accent rim (AND/OR, status, a value chip) | `Badge` for a static label (`BadgeVariant.Filled` + `BadgeColor` when colour tells items apart — its lead type uppercases itself; `Outlined` for a neutral value), `Tag` when it is selected, filtered by or removed. Inline code in prose (`font-mono` on an accent tint) is not a badge                                                     |
| `stock-palette-color`   | `bg-red-500`, `text-gray-400`, …                                     | a theme token. The scanner already skips the palette names `app-theme.css` themes (`bg-yellow-400`, `bg-orange-400`, `bg-red-800`, `border-blue800`): those are tokens, not stock colours                                                                                                                                                      |
| `svg-background-image`  | `background-image: url(….svg)` in a stylesheet                       | an SVG loaded this way cannot read CSS variables, so its colour is frozen to one theme. A theme-coloured glyph → `mask-image: url(…)` + `background-color: var(--token)` (the AG Grid checkbox in `ag-grid.scss`); a full-colour picture may stay                                                                                              |
| `svg-theme-hex`         | `fill`/`stroke` hex in an `.svg` asset                               | a surface, stroke or text colour of one theme (`#1B212D`, `#2E3647` are the dark layers) → `style="fill: var(--token, #fallback)"`, as `403.svg` and `query-ready-to-run.svg` do; the SVG must be imported as a component (SVGR) for the variable to resolve. Fixed brand and entity-type colours stay. Gradient stops are not flagged        |

## Typography: the kit scale only

Every font size, weight, line height and letter spacing comes from a kit
`dial-*-text` class (`components.md` §5). Look the name up with
`getEntityDetails("typography")`; never write one from memory.

| Signal                     | Flags                                                                                                                                         | Fix / exemption                                                                                                                                                                                      |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `custom-typography-class`  | `text-xs`…`text-9xl`, `text-[13px]`, `font-semibold`/`font-bold`/…, `font-mono`/`font-serif`/`font-sans`, `leading-*`, `tracking-*` in TS/TSX | the matching `dial-*-text` class — `font-mono` → `dial-code-text`, serif formula symbols → `dial-*-italic-text`; a raw utility carries no line height from the scale. Colour/alignment `text-*` pass |
| `custom-typography-style`  | `fontSize` / `lineHeight` / `fontWeight` / `fontFamily` / `letterSpacing` with a value (a `*Typography` interface field is skipped)           | a class. A value a third-party API demands as a style object (an AG Grid or chart option, a code-editor theme) is exempt — say so in the rejected list                                              |
| `custom-typography-css`    | `font-size`, `line-height`, `font-weight`, `font-family`, `letter-spacing`, `font` declared in `.scss`/`.css`                                 | move it to a class (a monospace block → `dial-code-text`); only `em`-relative sizing of a `::before`/`::after` glyph, or an override of vendor CSS (AG Grid), may stay, with a comment saying why   |
| `redefined-kit-typography` | a local `.dial-*-text { … }` rule                                                                                                             | delete it — it shadows the kit and drifts on the next upgrade; a missing step is a gap to raise in the kit                                                                                           |
| `typography-important`     | `!important` on a typography property                                                                                                         | delete it — it silently beats the class the caller passed                                                                                                                                            |
| `lead-text-double-case`    | `uppercase`, `tracking-*` or `.toUpperCase()` next to a `*-lead-*` class                                                                      | drop them: `*-lead-*` classes uppercase and track themselves, and a pre-uppercased string is spelled out by screen readers                                                                           |
| `unknown-typography`       | a `dial-*-text` the kit CSS lacks, or a bare step                                                                                                  | see the table above                                                                                                                                                                                  |

Declarations that read `var(--…)` are skipped by the scanner; read them by hand.

Also look, without a scanner signal, for:

- the same helper or wrapper copied into several feature folders — it belongs
  in `src/components/Common/` (`components.md` §4);
- a hardcoded English string passed to a kit prop (`ariaLabel`, `title`,
  `placeholder`) — use `t()` with a key (`components.md` §10);
- a hardcoded hex or a stock Tailwind colour next to kit markup
  (`text-gray-400`) — use the theme tokens (`a11y.md` § Contrast);
- a code comment that justifies avoiding a kit component with behaviour the
  installed kit no longer has.

## Known kit gaps — report as gaps, not as defects

Confirm each still holds in the installed version before repeating it.

- `Notification`'s own close button has a fixed English name — pass an
  app-owned close button with a `t()` label instead of `closable`.
- `MarkdownEditor` takes no `aria-describedby`/`aria-invalid` — link the
  error to the control by hand. `Calendar` takes `ariaDescribedBy` since kit
  0.16 — pass it.

## Accepted exceptions — do not report

None yet. When a review settles on one, add it here with the reason, and add
its path to `TYPOGRAPHY_EXEMPT_PATHS` in `scan-diff.mjs` if it is a typography
exception.

## Report format

Group verified findings by severity, most severe first:

- **Must fix** — a11y regressions (an error nobody announces or links), a
  `dial-*-text` class that does not exist, custom typography outside the kit
  scale, a legacy component with a drop-in 2.0 replacement.
- **Should fix** — hand-rolled markup with a kit component that preserves
  behaviour.
- **Kit gap** — what the kit would need; suggest raising it in the kit repo
  (`a11y.md` § Scope boundary: never patch `node_modules`).

Each finding: `path:line`, what is hand-rolled or wrong, the kit replacement
(with the props that matter), and anything that changes visually. End with
the candidates you rejected and why, in one line each, so the author can see
they were considered.
