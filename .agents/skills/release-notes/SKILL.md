---
name: release-notes
description: Enhance, refine, or polish release notes for a tag as a local draft without editing GitHub.
---

Read and follow `.claude/skills/release-notes/SKILL.md` completely, passing along the user's request and context. Resolve its reference files relative to the repository root.

For Codex, follow the workflow in the current conversation rather than requiring a forked Claude agent. Treat `$release-notes` and ordinary requests to refine release notes like the documented skill invocation. If no tag is supplied, confirm the selected latest release with the user before drafting.

Save drafts only under `claude/release-notes/`; never create or edit a GitHub release.
