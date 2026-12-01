#!/usr/bin/env bash
# Collect refactoring audit metrics for ai-dial-admin-frontend.
# Usage: bash .claude/skills/refactoring-audit/scripts/collect-metrics.sh
#
# This script is the source of truth for which source files to inspect.
# Skill docs describe patterns only; audit output docs list paths from this run.
#
# Uses `git ls-files` / `git grep -P` only (tracked files, no ripgrep/jq needed).
# Exclusions are filtered from the output with grep rather than passed as
# `:(exclude)` pathspecs, which Git for Windows answers with an empty list.
# Env files are dropped from every path list the script builds.
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
cd "$ROOT"

APP=apps/ai-dial-admin
SRC="$APP/src"
ENV_FILE='/\.env[^/]*$|^\.env'
# Set EXCL to an extended regex of paths to drop; `NO_SPEC` drops spec files.
NO_SPEC='\.spec\.'
EXCL=''

echo "=== REFACTORING AUDIT METRICS ==="
echo "date: $(date -u +%Y-%m-%d)"
echo "branch: $(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo unknown)"
echo "commit: $(git rev-parse --short HEAD 2>/dev/null || echo unknown)"

section() { echo; echo "## $1"; echo; }

# drop — removes env files and $EXCL matches from a newline-separated path list.
drop() {
  if [ -n "$EXCL" ]; then
    grep -Ev "$ENV_FILE" | grep -Ev "$EXCL" || true
  else
    grep -Ev "$ENV_FILE" || true
  fi
}

# top <n> <pathspec…> — largest tracked files by line count.
top() {
  local n="$1"
  shift
  local out
  out="$(git ls-files -- "$@" | drop | tr '\n' '\0' | xargs -0 -r wc -l 2>/dev/null | grep -v ' total$' | sort -rn | head -"$n" || true)"
  printf '%s\n' "${out:-(none)}"
}

# per_file <min> <label> <regex> <pathspec…> — files with >= min matching lines.
per_file() {
  local min="$1" label="$2" regex="$3"
  shift 3
  local out
  out="$(git grep -P -c -e "$regex" -- "$@" 2>/dev/null \
    | awk -F: -v min="$min" -v label="$label" '$NF >= min { print $NF " " label "  " substr($0, 1, length($0) - length($NF) - 1) }' \
    | drop | sort -rn | head -15 || true)"
  printf '%s\n' "${out:-(none)}"
}

# count_files <label> <regex> <pathspec…> — number of files with a match, plus a sample.
count_files() {
  local label="$1" regex="$2"
  shift 2
  local files n=0
  files="$(git grep -P -l -e "$regex" -- "$@" 2>/dev/null | drop || true)"
  [ -n "$files" ] && n="$(printf '%s\n' "$files" | wc -l | tr -d ' ')"
  echo "$label: $n"
  [ -n "$files" ] && printf '%s\n' "$files" | head -5 | sed 's/^/    /'
  return 0
}

TS_SRC=(":(glob)$SRC/**/*.ts" ":(glob)$SRC/**/*.tsx")

section "Components (top 25, excl specs)"
EXCL="$NO_SPEC" top 26 ":(glob)$SRC/components/**/*.tsx" ":(glob)$SRC/components/**/*.ts"

section "Feature folders — total LOC under src/components/<Feature> (excl specs, top 20)"
git ls-files -- ":(glob)$SRC/components/**/*.ts" ":(glob)$SRC/components/**/*.tsx" \
  | EXCL="$NO_SPEC" drop | tr '\n' '\0' \
  | xargs -0 -r wc -l 2>/dev/null | grep -v ' total$' \
  | awk -v prefix="$SRC/components/" '{ path = $2; sub(prefix, "", path); split(path, parts, "/"); total[parts[1]] += $1 } END { for (f in total) print total[f] " " f }' \
  | sort -rn | head -20

section "Server layer — src/server (top 15, excl specs)"
EXCL="$NO_SPEC" top 16 ":(glob)$SRC/server/**/*.ts"

section "App Router — routes, actions, pages (top 15, excl specs)"
EXCL="$NO_SPEC" top 16 ":(glob)$SRC/app/**/*.ts" ":(glob)$SRC/app/**/*.tsx"

section "Utils (top 10, excl specs)"
EXCL="$NO_SPEC" top 11 ":(glob)$SRC/utils/**/*.ts" ":(glob)$SRC/utils/**/*.tsx"

section "Hooks and contexts (top 10, excl specs)"
EXCL="$NO_SPEC" top 11 ":(glob)$SRC/hooks/**/*.ts" ":(glob)$SRC/hooks/**/*.tsx" ":(glob)$SRC/context/**/*.ts" ":(glob)$SRC/context/**/*.tsx"

section "Models (top 10)"
EXCL="$NO_SPEC" top 11 ":(glob)$SRC/models/**/*.ts"

section "Test specs (top 15)"
top 16 ":(glob)$APP/**/*.spec.ts" ":(glob)$APP/**/*.spec.tsx"

section "Test scaffolding (test-setup, test-mocks, test-models)"
top 10 "$APP/test-setup.tsx" "$APP/test-reset.ts" "$APP/test-models.ts" ":(glob)$APP/test-mocks/**"

section "Active OpenSpec changes"
ls -1 openspec/changes 2>/dev/null | grep -v '^archive$' || echo "(none)"

section "Recent OpenSpec archives (last 15)"
ls -1 openspec/changes/archive 2>/dev/null | tail -15 || echo "(none)"

section "Structural smells — long else-if chains (>=8 per file)"
per_file 8 else-if '\}\s*else if\s*\(' "${TS_SRC[@]}"

section "Structural smells — large switch (>=10 case lines)"
per_file 10 cases '^\s+case\s' "${TS_SRC[@]}"

section "Structural smells — nested ternaries (same line, excl specs)"
EXCL="$NO_SPEC" per_file 1 nested-ternary '\?[^?:;\n]*\?[^?:;\n.]*:' "${TS_SRC[@]}"

section "Convention violations — code-standards.md"
count_files "relative imports climbing out (../../)" "from ['\"]\.\./\.\./" "${TS_SRC[@]}"
EXCL="$NO_SPEC" count_files "exported string-literal unions (prefer enums)" "^export type \w+ = '[^']+' \|" "${TS_SRC[@]}"
EXCL="$NO_SPEC" count_files ".then()/.catch() chains (prefer async/await)" '\.then\(' "${TS_SRC[@]}"
count_files "=== null || === undefined (use == null)" '===\s*null\s*\|\|[^;]*===\s*undefined|===\s*undefined\s*\|\|[^;]*===\s*null' "${TS_SRC[@]}"
EXCL="$NO_SPEC" count_files "console.log in production code" 'console\.log\(' "${TS_SRC[@]}"

section "Convention violations — components.md / a11y.md"
EXCL="$NO_SPEC" count_files "data-testid in source" 'data-testid' "${TS_SRC[@]}"
EXCL="$NO_SPEC" count_files "stock Tailwind colours (use theme tokens)" '\b(text|bg|border)-(gray|slate|zinc|neutral|red|green|blue|yellow|orange)-\d{2,3}\b' "${TS_SRC[@]}"
EXCL="$NO_SPEC" count_files "hardcoded hex colours in TSX" "['\"\`]#[0-9a-fA-F]{3,8}['\"\`]" ":(glob)$SRC/**/*.tsx"
EXCL="$NO_SPEC" count_files "AG Grid tooltipValueGetter/tooltipField (duplicate tooltip risk)" 'tooltipValueGetter|tooltipField' "${TS_SRC[@]}"
EXCL="$NO_SPEC" count_files "break-all truncation" '\bbreak-all\b' ":(glob)$SRC/**/*.tsx"
EXCL="$NO_SPEC" count_files "legacy 1.0 kit imports (Dial* from the kit)" "import\s*\{[^}]*\bDial(Button|Tooltip|EllipsisTooltip|Input|Tabs|Loader|Dropdown|Tag|ErrorText|CaptionText|NoDataContent)\b" "${TS_SRC[@]}"

section "Convention violations — data access"
EXCL="$NO_SPEC" count_files "direct fetch() in components/hooks/context" '\bfetch\(' ":(glob)$SRC/components/**" ":(glob)$SRC/hooks/**" ":(glob)$SRC/context/**"
EXCL="$NO_SPEC" count_files "eslint-disable comments in source" 'eslint-disable' "${TS_SRC[@]}"

section "Dead-code tooling readiness"
if grep -q '"noUnusedLocals"\s*:\s*true' tsconfig.base.json "$APP"/tsconfig*.json 2>/dev/null; then
  echo "TypeScript noUnusedLocals: enabled"
else
  echo "TypeScript noUnusedLocals: NOT ENABLED (unused locals rely on eslint only)"
fi
if [ -x node_modules/.bin/knip ]; then
  echo "Knip: available locally"
else
  echo "Knip: not installed (dead-code coverage will be Partial)"
fi
if [ -d node_modules ]; then
  echo "node_modules: present"
else
  echo "node_modules: MISSING — run npm install before typecheck/test signals"
fi

section "Local refactor docs git status"
for f in refactoring.md docs/*-openspec-prompt.md; do
  [ -e "$f" ] || { [ "$f" = refactoring.md ] && echo "MISSING $f"; continue; }
  if git check-ignore -q "$f" 2>/dev/null; then
    echo "IGNORED $f"
  elif git ls-files --error-unmatch "$f" >/dev/null 2>&1; then
    echo "TRACKED $f  <-- WARNING: will commit to git"
  else
    echo "UNTRACKED $f  <-- add to .git/info/exclude"
  fi
done
