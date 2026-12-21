# permissions-page Specification

## Purpose

Defines the Permissions page presentation and shared folder and publication rule-entry behavior while preserving existing access semantics.

## Requirements

### Requirement: Permissions page uses the asset page presentation
The page and its navigation and breadcrumb labels SHALL read “Permissions” without changing the existing route. Its folder tree and details surfaces SHALL follow the same presentation as asset applications and prompts. The tree SHALL NOT show an extra collapse-all button, and SHALL retain selection, expansion, deep linking, loading, accessibility, and error behavior.

The public root row SHALL have no folder icon, while child folder and unit icons remain visible.

#### Scenario: Page and navigation labels
- **WHEN** the user opens the page or its navigation entry
- **THEN** its visible page, navigation, and breadcrumb labels read “Permissions” and existing links still open the same route

#### Scenario: Folder navigation
- **WHEN** a user expands or selects a folder, or opens a deep link
- **THEN** the tree reflects the requested folder using the asset-page visual treatment and no extra collapse-all button is shown

#### Scenario: Public root and child folders
- **WHEN** the public root and its child folders appear in the tree
- **THEN** the public root has no folder icon and child folders retain their folder or unit icons

### Requirement: Folder and unit details omit title icons
The selected folder or unit name SHALL appear without an adjacent folder or unit icon. Existing details, action availability, and save/discard behavior SHALL remain unchanged.

#### Scenario: Folder or unit selected
- **WHEN** the user selects a folder or unit
- **THEN** its detail heading shows the name without a leading icon and retains its applicable actions

### Requirement: Public root uses a permission empty state
The public root details SHALL display the provided locker illustration and predefined-permissions message as a centered file-manager-style empty state. The first line SHALL be primary, small-semi text; the second SHALL be secondary, small text, with `gap-2` between them. This presentation SHALL be scoped to the public root, not to other folders merely because they have one rules-map entry.

#### Scenario: Public root selected
- **WHEN** the user selects the public root
- **THEN** the details area shows the locker illustration and two lines: “Accessible to all users” and “Permissions are predefined and cannot be modified.” with the specified styles and spacing

#### Scenario: Other folder with one rules entry
- **WHEN** a non-root folder has a single rules-map entry
- **THEN** it does not display the public-root locker empty state and its existing access rules behavior remains intact

### Requirement: Rules use subject-style claim entry
Folder and publication permission editors SHALL offer a free-text field labelled Claim, an operation selector, a value input, and an Add button. There SHALL be no claim-type or predefined-claim selector. Existing `EQUAL`, `CONTAIN`, and `REGEX` operations SHALL remain available, and each added rule SHALL retain its claim, operation, and targets in the existing Core format.

#### Scenario: Custom claim in either editor
- **WHEN** the user enters `department`, selects `EQUAL`, enters `risk`, and adds it in either editor
- **THEN** an assigned rule with claim `department`, operation `EQUAL`, and target `risk` is displayed without a claim-type selector

#### Scenario: Claim outside former configuration
- **WHEN** the user enters a nonblank claim name not listed in `PUBLICATION_FILTERS`
- **THEN** it can be added without changing server configuration

#### Scenario: Existing claim names remain usable
- **WHEN** an existing rule uses a source such as `email`, `roles`, or `title`
- **THEN** the editor preserves and displays that source without treating the subject control's reserved names as an invalid folder-rule source

#### Scenario: Operation and value preserved
- **WHEN** rules for the same claim use different operations or a regex contains a comma
- **THEN** their operations and targets remain distinct and the regex expression is not split on the comma

### Requirement: Rule connectors remain aligned with their content
Folder and publication rule ladders SHALL connect to folder headings and to the center of the rule-entry input row. Their vertical lines SHALL end at the corresponding final connector as folders expand or collapse and assigned entries change size. Read-only inherited rules SHALL retain their existing connectors.

#### Scenario: Folder expansion
- **WHEN** a nested folder is expanded or collapsed
- **THEN** its horizontal connector remains aligned with its heading and the vertical folder connector ends at the final heading

#### Scenario: Editable rule entries resize
- **WHEN** assigned rule entries are added or removed
- **THEN** the rule connector remains centered on the claim-entry inputs and the vertical line ends at that connector

### Requirement: Rule additions behave like subject assignments
Added rules SHALL be shown as subject-style assigned entries with individual removal and Clear all. Non-regex value entry SHALL follow subject-control comma-separated, trimmed, deduplicated values; regex SHALL remain one expression. Add SHALL be disabled for missing or invalid input. Read-only and inherited entries SHALL NOT be removable, and clearing SHALL affect only the currently editable rule set.

Assigned rule entries SHALL display the operation's icon between the claim and value, with an accessible operation name instead of visible operation text.

#### Scenario: Add multiple values
- **WHEN** the user adds `risk, legal, risk` for one claim with `EQUAL` or `CONTAIN`
- **THEN** the assigned entries contain `risk` and `legal` once each and the values input is cleared

#### Scenario: Assigned operation
- **WHEN** assigned rules use equal, contain, or regex operations
- **THEN** each entry shows the corresponding operation icon between its claim and value, and exposes the operation name to assistive technology

#### Scenario: Remove one value
- **WHEN** the user removes one assigned entry from a rule with multiple targets
- **THEN** only that target is removed and other claim values and operations remain

#### Scenario: Clear all and inherited rules
- **WHEN** the user clears the editable folder's assigned entries
- **THEN** its editable rules are cleared, inherited folder rules remain unchanged, and focus returns to the value input

#### Scenario: Missing or invalid entry
- **WHEN** the claim, operation, or value is missing or the value is invalid
- **THEN** Add is disabled and no incomplete rule is added

#### Scenario: Read-only or inherited rules
- **WHEN** the caller cannot edit or a rule belongs to an ancestor folder
- **THEN** the rule remains visible without remove or Clear all controls

#### Scenario: Save, discard, and publication comparison
- **WHEN** the user changes rules, saves or discards a folder draft, or compares publication changes
- **THEN** existing save, discard, diff, validation, error and success notification behavior remains intact

### Requirement: Claims do not depend on publication filter configuration
The rule editors SHALL accept claim names without a `PUBLICATION_FILTERS` allowlist. The application SHALL NOT read that setting for rule editing, and the environment template and configuration documentation SHALL no longer advertise it.

#### Scenario: Former setting is configured
- **WHEN** a deployment provides `PUBLICATION_FILTERS` with a limited list
- **THEN** both editors still allow claim names outside that list
