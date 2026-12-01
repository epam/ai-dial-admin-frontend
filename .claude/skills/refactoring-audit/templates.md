# Refactoring audit — document template

Use this template when writing or updating `refactoring.md`. **English only.** Replace `{DATE}` with the audit date (YYYY-MM-DD) and `{COMMIT}` with the short hash. Compare against the previous `refactoring.md` if it exists.

**Important:** example rows use `{path}` placeholders. Fill every path from **current `collect-metrics.sh` output** — never copy stale paths from a prior audit or from this template.

---

## `refactoring.md`

```markdown
# Refactoring Plan — DIAL Admin

> Local document. Not committed — see `.git/info/exclude`.
> **Last review:** {DATE} · `{COMMIT}` · previous review: {DATE or "baseline"}

## Scorecard

| Area                  | Status | Evidence (this run)         |
| --------------------- | ------ | --------------------------- |
| Server layer          | ✅/⚠️/❌ | {largest file, line count}  |
| App Router actions    | …      | …                           |
| Feature components    | …      | …                           |
| Shared UI             | …      | …                           |
| Utils / models        | …      | …                           |
| State (contexts/hooks)| …      | …                           |
| Structural smells     | …      | {counts per category}       |
| Conventions           | …      | {non-zero categories}       |
| Dead-code coverage    | Full / Partial | {signals that ran}  |
| Test-suite health     | …      | {N delete / merge / fix}    |
```

Scorecard rules:

- Use only `✅`, `⚠️`, `❌`, or `✅ / ⚠️` (done, but the extracted pieces regrew). No free-form words in place of a status mark.
- A summary that drops ⚠️/❌ rows reads healthier than the audit — keep every row.
- Run `npx prettier --write refactoring.md` after writing so table columns align.

Required sections, in order:

1. **Scorecard** (above)
2. **Completed since last audit** — with evidence (line counts, archive names with dates)
3. **God modules** — one table per layer: path, lines, Δ vs last audit, pattern, priority
4. **Feature folders** — LOC per folder, the largest files, and whether the folder composes the shared pieces or re-implements them
5. **Test monoliths** — specs > 1000 lines with their subject's size
6. **Test suite** — see below
7. **Structural smells**
8. **Convention violations**
9. **Dead code** — coverage, confirmed findings, unverified candidates
10. **Duplication across siblings** — entity views/grids/actions that diverged from the shared shape
11. **Plan** — checkbox items grouped in phases (P0 first)
12. **PR order** — using `docs/areas.md` area names
13. **Next OpenSpec prompts**
14. **Risks**
15. **Summary**

### God modules table

| File                  | Lines |    Δ | Pattern        | Suggested split | P   |
| --------------------- | ----: | ---: | -------------- | --------------- | --- |
| `{path from metrics}` |   {N} | {±N} | {pattern type} | {fix}           | P2  |

### Structural smells table

| File                  | Pattern          | Branches | Suggested fix | P   |
| --------------------- | ---------------- | -------: | ------------- | --- |
| `{path from metrics}` | `{pattern type}` |      {N} | {fix}         | P2  |

### Convention violations table

| File                  | Rule                          | Detail             | Fix   | P   |
| --------------------- | ----------------------------- | ------------------ | ----- | --- |
| `{path from metrics}` | `{rules file § / eslint rule}` | {count or snippet} | {fix} | P2  |

### Dead-code coverage and findings

| Coverage       | Typecheck (app / specs) | Lint      | Knip                  | Remaining gaps |
| -------------- | ----------------------- | --------- | --------------------- | -------------- |
| Full / Partial | pass/fail · pass/fail   | pass/fail | pass/fail/unavailable | {details}      |

| Path/package              | Kind                        | Signal  | Classification     | Evidence | Action | P   |
| ------------------------- | --------------------------- | ------- | ------------------ | -------- | ------ | --- |
| `{path/package from run}` | file/export/type/dependency | {which} | Confirmed dead / … | {check}  | {fix}  | P2  |

Keep **Confirmed dead** apart from **Reachability/config gap**, **False positive/framework-managed** and **Needs owner confirmation**. Never describe Partial coverage as "no dead code found".

### Test suite

| Static collector | Runtime pass                | Notes                         |
| ---------------- | --------------------------- | ----------------------------- |
| ran / failed     | pass / fail / skipped (why) | {slow tests, order leaks, gaps} |

| Category               | Hits | Delete | Merge | Fix | Keep |
| ---------------------- | ---: | -----: | ----: | --: | ---: |
| `{collector category}` |  {N} |    {N} |   {N} | {N} |  {N} |

| Test (path:line from run) | Category                | Class  | Evidence                           | Action                       | P   |
| ------------------------- | ----------------------- | ------ | ---------------------------------- | ---------------------------- | --- |
| `{path}:{line}`           | exact duplicate / clone | Delete | covered by `{path}:{line} {title}` | delete / `test.each` / merge | P2  |

List **Delete** and **Merge** rows first, then **Fix**, then **Keep** (one line each, with the reason) and **Needs owner confirmation**. Drop rows that Test cleanup mode applied.

### Reference patterns (not file paths)

- Completed splits → the matching archived change under `openspec/changes/archive/`
- Conventions → `.claude/rules/*`, `openspec/config.yaml`
- Area names for PR order → `docs/areas.md`

---

## OpenSpec prompt — `docs/{change-name}-openspec-prompt.md`

Only when the user asks for a next-step prompt or a P0 item needs OpenSpec. **English only.**

Structure:

1. Title + usage (`/opsx:propose`)
2. Fenced prompt block with: Why, What Changes, Boundaries (what moves, what must not change), Test strategy (which specs move with the code, which stay as the behaviour guard), Migration slices (each PR-sized), Capabilities touched (`openspec list --specs`), Goals / Non-Goals, Constraints, Reference files
3. How to use

No manual-verification tasks (`openspec/config.yaml`). Make sure the file is covered by `.git/info/exclude`.
