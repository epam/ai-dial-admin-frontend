## 1. Models, constants and i18n

- [x] 1.1 Add the UI-side types (`BoardBuilderUiStep` enum, `BoardBuilderStatus` enum, the hook state
  interface) to `src/components/Analytics/BoardBuilder/models.ts`, and the view-to-sample and
  progress-step-to-label maps to `src/constants/analytics/board-builder-ui.ts`
- [x] 1.2 Add `BoardBuilderI18nKey` to `src/constants/i18n.ts` and its strings to `src/locales/en.ts`:
  Start copy and examples, step names, review labels, banner, progress steps, errors, Next / Create / Save /
  Stop / Retry / Remove, Build with AI, Update with AI, input placeholders per step

## 2. Stream client and state hook

- [x] 2.1 Add `stream-board-builder.ts` under
  `src/components/Analytics/BoardBuilder/utils/`, reusing `createSseParser` from
  `src/components/TryOut/utils/sse-parser.ts`; a non-stream answer becomes an error event
- [x] 2.2 Add `use-board-builder.ts`: state per D2, `start`, `send`, `next`, `goTo`, `removeWidget`,
  `stop` (abort and restore the snapshot), `retry`; Build feedback runs Propose; `next` from an earlier
  step clears later results
- [x] 2.3 Add `board-builder-request.ts` (state → `DashboardRequest` for Create and for Update,
  keeping the stored visibility) under `src/utils/analytics/`

## 3. Page, header and stepper

- [x] 3.1 Add `src/app/[lang]/dashboards/build/page.tsx`: custom-dashboards gate plus
  `DIAL_BOARD_BUILDER_DEPLOYMENT`, `notFound()` otherwise, `?from=<id>` loads the board with `getDashboard`
- [x] 3.2 Add `BoardBuilderView.tsx` with the header (title, board name, `TimeFilter`, `CompareSelect`,
  hidden before Understand), ui-kit `Steps` with clickable confirmed steps, and the step switch
- [x] 3.3 Add `BoardBuilderInput.tsx` (D7) and `BoardBuilderProgress.tsx` (progress list in a polite live
  region, Stop, error reasons in an alert region with Retry)

## 4. Phase screens

- [x] 4.1 Add `Start/BoardBuilderStart.tsx`: heading, question input with Start, three example chips
- [x] 4.2 Add `Understand/UnderstandReview.tsx`: Understood as, board card, key facts, the four forms with
  the picked one exposed as selected, chat input, Next
- [x] 4.3 Add `Propose/ProposeReview.tsx`, `Propose/WidgetPlanCard.tsx` and the per-view samples in
  `public/images/board-builder/`:
  summary and Not split by bar, one card per widget with its sample picture and Remove, Next unavailable on
  an empty plan
- [x] 4.4 Save the Build result in the same run and open the dashboard (create or replace with generation),
  dropped sub-questions in the success notification, a no-widget Build shown as a phase error, a failed
  save shown with Retry that saves again without rebuilding, an error notification on a failed save

- [x] 4.5 Propose review lists the sub-questions that could not be built; Update with AI opens with the saved
  board as the plan (`toBoardPlan`) and offers Cancel back to the dashboard; Build shows the creating loader
  from the start

## 5. Entry points

- [x] 5.1 Add Build with AI to `DashboardSwitcher` and pass `isBoardBuilderEnabled` from
  `src/app/[lang]/dashboards/page.tsx` and `[id]/page.tsx`
- [x] 5.2 Add Update with AI to the view-mode header of `CustomDashboardView` for writers, linking to
  `/dashboards/build?from=<id>`
- [x] 5.3 Update `openspec/specs/analytics/spec.md` routing row and the `board-builder` description in
  `openspec/config.yaml` and `AGENTS.md` to say the capability covers the interface too

## 6. Tests

- [x] 6.1 Unit tests: stream reader (events, non-stream answer, abort), `board-builder-request`,
  `use-board-builder` (start, correction per step, Build feedback to Propose, remove widget, next clears
  later results, stop restores, retry)
- [x] 6.2 Component tests: Start, each review, progress and error, Build saving and opening the dashboard,
  Create and Save success and failure, switcher entry and Update with AI shown only when enabled, page
  `notFound()` when unconfigured

## 7. Verification

- [x] 7.1 Run the `spec-browser-verify` skill for this change against the local app with the board builder
  configured; resolve every `fail` verdict before the change is complete

## 8. Quality gate

- [x] 8.1 Run `npm run lint`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs` and
  `npm run test`; all pass

## 9. Shared prompt field

- [x] 9.1 Move the query builder's AI prompt into `Common/PromptInput` and use it for the board builder's question and message inputs, so Enter sends everywhere
- [x] 9.2 Show a retry as asking AI again, without the attempt number

## 10. Reviewer notes

- [x] 10.1 Show `review_notes` in the Propose review: a note on the card of the widget it names, a plan note above
  the cards, both as the kit `Notification` section message; component tests for a note on a card, a plan note
  and a plan without notes
