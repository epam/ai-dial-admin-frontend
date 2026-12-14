# Spec Delta

## MODIFIED Requirements

### Requirement: Asset listings share one header, tab row and body

The system SHALL render every platform entity listing, the Assets Applications listing and the Assets Toolsets listing with the shared listing layout: a page header, a source tab row when multiple sources exist, then the active source's body. The header SHALL show the page title without a count and SHALL contain Create when the active source permits it. The tab row SHALL NOT contain Create. The page SHALL work with a single file-manager root, `public/`; `platform/` and `file/` SHALL NOT appear as roots, folders or tree nodes anywhere in the file manager.

#### Scenario: Listing shows header, tabs and body

- **WHEN** a user opens `/platform-models`
- **THEN** the page shows the title in the header, the tab row, and the active tab's grid, in that order

#### Scenario: No platform or file root in the file manager

- **WHEN** a user browses the Public tab of Assets Applications
- **THEN** the folder tree contains only the `public/` tree and no `platform` or `file` node

### Requirement: Header count follows the source rule

The system SHALL NOT show an entity count beside the page title for any source combination. Source tab badges SHALL continue to follow the separate tab-count requirement.

#### Scenario: Models shows the combined count

- **WHEN** an admin opens `/platform-models` with 5 platform and 3 config-file models
- **THEN** no entity count is shown next to the title and the tab badges retain their respective counts

#### Scenario: Aliases shows the sum of three sources

- **WHEN** an admin opens `/assets-aliases` with 3 platform, 2 public and 1 config-file aliases
- **THEN** no entity count is shown next to the title and the three source badges remain

#### Scenario: Applications shows no header count

- **WHEN** an admin opens `/assets-applications`
- **THEN** no count is shown after the title

#### Scenario: Keys shows the platform count

- **WHEN** a user opens `/platform-keys` with 6 keys
- **THEN** no entity count is shown next to the title

### Requirement: Create button follows the active tab

The system SHALL show Create in the page header only while the Platform tab is active, or the Public tab of a listing whose Public source is a flat grid (Assets Aliases), and SHALL hide it for a read-only admin. It SHALL NOT be shown on the Public tab of a listing whose Public source is the `public/` tree, which keeps the file manager's own Import / Folder / Entity dropdown, nor on the config.json tab, which is read-only. On Platform-only listings (no tab row) Create SHALL be shown in the header. On desktop Help, when available, SHALL follow the actions.

#### Scenario: Platform tab offers Create

- **WHEN** an admin selects the Platform tab on `/assets-toolsets`
- **THEN** the page header shows Create and activating it opens the create modal for a platform toolset

#### Scenario: Public tab has no Create button

- **WHEN** an admin selects the Public tab on `/assets-toolsets`
- **THEN** the page header shows no Create button and the file manager's Create dropdown still offers Import, Folder and Entity

#### Scenario: Flat Public tab of Aliases offers Create

- **WHEN** an admin selects the Public tab on `/assets-aliases`
- **THEN** the page header shows Create and activating it opens the create modal for a public alias

#### Scenario: config.json tab is read-only

- **WHEN** an admin selects the config.json tab
- **THEN** the page header shows no Create button and no row offers a mutating action
