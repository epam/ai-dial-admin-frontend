---
name: create-ticket
description: Create GitHub issues for this repository through an interactive, confirmed workflow.
---

Read and follow `.claude/skills/create-ticket/SKILL.md` completely, passing along the user's request and context. Resolve its reference files relative to `.claude/skills/create-ticket/`.

For Codex, use the available user-question tool or ask in conversation wherever the workflow names `AskUserQuestion`. If the user requests code research, explore the repository directly when the named Claude Explore agent is unavailable. Treat `$create-ticket` and ordinary requests to create a ticket like the documented `/create-ticket` invocation.

Always show the final issue preview and obtain explicit confirmation before creating an issue.
