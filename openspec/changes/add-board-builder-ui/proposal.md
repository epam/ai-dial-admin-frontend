## Why

The board builder's server side (`add-board-builder-orchestrator`) turns a question into a checked
dashboard, but only a script can reach it. People need to try it by hand on real data, see where it goes
wrong and steer it, so the custom dashboards page gets an AI mode that renders the phase contract and
saves the result as an ordinary custom dashboard.

## What Changes

- A **Build with AI** entry in the dashboard switcher opens a builder page with one question input and
  example questions (Start).
- The builder walks the three phases with a stepper — Understand, Propose, Build — and a chat input under
  each review. A message stays in the current phase and changes only what it names; **Next** moves on.
  - **Understand** shows Understood as, the board name and description, five key facts and the four board
    forms with the picked one highlighted.
  - **Propose** shows the summary and Not split by in one bar, then one card per planned widget: number,
    view, sub-question with what it lets you see beneath it, a fixed sample picture for that view, data, filter, sort and compare.
    A widget can be removed from the plan.
  - **Build** has no review of its own: when it returns, the board is saved through the existing
    dashboards API and opened, so the loader turns straight into the real dashboard. Sub-questions that
    could not be built are named in the confirmation; when nothing was built, nothing is saved.
- While a phase runs, the page shows progress lines from the server and a **Stop** control; a failed phase
  shows its reasons in plain words with **Retry**.
- The header carries the board name, period and compare from Understand on, as on a saved board.
- A saved custom dashboard gets **Update with AI** in its header: it opens the builder on Propose with that
  board's widgets as the plan's cards, Next writes the same dashboard back, and Cancel returns to it
  unchanged.
- The builder appears only when custom dashboards are available **and** the board builder is configured.

## Capabilities

### New Capabilities

None. The interface belongs to `analytics/board-builder`, which `add-board-builder-orchestrator`
introduces; this change adds its UI requirements to that capability.

### Modified Capabilities

- `analytics/board-builder`: adds the builder page, the phase reviews, progress and stop, Create, and
  Update with AI.
- `analytics/custom-dashboards`: the view-mode header gains Update with AI next to the actions menu.

## Non-goals

- Recovery and resume: a closed tab or a reload loses an unfinished build; nothing is kept between visits.
- Suggestions ("Add …?") and a free chat mode.
- Inline editors on facts or widgets: every change goes through the chat input, except removing a planned
  widget.
- A Board / AI view switch, a Discard step, or a diff against the current board on Update.
- Changing the server contract or the prompts; this change renders what the route returns.

## Impact

- New page under `app/[lang]/dashboards/build/` and a `components/Analytics/BoardBuilder/` feature folder
  (page view, stepper, phase reviews, chat input, progress, stream hook).
- Reuses `WidgetCard`, `DashboardGrid`, `TimeFilter`, `CompareSelect`, `UsageEmptyState`, the
  `resolveInlineWidgetQuery` / `createDashboard` / `replaceDashboard` server actions, the try-out SSE
  parser and ui-kit `Steps`.
- `DashboardSwitcher` gains one footer entry and `CustomDashboardView` one header button, both shown only
  when the builder is configured. No shared `Common/*` component changes.
- New i18n keys in `constants/i18n.ts` and `locales/en.ts`.
- Depends on `add-board-builder-orchestrator` landing first; no backend change.
