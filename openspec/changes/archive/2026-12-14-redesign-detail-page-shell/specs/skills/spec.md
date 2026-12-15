# Spec Delta

## MODIFIED Requirements

### Requirement: Skill asset detail view shows read-only metadata and a file listing
The system SHALL render a Skill asset's detail view with its path, author, and created/updated dates read from Core, plus the skill bundle's files and folders as a tree, including `SKILL.md` as the first entry (Core's file listing carries no per-file size). None of the skill's own read-only fields (path, author, dates) are editable. The tree, the detail pane beside it and the destination folder are editable or selectable per the requirements below; the view has no tab bar. Route breadcrumbs SHALL be shown in the detail header at all viewport sizes.

#### Scenario: Detail view shows the skill's read-only fields and file listing
- **WHEN** a user opens a skill from the Skills asset list
- **THEN** the detail view shows the skill's path, author, created and updated dates, and its bundle's files and folders as a tree whose first entry is `SKILL.md`

#### Scenario: A skill that no longer exists 404s rather than rendering blank
- **WHEN** a user opens a skill whose path no longer resolves to a skill resource
- **THEN** the detail page renders the standard not-found page

#### Scenario: Breadcrumbs reflect the skill's folder path
- **WHEN** a user opens a skill from the Skills asset list below `lg`
- **THEN** the detail header shows the only breadcrumb trail for the route and the skill's folder path, matching how `Assets > Toolsets`/`Applications` render their own breadcrumbs

#### Scenario: Skill route breadcrumbs on desktop
- **WHEN** a user opens a skill at `lg` or wider
- **THEN** the detail header shows route breadcrumbs reflecting the skill's folder path
