---
name: refactoring-audit
description: >-
  Deep codebase refactoring audit for the DIAL Admin frontend. Collects metrics,
  compares with a prior local plan, finds god modules, structural smells,
  convention violations and dead-code candidates, audits the test suite for
  focused, skipped, duplicate, mergeable and stale tests, and writes or updates
  a git-excluded refactoring.md. On explicit request it also merges and deletes
  the redundant tests it confirmed, guarded by test counts and coverage. Use
  when the user asks for a refactoring plan, tech-debt review, god-module
  analysis, dead/unused-code analysis, test-suite review or cleanup,
  architecture audit, or an updated refactoring document.
context: fork
---

# Refactoring audit

Produce a **local-only** refactoring plan for `apps/ai-dial-admin`. Output is planning material for humans — not code changes unless the user explicitly asks to implement something. The one implementation path built into this skill is [Test cleanup mode](#test-cleanup-mode-explicit-request-only), and it runs only on an explicit request to merge or delete tests.

**Language:** all audit output is written in **English**.

## Stability rule — no pinned source paths in skill docs

This skill, its templates and `repo-rules-checklist.md` describe **patterns, thresholds and grep commands** — not specific source file paths. Paths move, split and get deleted; hardcoded paths in instructions go stale.

- **Skill artifacts** → patterns + metrics only.
- **Audit output** (`refactoring.md`) → paths **discovered during the current run** (from `collect-metrics.sh` + reads). Regenerate tables each audit; never copy example paths from templates.
- **Milestones** → verify with grep/counts (Step 4), not memorized filenames.

## Outputs (never commit)

| File                               | Scope                                                     |
| ---------------------------------- | --------------------------------------------------------- |
| `refactoring.md`                   | Scorecard + findings for the whole app, split by layer    |
| `docs/{change}-openspec-prompt.md` | Only if the user wants a prompt for the next OpenSpec step |

**Git rule:** these files stay out of git. After writing, make sure each path is in `.git/info/exclude`, run `git check-ignore -v <file>` and confirm `git ls-files` does not list it. **Never** `git add` them, and don't add them to `.gitignore` unless the user wants a team-wide rule.

## Layers

The app is one Next.js App Router project; the audit splits it by layer rather than by project:

| Layer          | Where                                                       |
| -------------- | ----------------------------------------------------------- |
| Server         | `src/server/**` (API clients for the two backend services)  |
| App Router     | `src/app/**` — pages, server actions, route handlers        |
| Features       | `src/components/<Feature>/**`                               |
| Shared UI      | `src/components/Common/**`, `Grid/**`, `EntityView/**`, …   |
| Utils / models | `src/utils/**`, `src/models/**`, `src/constants/**`         |
| State          | `src/context/**`, `src/hooks/**`                            |
| Tests          | `**/tests/*.spec.ts(x)`, `test-setup.tsx`, `test-mocks/`    |

`docs/areas.md` maps folders to the commit/PR areas — use its area names in the plan's PR order.

## When to use

- The user asks for a refactoring plan, tech-debt review or codebase analysis
- The user asks to refresh `refactoring.md` after major merges/archives
- Periodic audit (compare with the previous `refactoring.md` date and Δ line counts)

## Prerequisites

Read before analyzing:

- `openspec/config.yaml` — stack, architecture, conventions
- `AGENTS.md` — gotchas, hard constraints
- `.claude/rules/code-standards.md`, `components.md`, `utils.md`, `testing.md`, `a11y.md` — the rules violations are measured against
- The previous `refactoring.md`, if it exists
- Archived OpenSpec changes for completed refactors: `openspec/changes/archive/*refactor*`, `*split*`, `*extract*`, `*dedupe*`

## Workflow

Copy this checklist and track progress:

```
Refactoring audit:
- [ ] 1. Collect metrics
- [ ] 2. Read the prior doc + OpenSpec archives
- [ ] 3. Deep dive (top entries from metrics — not a fixed file list)
- [ ] 3b. Structural smells pass (else-if ladders, large switches, nested ternaries)
- [ ] 3c. Convention violations pass (code-standards / components / a11y / testing rules)
- [ ] 3d. Dead-code pass (unused files, exports, types, dependencies)
- [ ] 3e. Test-suite pass (focused/skipped, duplicate, mergeable, stale tests)
- [ ] 4. Verify completed items from code (grep/counts, not memory)
- [ ] 5. Write/update refactoring.md (English) — paths from this run only
- [ ] 6. Ensure .git/info/exclude
- [ ] 7. Optional: next OpenSpec prompt
- [ ] 8. Summarize for the user
- [ ] 9. Test cleanup mode — only when the user explicitly asks to merge/delete tests
```

### Step 1 — Collect metrics

Run from the repo root:

```bash
bash .claude/skills/refactoring-audit/scripts/collect-metrics.sh
```

This is the **primary source of truth** for which files to inspect. Treat every ranked list, smell and violation section as the candidate set for Steps 3–3d. It uses `git ls-files`/`git grep -P` only (no ripgrep or jq), so it runs in Git Bash on Windows.

Run the test-health collector. It is static (TypeScript parser, no test run) and takes seconds; the JSON keeps every hit that the capped text lists truncate. It needs `node_modules` (for `typescript`):

```bash
node .claude/skills/refactoring-audit/scripts/collect-test-health.mjs --json <scratchpad>/test-health.json
```

Optionally run the gates (note the result in the doc if the branch is WIP):

```bash
npm run typecheck
npm run typecheck:specs
npm run lint
npm run lint:specs
```

The full `npm run test` always runs with coverage and is slow — run it only if the user wants a runtime signal (see Step 3e).

### Step 2 — Compare with the prior audit

If `refactoring.md` exists:

- Carry forward **completed** items with OpenSpec archive evidence
- Compute **Δ** line counts for god modules that appear in **both** audits (match by path)
- Close items that landed; do not revert completed checkboxes without code proof
- **Drop** rows for files that no longer appear in metrics (refactored away)

If there is no prior doc: establish a baseline and skip the Δ column.

### Step 3 — Deep dive (metrics-driven)

**Do not** use a fixed list of filenames. For each layer, read the **top N from Step 1** plus any smell/violation hits:

| Area                  | Source in metrics output                         | Read depth                                                          |
| --------------------- | ------------------------------------------------ | ------------------------------------------------------------------- |
| Components            | "Components (top 25)"                            | Top 5 + any `.tsx` > 400 lines                                      |
| Feature folders       | "Feature folders — total LOC"                    | Folders > 15000 LOC: look for sub-features that should split        |
| Server layer          | "Server layer"                                   | Files > 300 lines; mixed concerns (HTTP + mapping + validation)     |
| App Router            | "App Router"                                     | `actions.ts` > 300 lines — one action file per screen is the norm   |
| Utils / models        | "Utils", "Models"                                | Files > 400 lines; grab-bag `utils.ts` with unrelated helpers       |
| State                 | "Hooks and contexts"                             | Contexts > 200 lines; value not memoized; consumer hook missing     |
| Test specs            | "Test specs (top 15)"                            | Specs > 1000 lines                                                  |
| Structural smells     | All smell sections                               | Every prod hit                                                      |
| Convention violations | All violation sections                           | Every non-zero category; sample-read hits                           |
| Test suite            | Test-health collector                            | Every focused/skipped/empty/no-assertion hit and exact duplicate; largest clone, same-body and family groups |

While reading, classify **patterns** — god component, grab-bag utils, duplicated entity view that diverged from its siblings, dispatch ladder, etc. AGENTS.md: this codebase is heavily patterned (entity views, grids, server actions, modals), so a module that invented its own shape is debt even when it is small — name the sibling it should match.

**OpenSpec:** active changes + archives since the last audit date.

### Step 3b — Structural smells pass (mandatory)

Uses the metrics smell sections (thresholds in [repo-rules-checklist.md](repo-rules-checklist.md)). For each hit, **read the file** and classify:

| Pattern                                                     | Smell                         | Typical fix                                                  |
| ----------------------------------------------------------- | ----------------------------- | ------------------------------------------------------------ |
| `else if` chain on enum/string (≥8 per file)                | Open/closed violation         | Lookup object, strategy map                                  |
| `switch (x) { case … }` with ≥10 cases                      | Same                          | `Record<Enum, Handler>` lookup                               |
| The same large switch over one enum in several files        | Scattered entity-type dispatch | One registry keyed by the enum, co-located with the enum     |
| Duplicate branch bodies                                     | Copy-paste dispatch           | Shared helper keyed by type                                  |
| `a ? b : c ? d : e` on one line                             | Nested ternary (code-standards) | Early return, lookup, named intermediate, helper           |

Document in **Structural smells**: path (from this run), pattern, branch count, suggested fix, priority (usually P2 unless actively growing). **Do not skip** small files the metrics flagged.

### Step 3c — Convention violations pass (mandatory)

Cross-check against `.claude/rules/*`, `openspec/config.yaml` and `eslint.config.mjs`. Grep mapping: [repo-rules-checklist.md](repo-rules-checklist.md).

For each non-zero category, sample-read hits and document in **Convention violations** (path from this run, rule, detail, fix, priority). **Do not** treat every grep hit as debt — confirm the context (a `.then()` on a third-party API that is not a promise chain, an `eslint-disable` with a stated reason, a direct `fetch` to a same-origin route handler that the codebase does on purpose). **Do** flag patterns that contradict the documented architecture.

For a UI-kit adoption pass over the whole app, run the `ui-kit-review` skill in `--all` mode and fold its verified findings in rather than re-deriving them here.

### Step 3d — Dead-code pass (mandatory)

Signals, none sufficient alone:

1. `npm run typecheck` and `npm run typecheck:specs`. The metrics script reports whether `noUnusedLocals` is on; when it is not, unused locals and imports come from eslint (`npm run lint`) only.
2. **Knip**, only if `node_modules/.bin/knip` exists. It is not a devDependency of this repo: never download or install it during an audit. When it is absent, say so and mark coverage **Partial**.
3. **Manual reachability for the candidates you have**: for each file or export you suspect, `git grep -n -w <Name> -- apps/ai-dial-admin` (names), and check dynamic routes — App Router files (`page.tsx`, `layout.tsx`, `route.ts`, `actions.ts`, `error.tsx`, `not-found.tsx`, `middleware.ts`, `instrumentation.ts`) are loaded by Next.js by convention, not by import.

Classify every candidate as:

- **Confirmed dead** — no runtime, configuration or convention-based reachability.
- **Reachability/config gap** — the tool is missing an entry, a dynamic import or a path mapping.
- **False positive / framework-managed** — loaded by Next.js file conventions, config files, scripts or `test-setup.tsx`.
- **Needs owner confirmation** — evidence is insufficient for safe deletion.

Review in cascade order: unused files first, then their exports/types, then dependencies. One unreachable file can make all its downstream symbols look unused.

Coverage rules:

- **Full** only when both typechecks and Knip completed and every production hit was classified by hand.
- **Partial** otherwise — list the missing signal; never report "no dead code" from partial coverage.
- Never run `knip --fix`, delete files or remove dependencies during an audit. Test cleanup mode is the only built-in exception, and it touches test files only.

Document in a **Dead code** section: path/package, kind, signal, classification, evidence, action, priority. Keep confirmed findings apart from unverified candidates.

### Step 3e — Test-suite pass (mandatory)

Signals, from cheapest to most expensive:

1. **Static** — [scripts/collect-test-health.mjs](scripts/collect-test-health.mjs) (Step 1). It parses every tracked and untracked-but-not-ignored test file and lists focused (`.only`), skipped, conditional, todo, empty and assertion-less tests; duplicate names; identical bodies, split into **exact duplicates** (same body, same imported bindings, same suite setup) and **same body, different subject or setup**; **clone groups** (one suite, one body shape, different literals); small **spec families** for one subject (with their shared `vi.mock`s); specs not named after a source file; `.test.*` names and specs outside a `tests/` folder (App Router `actions.spec.ts`/`route.spec.ts` beside their file are the `testing.md` exemplar and are not reported); and the largest test files next to their subject's size.
2. **Dead test code** — unused helpers in `test-mocks/` and `test-setup.tsx` mocks nothing uses (`git grep` the mock target).
3. **Runtime (optional; record when skipped)** — `npm run test` for pass/fail. To rank slow tests, from `apps/ai-dial-admin/` (the `@/` alias only resolves there):

   ```bash
   npx vitest run --reporter=json --outputFile=<abs>/vitest.json
   node -e "const r=require(process.argv[1]);r.testResults.flatMap(f=>f.assertionResults.map(a=>[a.duration||0,f.name,a.fullName])).sort((a,b)=>b[0]-a[0]).slice(0,15).forEach(x=>console.log(Math.floor(x[0])+'ms',x[1],x[2]))" <abs>/vitest.json
   ```

   Files share one environment per worker in a shuffled order (`isolate: false`, AGENTS.md): a test that fails only in some orders is a leak to report, not a flaky test to retry.

Read every hit you classify; collector output alone is never evidence. Classify as:

| Class                        | Meaning                                                                                                                                                                             | Action                                                   |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| **Delete**                   | Redundant: an exact duplicate; a test of behaviour that no longer exists; a skipped or todo test with no reason that guards nothing                                                 | Delete, naming the test that keeps the behaviour covered |
| **Merge**                    | One behaviour spread out: literal-only clones (one `test.each`); one body against several subjects (`describe.each`); a small family of specs for one subject sharing setup; two spec files for one subject | Merge, keeping every distinct case                       |
| **Fix**                      | Meant to protect something but does not: a focused test, a test with no assertion, a skip or todo that hides a case still worth running, a title that does not state the outcome (`testing.md` §6) | Fix in place; never delete a test only to shorten a list |
| **Keep**                     | Intentional: a concern split above the merge threshold or with its own setup; unit and integration specs of one subject                                                              | None                                                     |
| **Needs owner confirmation** | Evidence is insufficient                                                                                                                                                             | List it                                                  |

Rules:

- A **Delete** row needs a covering test that asserts the same behaviour — read in source, not inferred from a matching title or from coverage of the same lines.
- An exact duplicate whose two titles differ is often a **Fix**, not a Delete: the second title names a scenario (an empty field, a read-only state, a fallback path) that the copied body never sets up. Fixing the body usually covers a branch nothing else tests.
- **Same body, different subject or setup** is a Merge candidate, not a Delete one — sibling entities (models, applications, adapters, …) often share a test shape on purpose; `describe.each` over the entities is the merge.
- Never re-merge a family that a previous spec split produced; the collector's merge threshold keeps those out, so a family above it is Keep.
- A spec in a `test/` (singular) folder or beside its source breaks `testing.md` §6 — a placement Fix, P3.
- Priorities: focused tests **P0** (they silently disable the rest of the file), unexplained skips and assertion-less tests **P1**, exact duplicates and clones **P2**, families, naming drift and placement **P3**.

Document in the **Test suite** section ([templates.md](templates.md)).

### Step 4 — Score honestly

Mark an item ✅ only with **grep/count evidence from this run** — a line count under the threshold, a split visible as sibling files, a pattern count at zero. A prior doc's checkbox is not evidence.

### Step 5 — Write the document

Follow [templates.md](templates.md). **English only.** Populate tables from **Step 1 output only**.

Quality bar:

- Every god-module row includes its **line count** from metrics
- Dead-code coverage is stated (**Full** or **Partial**) with the signals that ran
- Every confirmed dead-code row has manual reachability evidence
- Priorities P0–P3 with concrete next OpenSpec change names (kebab-case, verb-first: `split-query-builder`)
- Archived OpenSpec changes named with dates when marking an item complete
- A verification note if gates were not green
- Every test-suite Delete row names its covering test; every Merge row names the target file or the `test.each`/`describe.each` shape

### Step 6 — Git exclude maintenance

Append to `.git/info/exclude` if missing:

```
refactoring.md
docs/*-openspec-prompt.md
```

`.git/info/exclude` is local by design — nothing to commit.

### Step 7 — Optional OpenSpec prompt

When the user wants the next refactoring step, or a P0 item needs OpenSpec:

- Create `docs/{kebab-case-change}-openspec-prompt.md` (**English**) from the template in [templates.md](templates.md)
- Make sure it is covered by `.git/info/exclude`

Remind the user that `openspec/config.yaml` requires PR-sized tasks with no manual-verification steps. A test-only cleanup (Delete/Merge rows from Step 3e) changes no behaviour or spec, so it needs no OpenSpec change: point at Test cleanup mode instead.

### Step 8 — User summary

Reply in **English** with:

- Audit date and commit
- Top 3 debts per layer that has any (from current metrics)
- Top structural-smell and convention categories with counts
- Dead-code coverage, confirmed counts, unverified candidate counts
- Test-suite signals that ran, Delete/Merge/Fix counts, top cleanup candidates
- What closed since the last audit
- Recommended next 2–3 actions (OpenSpec names)
- Confirmation that the doc is git-excluded

## Analysis heuristics

**God module:** component/hook/util > 400 lines, `actions.ts` > 300 lines, spec > 1000 lines.

**Feature smells:** one feature folder re-implementing a shared piece (`EntityView`, `EntityListView`, `Grid`, `Common/*`) instead of composing it; entity views that drifted apart from their siblings; hardcoded user-facing strings instead of `t()`; physical hover-only affordances without a focus counterpart (`a11y.md`).

**Server/App Router smells:** server actions that map, validate and call the API in one function; the same request shape built in several actions; API clients that bypass `base-api.ts`.

**State smells:** god contexts; a context value not memoized; duplicated inline state where a hook exists.

**Test smells:** focused, skipped or todo tests; tests with no assertion; exact duplicate bodies; clone groups differing only in literals; small spec families for one subject; mocks declared inline that belong in `test-setup.tsx` (`testing.md` §5); specs several times larger than their subject.

**Do not recommend:** drive-by refactors unrelated to ranked debt; deleting code or tests from unverified static-analysis output; re-merging specs a previous split separated; committing planning docs; anything inside `node_modules/@epam/ai-dial-ui-kit` (report kit gaps upstream).

## Test cleanup mode (explicit request only)

Runs only when the user explicitly asks to merge or delete tests — "clean up the tests", "merge the duplicate specs", "почисти тесты", "apply the test cleanup from the plan". A plain audit or plan refresh never edits a test.

Preconditions:

- Act only on Step 3e rows classified **Delete** or **Merge** with evidence from this session; run Step 3e first if needed. Apply **Fix** rows only when the user asks for fixes too.
- One feature folder per slice. Touch test files only — never product code or OpenSpec. Shared mocks go to `test-setup.tsx` / `test-mocks/` per `testing.md` §5, never inline.
- If `git status` shows uncommitted edits in a target file, stop and report instead of editing. Never commit, push or open a pull request; leave the changes in the working tree.

Per slice, from `apps/ai-dial-admin/`:

1. **Baseline.** On the unmodified files, run the touched specs plus the specs holding each named covering test, with a JSON report and coverage limited to the subjects:

   ```bash
   npx vitest run <spec paths> --reporter=json --outputFile=<abs>/before.json \
     --coverage.enabled --coverage.reporter=json-summary \
     --coverage.reportsDirectory=<abs>/before-coverage --coverage.include='<subject glob>'
   ```

   Write the expected change of `numTotalTests` down before editing: −1 per deleted test; a `test.each` of N rows counts as N tests, so turning N clones into one table changes nothing.

2. **Edit.** Delete the redundant test; merge a family into the main spec with its setup hoisted once (render helper per `testing.md` §6); turn clones into `test.each`/`describe.each` with a readable title template. Keep every distinct case, delete a file only once it is empty, and remove imports, mocks and helpers the edit left unused.
3. **Compare.** Rerun with the spec paths that exist after the edit, into `after.json` / `after-coverage`. Every test passes; `numTotalTests` changed by exactly the expected amount; no coverage total (`lines`, `statements`, `functions`, `branches`) dropped. A drop means a removed test was not redundant — restore it and reclassify the row.
4. **Gate.** `npm run typecheck:specs` and `npm run lint:specs` (both blocking in pre-commit and CI); after the last slice, the full `npm run test`.
5. **Report.** Per slice: file, action, tests before → after, coverage before → after, and the covering test of each deletion. Drop the applied rows from the doc's **Test suite** section.

## Incremental vs full audit

| User request                          | Scope                                         |
| ------------------------------------- | --------------------------------------------- |
| "Update refactoring plan" / full audit | Whole `refactoring.md`                        |
| "Only <layer/feature>"                | That layer's sections + the scorecard         |
| "Prepare OpenSpec prompt for X"       | Prompt file only + a pointer in the doc       |
| "Review the tests" / test-suite audit | Step 3e + the **Test suite** section          |
| "Clean up / merge / delete tests"     | Test cleanup mode (Step 3e first if not run)  |

## Additional resources

- Document template: [templates.md](templates.md)
- Repo rules → grep mapping: [repo-rules-checklist.md](repo-rules-checklist.md)
- Metrics script: [scripts/collect-metrics.sh](scripts/collect-metrics.sh)
- Test-health collector: [scripts/collect-test-health.mjs](scripts/collect-test-health.mjs); its fixtures run with `node --test .claude/skills/refactoring-audit/scripts/collect-test-health.spec.mjs`
