# Repository rules — audit checklist

Maps `.claude/rules/*`, `openspec/config.yaml` and `eslint.config.mjs` to the grep heuristics in `collect-metrics.sh` and Steps 3b–3c.

Heuristics are **approximate** — read every hit in context before documenting it. Spec files are lower priority unless counts are extreme.

**This file defines rules and greps only** — not which files currently violate them. Violations are discovered at audit time by the metrics script.

---

## Structural complexity

| Rule                | Heuristic                                | Threshold | Typical fix                                |
| ------------------- | ---------------------------------------- | --------- | ------------------------------------------ |
| Long else-if chains | `\}\s*else if\s*\(` count per file       | ≥8        | Lookup object / strategy map               |
| Large switch        | `case ` lines per file                   | ≥10       | `Record<Enum, Handler>` lookup             |
| Repeated dispatch   | the same enum switched in several files  | ≥3 files  | One registry keyed by the enum             |
| Nested ternaries    | `\?[^?:;\n]*\?[^?:;\n.]*:` on one line   | ≥1 (prod) | Early return, lookup, helper (code-standards) |

The nested-ternary grep also catches optional chaining followed by a ternary (`a?.b ? c : d`) — read before counting.

---

## `code-standards.md`

| Rule                       | Heuristic                                       | Expected                                    |
| -------------------------- | ----------------------------------------------- | ------------------------------------------- |
| `@/` imports only          | `from '../../`                                  | **0**                                       |
| Enums over literal unions  | `export type Foo = 'a' \| 'b'`                  | Prefer string enums (informational)         |
| async/await over `.then()` | `\.then\(`                                      | Sample-read; Next.js `params.then` and non-promise APIs are not violations |
| `== null`                  | `=== null \|\| … === undefined`                 | **0**                                       |
| Types in model files       | inline object types in interface props          | Manual spot-check of top god modules        |
| `constants.ts` / `models.ts` split | const values in `models.ts`             | Manual spot-check                           |
| Boolean prefixes           | boolean props without `is/has/can/should/will`  | Manual spot-check                           |

---

## `components.md` / `a11y.md`

| Rule                          | Heuristic                                                       | Notes                                                      |
| ----------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------- |
| Theme tokens, not stock colours | `(text\|bg\|border)-(gray\|red\|…)-NNN`, hex literals in TSX  | `a11y.md` § Contrast                                       |
| No `data-testid`              | `data-testid` in source                                         | **0**                                                      |
| One tooltip per grid cell     | `tooltipValueGetter` / `tooltipField`                           | Only for content the cell does not display (`a11y.md` § AG Grid) |
| Truncation reachable          | `break-all`                                                     | Needs `EllipsisTooltip` or another way to the full value  |
| No 1.0 kit components         | `Dial*` component imports from the kit                          | `ui-kit-review` skill for the full pass                    |
| i18n                          | hardcoded English literals in components/utils                  | Manual read of top god modules                             |
| Design system first           | hand-rolled controls, popovers, empty states                    | `ui-kit-review --all`                                      |

---

## Data access and logging

| Rule                  | Heuristic                                      | Expected                                                |
| --------------------- | ---------------------------------------------- | ------------------------------------------------------- |
| Server boundary       | `\bfetch\(` in `components/`, `hooks/`, `context/` | Data goes through server actions / `src/server`; same-origin route-handler calls are a read, not an automatic violation |
| `console.log`         | `console\.log\(` in source                     | **0** — use the logger (`src/server/logger.ts`)         |
| `eslint-disable`      | `eslint-disable` in source                     | Each has a stated reason; group by rule                 |

---

## State (manual spot-check)

Spot-check the **top contexts and hooks from metrics** (not a fixed list):

- Context value wrapped in `useMemo`
- Consumer hook throws outside its provider
- No duplicated inline state where a hook already exists

---

## Dead code and unused artifacts

| Candidate kind           | Signal                                            | Expected / interpretation                                 |
| ------------------------ | ------------------------------------------------- | --------------------------------------------------------- |
| Unused locals/imports    | `npm run typecheck`, `npm run typecheck:specs`, `npm run lint` | **0**                                        |
| Unused files / exports   | Knip if installed; otherwise `git grep -w` per candidate | Confirm every hit by hand                          |
| Unused dependencies      | Knip if installed; otherwise `git grep` the package name in source, config and scripts | Check Next.js/PostCSS/Tailwind config loading |
| Unused test scaffolding  | `test-mocks/*` exports, `test-setup.tsx` mocks    | `git grep` each export / mocked module                    |

Next.js loads these by file convention, never by import — never flag them as unused files: `page.tsx`, `layout.tsx`, `route.ts`, `actions.ts`, `error.tsx`, `not-found.tsx`, `loading.tsx`, `middleware.ts`, `instrumentation.ts`, `next.config.js`, `postcss.config.js`.

Review in cascade order: unused files → their exports/types → dependencies used only by the dead chain → test scaffolding.

Classify as **Confirmed dead**, **Reachability/config gap**, **False positive/framework-managed** or **Needs owner confirmation**. Coverage is **Partial** whenever a signal fails or is unavailable.

---

## Tests (`testing.md`)

Signals come from [scripts/collect-test-health.mjs](scripts/collect-test-health.mjs) (AST, static) — section names below are its headings. Classify each read hit as Delete / Merge / Fix / Keep / Needs owner confirmation (SKILL.md Step 3e).

| Rule                                 | Collector section                            | Expected / interpretation                                          |
| ------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------ |
| No focused tests                     | Focused tests and suites                     | **0** — P0                                                         |
| No silent skips                      | Skipped suites / tests, conditional, todo    | Each has a reason that still applies, or is fixed/deleted          |
| Every test asserts                   | Empty tests, tests with no visible assertion | **0**; a hit may assert through an imported helper — read it       |
| One test per behaviour               | Duplicate names, exact duplicates            | **0**; delete only with a named covering test                      |
| Sibling entities share one shape     | Same body, different subject or setup        | `describe.each` over the entities                                  |
| Repeated cases are a table           | Clone groups                                 | `test.each` / `describe.each` when ≥3 cases differ only in literals |
| One spec file per small subject      | Spec families for one subject                | Merge below the threshold; concern splits above it are Keep        |
| `.spec.*` suffix, `tests/` subfolder | Placement sections                           | **0** `.test.*`; App Router `actions`/`route` specs beside their file are exempt |
| Spec named after its subject         | Specs not named after a source file          | Behaviour specs are fine; no first-party import needs a read       |
| Spec proportional to subject         | Largest test files                           | Spec ≫ subject → split by behaviour                                |
| Mocks centralized                    | (manual) inline `vi.mock` of a module `test-setup.tsx` already mocks | Move to `test-setup.tsx` / `test-mocks/` (`testing.md` §5) |

`npm run lint:specs` enforces the isolation rules (`testing.md` §10); a lint failure there is a Fix row, not a collector finding.

---

## Documenting findings

Four sections in the audit doc:

1. **Structural smells** — complexity patterns
2. **Convention violations** — rule breaches
3. **Dead code** — confirmed findings, then unverified candidates
4. **Test suite** — Delete/Merge/Fix rows with covering-test evidence, then Keep and unverified rows

Each structural/convention row: **path from this run**, rule/pattern, count, fix, priority. Each dead-code row: path/package, kind, signal, classification, evidence, action, priority. Drop rows on the next audit if the finding no longer appears.
