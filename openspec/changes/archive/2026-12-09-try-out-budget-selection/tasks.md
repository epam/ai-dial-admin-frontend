# Tasks

No verification task is added: the user declined one for this change. Test tasks sit with the work they cover.

## 1. Core call and server action

- [x] 1.1 Add the response model for `GET /v1/user/budgets` in `models/dial/` (only `autoBudgetSelection`, `budgetMandatory`, `defaultBudget` and per-budget `budget`, `displayName`, `costObject`, `default`), and `CoreUtilityApi.getUserBudgets(token)` in `server/core/core-utility-api.ts` using `getAction` with a `USER_BUDGETS_URL` constant beside the existing ones. Verify the new case in `server/core/tests/core-utility-api.spec.ts` asserts the URL and the token pass-through.
- [x] 1.2 Add a `getTryOutBudgets()` server action in `app/actions/try-out.ts` that authenticates like `getTryOutInterfaces` and returns the budgets, or a failure the hook folds to "no budgets". Verify the cases in `app/actions/tests/try-out.spec.ts`: success, Core error status, thrown error.

## 2. Request building

- [x] 2.1 Add `components/TryOut/Deployment/utils/resolve-budget-header.ts` (pure, named export): given the selection and the Advanced headers, return the headers to send — an Advanced `X-DIAL-BUDGET` (case-insensitive) wins, else the selection, else none. Put the header name in `components/TryOut/Deployment/constants.ts`. Verify unit tests in `utils/tests/` cover selection only, Advanced override in each letter case, no selection, and that the input headers are not mutated.
- [x] 2.2 Add a util that derives the effective selection and the options from the read and the user's pick: mandatory → pick if still listed, else default budget, else first; not mandatory → pick if still listed, else none. Add the option label `"<displayName> (<budget>)"`. Verify unit tests cover each branch, a stale pick, and an empty list.

## 3. Hook and panel

- [x] 3.1 In `use-deployment-try-out.ts`, read the budgets in a second effect (stale-read guard on `deployment`, failure folded to no budgets), expose the state and `onChangeBudget`, merge the header through 2.1 in `onSend`, and add to `canSend`: budgets settled, and not (mandatory, none held, Simple mode, no Advanced budget header). Verify the hook cases in `tests/DeploymentTryOut.spec.tsx` pass: header sent, Advanced header wins, Send disabled until the read settles, a failed read leaves Send enabled.
- [x] 3.2 Add `components/TryOut/Deployment/components/BudgetSelect.tsx` (kit `Select`, labelled, disabled while sending, "No budget" option only when not mandatory) and the mandatory-and-none message following `TryOutLookupMessage`; render both in Simple mode in `DeploymentTryOut.tsx`. Add i18n keys to `DeploymentTryOutI18nKey` in `constants/i18n.ts` and `locales/en.ts`. Query `ai-dial-ui-kit` for the real `Select` and message component props first. Verify the panel cases in 3.3.
- [x] 3.3 Extend `tests/DeploymentTryOut.spec.tsx` for the spec scenarios: select listed and found by label, optional shows "No budget" and sends no header, mandatory preselects the default then the first, no select without budgets, mandatory-and-none message and disabled Send in Simple mode, Advanced header still enables Send, selection not listed among Advanced headers. Verify `npx vitest run src/components/TryOut/Deployment` passes (from `apps/ai-dial-admin/`), with the mocks added in `test-setup.tsx`, not inline.

## 4. Spec and final checks

- [x] 4.1 Run `openspec validate try-out-budget-selection --strict` and fix findings. Verify it reports the change valid.
- [x] 4.2 Run `node .claude/skills/ui-kit-review/scan-diff.mjs` and resolve or justify every hit; run lint, format, `npm run typecheck`, `npm run typecheck:specs` and `npm run test`. Verify all pass at zero errors.
