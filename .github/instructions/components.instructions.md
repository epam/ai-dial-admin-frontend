---
# One canonical file, three consumers — each reads its own scoping key and ignores the others:
#   Claude Code (.claude/rules/components.md)                                  -> `paths`
#   Cursor      (.cursor/rules/components.mdc stubs to here)             -> `globs` / `alwaysApply` / `description`
#   Copilot     (.github/instructions/components.instructions.md is a copy)     -> `applyTo`
# Keep all three glob sets in sync. Edit only here — pre-commit regenerates both mirrors.
# Scopes to component-shaped files only (.tsx in components/context, hooks). Cross-cutting TS standards
# live in code-standards.md (always on); pure helpers in utils.md; tests in testing.md.
description: Component & UI authoring standards — design principles, design-system reuse, styling, state, a11y, i18n, grid. Use when editing component, context, or hook files.
paths:
  - "**/components/**/*.tsx"
  - "**/context/**/*.ts"
  - "**/context/**/*.tsx"
  - "**/hooks/**/*.ts"
  - "**/hooks/**/*.tsx"
  - "**/use-*.ts"
  - "**/use-*.tsx"
globs: "**/components/**/*.tsx, **/context/**/*.ts, **/context/**/*.tsx, **/hooks/**/*.ts, **/hooks/**/*.tsx, **/use-*.ts, **/use-*.tsx"
applyTo: "**/components/**/*.tsx, **/context/**/*.ts, **/context/**/*.tsx, **/hooks/**/*.ts, **/hooks/**/*.tsx, **/use-*.ts, **/use-*.tsx"
alwaysApply: false
---

# Component & UI authoring standards

Guidance for writing React components, contexts/providers, and hooks in this repo. Cross-cutting
TypeScript standards (import alias, enums, type placement, `constants.ts`/`models.ts` split) live in
`.claude/rules/code-standards.md` (always on) and are **not** repeated here. Pure helpers →
`.claude/rules/utils.md`. Tests → `.claude/rules/testing.md`.

## §1 Scope

Applies when creating or editing:

- `**/components/**/*.tsx` — feature and Common components.
- `**/context/**/*.{ts,tsx}` — React contexts and providers.
- `**/hooks/**/*.{ts,tsx}` and any `use-*.{ts,tsx}` — custom hooks, including feature-local hooks
  colocated with their component (e.g. `components/Runs/View/use-detail-mode.tsx`).

## §2 Guiding principle

Apply these rules with **common sense**. The goal is code that is readable, maintainable, and
scalable — not dogmatic rule-following. Favor the simplest readable solution; lean on established
React patterns and general principles (DRY, single responsibility, composition), but don't
over-engineer for a single use.

## §3 Component design principles

- **One component per file.** A file exports one component plus its local `Props` and small private
  helpers. Need another component → new file.
- **Name by what it is.** File name = component name, PascalCase; the name says what it renders or does
  (`EntityDeleteModal`, not `Modal2` or `Wrapper`).
- **Reasonable size; split by feature and reusability.** When a component grows large or juggles
  unrelated concerns, break it into smaller sub-components. Lift generic, domain-free pieces toward
  `Common/`.
- **Keep the component simple; logic lives elsewhere.** The body is mostly markup + wiring. Move real
  logic into custom hooks (stateful/shared logic) or utils (pure functions — see `utils.md`). No heavy
  branching or computation inline in JSX.
- **Use React's strengths:**
  - Compose components instead of duplicating markup.
  - Keep state minimal and intentional — **derive** values from props/existing state instead of adding
    new state; don't let state grow without reason.
  - Memoize with `useCallback`/`useMemo` where it helps referential stability or avoids costly
    re-renders — not everywhere.
  - Put shared or stateful logic in custom `use-*` hooks rather than copy-pasting it.
  - Use stable list `key`s (entity id, not array index); prefer controlled inputs (`value` + `onChange`);
    let React own the DOM — no manual DOM manipulation for UI state.
- **Readable over clever.** Prefer a clear multi-line solution to a dense, hard-to-read one-liner.
- **Don't repeat yourself.** Reuse existing components/utils before writing new ones; extract a shared
  piece when the same markup/logic recurs (rule of three).
- **Wrapper components: spread order encodes intent.** When a component wraps another and passes the
  rest of its props through, put your **defaults before** the spread (so a caller can override them)
  and anything you **derive or must control after** it (so a caller cannot break the wrapper):

  ```tsx
  <Input
    placeholder={t(BasicI18nKey.Search)} // default — caller may override
    {...inputProps}
    value={value} // controlled by this wrapper — caller must not override
    onChange={onChangeInternal}
  />
  ```

  Getting this backwards is silent: the prop still appears in the JSX, it just never takes effect.

## §4 Where code goes (Common vs feature)

- `src/components/Common/**` — **presentational, reusable, domain-free** building blocks (CopyButton,
  Accordion, ExpandableText, Multiselect…). No business logic, no domain models, no server actions or
  domain contexts. **Check here first** before building any UI pattern.
- `src/components/<Entity>/**` — **feature** components: compose Common + ui-kit, hold business logic,
  wire to contexts/server actions, follow the entity `View` / `TabsContent` / `List` pattern.
- When a piece of UI is generic and domain-free, push it down into `Common/`; keep domain logic up in the
  feature component.
- React contexts, providers, and their hooks live in `src/context/` — not co-located with components.
- Name hook files in kebab-case (`use-detail-mode.tsx`); the exported function stays camelCase
  (`useDetailMode`).

## §5 Reuse the design system first

Prefer existing building blocks over custom HTML/components:

- Reuse from `@epam/ai-dial-ui-kit` and `src/components/Common/` before creating anything new.
  Controls, inputs, tabs, icon buttons, and modal overlays all exist there — ask the ui-kit MCP server
  what the current component and prop names are rather than working from a list, which goes stale on
  every version bump.
- **Buttons:** use ui-kit button components; don't hand-roll buttons unless truly necessary.
- **Shared equivalent first:** before writing a control that already has a shared component, use it; if
  a variant is missing, add it to the shared component rather than copying its markup. Delete/remove is
  the standing example — use `Common/RemoveButton` (borderless icon when icon-only, bordered danger
  button when it has a `label`); never hand-roll a trash `IconButton`.
- **Typography:** only the kit `dial-*-text` scale (`getEntityDetails("typography")`). No Tailwind
  `text-xs`…`text-3xl`, `font-medium`/`font-semibold`/`font-bold`, `leading-*` or `tracking-*` — take
  the `-semi-` step instead of adding a weight, `dial-code-text` instead of `font-mono`. A step written
  without `-text` (`dial-small`) is not a class at all and renders unstyled.
- **Hand-rolled look-alikes the kit already draws** — the ones that keep coming back:

  | Hand-rolled                                                       | Use                                                                                     |
  | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
  | tinted/rimmed `span` pill (AND/OR, status, a value chip)          | `Badge` (static) / `Tag` (selectable, removable)                                        |
  | `<p className="… text-error">` under a field, `role="alert"` text | `ErrorText` — `id` + the control's `aria-describedby`; `announce` for a submit failure |
  | `dial-tiny-text text-secondary` helper line under a field         | `CaptionText`, or the 2.0 control's own `caption`                                       |
  | chevron + title that toggles a body                               | `Common/Accordion` (kit-backed, unframed section)                                       |
  | centred icon + heading + text filling a page                      | `StateScreen` (whole screen) / `NoDataContent` (panel, grid)                            |

- **Migrate a shared control in one change.** When a shared component moves to the 2.0 look, move
  every call site; don't add an `appearance`/`variant` prop that keeps the old generation alive
  beside the new one. That is how `TimeFilter` ended up half-migrated across six pages.
- **"Add another row" inside a form** (rule rows, interface rows) is a `GhostButton` with
  `IconPlus`, left-aligned under the rows — a gradient `PrimaryButton` there competes with the page's
  real primary action. A section- or grid-header **Add** stays primary where a spec says so
  (`platform-models`, `platform-routes`: Add role).
- **Before you finish a UI change**, run
  `node .claude/skills/ui-kit-review/scan-diff.mjs` (working tree vs `HEAD`) and resolve or justify
  every hit. It flags all of the above, plus stock colours and theme-frozen SVG colours (§6).
- **Tabular data:** use ag-grid (`GridView` → `AgGridWrapper`) — never build tables with CSS grid/flex.
- **Common behaviors:** reuse existing deps — `re-resizable` (resizable panels), `react-dnd`
  (drag & drop). Don't reimplement these.
- **Multi-step flows:** every wizard or multi-step modal uses the ui-kit `Steps` indicator (with
  `getStepStatusLabels` from `Common/Steps/utils`) and `StepperModalButtons` for the footer, inside one
  `Popup` that stays mounted across steps. Never swap a whole `Popup` per step, and never build a bespoke
  step indicator. Derive each step's `status` from the validity of its fields (`useMemo`) rather than
  syncing it through state. A trailing informative step — a result or a secret shown after the action
  already ran — passes `isLastStepInformative` to `StepperModalButtons` (Finish on the step before it, Close
  only on it) and marks the earlier steps `disabled`. Exemplar:
  `TestSuites/Modals/Create/CreateTestSuite.tsx`; informative last step:
  `Assets/Platform/Keys/CreateKeyModal.tsx`.
- Follow existing patterns in `src/components/` when structuring a new feature.

**Discovering what ui-kit offers:** query the `ai-dial-ui-kit` MCP server (declared in `.mcp.json`)
— `searchEntity` to find a component, `getEntityDetails` for its real props, `getMigrationGuides`
when a ui-kit upgrade breaks something. Don't grep `node_modules/@epam/ai-dial-ui-kit` to find
components: the MCP server answers from the package's own metadata, so it stays correct across
version bumps where a grep result goes stale silently.

## §6 Styling

- Use Tailwind theme tokens / CSS variables — never hardcode colors.
- Use `classNames()` (classnames package) for conditional classes — not template-literal concatenation.
- Palette-named utilities that `src/scss/app-theme.css` maps to a theme variable (`bg-yellow-400`,
  `bg-orange-400`, `bg-red-800`) are tokens and fine; any other `*-<colour>-<n>` is a stock Tailwind
  colour and is not.
- Icons: `@tabler/icons-react` only — no unicode glyphs, no inline SVG.
- **Illustrations and glyph assets (`public/images/**/*.svg`) must follow the theme.** A surface,
  stroke or text colour is written `style="fill: var(--bg-layer-raised, #fcfcfc)"` (token + light
  fallback), never a hex from one theme — `query-ready-to-run.svg` shipped in dark-layer hexes and
  showed as a black blob on the light theme. Import such an SVG as a component (SVGR) so the variable
  resolves. An SVG used as a CSS `background-image` cannot read variables at all: for a theme-coloured
  glyph use `mask-image` with a token `background-color` (the AG Grid checkbox in `ag-grid.scss`).
  Fixed brand and entity-type gradients stay as they are.
- **Tabular data vs. tabular layout:** use ag-grid for tabular *data* (sortable/filterable/editable rows
  — §5, §11); use CSS grid or flexbox for tabular *layout* (static row/column arrangements such as
  key–value displays). Never use an HTML `<table>` for layout.

## §7 Structure & naming

- Name the props interface `Props` — not `ComponentNameProps`.
- Keep JSX clean: extract handlers, computed values, and complex prop expressions into named variables in
  the component body.
- Name handlers with an `on` prefix — **both** the prop and the local function that implements it
  (`onClick`, `onSubmit`, `onOpenFullScreen`). This repo does **not** use the `handleX`-for-local /
  `onX`-for-prop split some React codebases adopt; `on` is used throughout (~1300 call sites), so a
  `handleX` name here reads as an import from another project. When a component both accepts a
  callback prop and wraps it, name the wrapper for what it adds — `onSubmitWithValidation`,
  `onCloseAndReset` — rather than shadowing the prop name.
- Name a handler for the **intent**, not the event: `onCreateEntity`, not `onButtonClick`. The
  intent survives a redesign that moves the action to a menu item.
- Default-export the component (one component per file); use named exports for everything else in the
  file (helpers, types, constants).

## §8 State & performance

- Prefer `useState`; reserve `useReducer` for genuinely complex state with multiple interdependent fields.
- Memoize expensive computations and callbacks (`useMemo`/`useCallback`) where render cost or referential
  stability matters — don't memoize indiscriminately.

## §9 Accessibility

Covered in full by `.claude/rules/a11y.md`, which is always loaded — ARIA state, focus management,
live regions, contrast against this repo's tokens, keyboard parity, AG Grid specifics, and the
truncation rules (`break-all`, `EllipsisTooltip`, no duplicate AG Grid cell tooltips). Not repeated here.

## §10 i18n

- All user-facing strings go through next-international — no hardcoded display text.
- Before adding a key to a feature i18n enum (e.g. `RunsI18nKey`), check shared sections
  (`BasicI18nKey`, `ButtonsI18nKey`, `EntitiesI18nKey`) and reuse common labels (Close, Search,
  Select All).

## §11 AG Grid

- **Boolean toggles:** use `BooleanButtonCellRenderer` (`Grid/CellRenderers/`) — not
  `agCheckboxCellRenderer`.
- Use ag-grid for all tabular data (see §5).
- **`isSkipRefresh` pattern:** when a parent component owns grid data and inline edits should **not**
  trigger a full grid refresh, pass `isSkipRefresh?: boolean` as a prop and guard
  `gridApi.updateGridOptions({ rowData })` with `if (!isSkipRefresh)`. The parent passes
  `isSkipRefresh=true` when flushing batched inline edits, so the grid keeps focus. Reference:
  `src/components/TestSuites/TestCaseSchema/SchemaManager.tsx`.

## §12 Exemplars

- Common building blocks: `src/components/Common/CopyButton`, `src/components/Common/Accordion`.
- Multi-step modal: `src/components/TestSuites/Modals/Create/CreateTestSuite.tsx` (see §5).
- Entity pattern: a `<Entity>/View/View.tsx` + `TabsContent` + `List/`.
- Grid `isSkipRefresh`: `src/components/TestSuites/TestCaseSchema/SchemaManager.tsx`.
