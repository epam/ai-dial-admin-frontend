## Context

`POST /api/analytics/board-builder` takes `{phase, message, state}` and answers with an SSE stream of
`progress`, `result` and `error` events; it keeps no state, so the client owns the whole conversation.
Build returns widgets typed as `DashboardWidget`, and `BoardBuilderState.board` already models a saved
board for Update. Custom dashboards already render a widget list (`DashboardGrid` + `WidgetCard`), resolve
an inline query (`resolveInlineWidgetQuery`), save (`createDashboard`, `replaceDashboard`) and drive the
period (`useTimeFilter`, `TimeFilter`, `CompareSelect`). The try-out panel already reads an SSE response
(`createSseParser`, `readStream` in `use-deployment-try-out.ts`). The screens are the design canvas
screens Start, Understand, Propose, Build and Live.

## Goals / Non-Goals

**Goals:**

- Render the phase contract with no logic of its own beyond keeping the state and the user's edits.
- Show the built board on the real dashboard page, not on a second renderer of it.
- Keep every existing dashboard surface untouched when the builder is not configured.

**Non-Goals:**

- Recovery after a reload, suggestions, a chat history view, inline editing — see proposal.

## Decisions

### D1. A page of its own: `/dashboards/build`

The builder is a route, `app/[lang]/dashboards/build/page.tsx`, with `?from=<id>` for Update. The server
page checks the custom-dashboards gate plus `DIAL_BOARD_BUILDER_DEPLOYMENT`, answers `notFound()` when
either is off, and for `?from` loads the dashboard with `getDashboard`.
*Alternative:* a mode inside `CustomDashboardView`. Rejected: that view is already 483 lines of edit-mode
state; the builder shares only the header controls and the widget renderer, which it imports.

### D2. One client hook owns the conversation

`use-board-builder.ts` holds `{step, question, understand, propose, build, board, time, compare, status,
progress, error}` and exposes `start`, `send(message)`, `next`, `goTo(step)`, `removeWidget`, `stop`,
`retry`. It builds every request from that state, so the user's own edits (removed widgets, a changed
period) travel with the next message — the state is the source of truth, not a transcript. `next` from an
earlier step clears the later results (spec: Next drops later results). Stop aborts and restores the
snapshot taken before the request.

### D3. Streaming mirrors the try-out reader

`stream-board-builder.ts` posts JSON with an `AbortSignal` and feeds the body through `createSseParser` and maps `event` to `BoardBuilderEventType`. A non-stream answer (401 JSON)
becomes an error. No new SSE parser.

### D4. Build saves at once and opens the real dashboard

When Build returns at least one widget, the hook saves it in the same run and the loader stays (as
"Creating the board") until the browser opens the dashboard. Create maps
`{name, description} ← understand.board`, `time/compare ← header`, `widgets ← build.widgets`,
`visibility ← Private` into a `DashboardRequest` with `newDashboardRequest`'s defaults, then pushes
`getDashboardHref(id)`. Update writes with `replaceDashboard(id, request, generation)`, keeping the stored
visibility. Dropped sub-questions go into the success notification; a Build with no widget saves nothing
and shows the reasons as a phase error. A failed save shows its reason with Retry, which saves again
without rebuilding.
*Alternative:* a preview on the builder page (`DashboardGrid` + `WidgetCard`) with an explicit Create.
Rejected after trying it: the board was shown twice (preview, then the saved page), a cramped preview
misrepresented the real layout, and the extra click added nothing the saved board's own Edit cannot undo.

### D4a. Update with AI starts from the board as its plan

`toBoardPlan` reads the saved dashboard as a Propose result (widgets in reading order, each with its query
or saved query), so Update with AI opens on cards the user can remove or correct, and Next saves the board
back. Cancel opens the saved dashboard and writes nothing. A widget whose view the builder does not know is
shown with the table picture and keeps its query and settings.

### D5. Header reuses the dashboard controls

The page header is the custom dashboard header shape — title, board name, `TimeFilter`
(`TimeFilterAppearance.Modern`), `CompareSelect` — composed in the builder, not extracted from
`CustomDashboardView`. Before Understand returns, the name reads New board and the period controls are
hidden (absent, not empty).

### D6. Stepper: ui-kit `Steps`

`Steps` with `getStepStatusLabels`, as `CreateTestSuite` uses it, with confirmed steps clickable. The
primary controls (Next, Create, Save) and the send button are accent primary buttons from ui-kit.

### D7. Chat input: a feature copy, not a shared edit

`BoardBuilderInput` follows `AiPromptInput` (ui-kit `Textarea`, Enter sends, Shift+Enter breaks a line,
`PrimaryIconButton`) with its own placeholder per step. `AiPromptInput` hard-codes Query Builder keys;
widening it for one caller is what the shared-component rule forbids.

### D8. Propose pictures are static per view

`constants/analytics/board-builder-ui.ts` maps each `BoardWidgetView` to an SVG file under
`public/images/board-builder/`, imported through svgr (the component rules forbid inline SVG), drawn in
`currentColor` so the accent token colours it, `aria-hidden` because the card names the view in text. Two line widgets show the same picture by design.

### D9. Progress and errors are text, announced

Progress renders the step and attempt as an ordered list inside a `role="status" aria-live="polite"`
region; errors render the reasons' `detail` lines with Retry in a `role="alert"` region. No toast for a
phase error: the reasons are the point and a toast hides them. Create and Save failures use the existing
notification, as the dashboard editor does.

### D10. Entry points

`DashboardSwitcher` gets a second footer entry, Build with AI, linking to `/dashboards/build`;
`CustomDashboardView` gets an Update with AI ghost button in view mode for writers. Both take an
`isBoardBuilderEnabled` prop from their server pages; neither renders anything when it is false.

## Risks / Trade-offs

- **A phase takes 10 s to 3 min.** Progress lines and Stop make the wait legible; nothing makes it shorter.
- **A reload loses the build.** Accepted for v1 (recovery is out of scope); the risk is lost minutes, not
  data, because nothing is saved before Build returns.
- **The critic can reject a plan it accepted before.** The UI surfaces the reason with Retry instead of
  hiding it, so the inconsistency is visible while the prompts improve.
- **Update overwrites concurrent edits?** No: `replaceDashboard` carries the stored generation and the
  backend rejects a stale write; Retry saves again.
- **Update with AI writes without a last look.** Accepted: the user confirmed the plan on Propose, and the
  saved board's own edit mode can change it afterwards.
- **Archive order.** The board-builder delta adds to a capability `add-board-builder-orchestrator` creates;
  that change MUST be archived first.
