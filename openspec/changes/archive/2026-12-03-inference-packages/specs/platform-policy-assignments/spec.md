## MODIFIED Requirements

### Requirement: Deployments step chooses all models or a selection
The Deployments step SHALL show three radio buttons, **All models** (default), **Specific models** and **Inference package**. All models SHALL show an info banner "All {N} models are permitted for use." and store `object` as `"*"`. Specific models SHALL show a 475px-high grid with one Name column, each row an avatar and a checkbox, and store `object` as the checked names. Inference package SHALL show the stored packages as a single-select grid like the models grid, with a radio and avatar in the Name column and a Description column, and store `object` as the string `"@<name>"` of the selected package. Packages SHALL be read from Core's package records.

#### Scenario: All models banner
- **WHEN** the step opens with 506 models available
- **THEN** the banner reads "All 506 models are permitted for use." and the stored object is `"*"`

#### Scenario: Multi-select
- **WHEN** a user checks two rows
- **THEN** both stay checked, and the policy `object` lists exactly those two names

#### Scenario: Selection required
- **WHEN** Specific models is selected and no row is checked
- **THEN** Create is unavailable

#### Scenario: Package list
- **WHEN** a user selects Inference package and Core holds the packages `engineering` and `learning`
- **THEN** both are listed and none is selected

#### Scenario: Package stored as a reference
- **WHEN** a user selects `engineering` and creates the assignment
- **THEN** the policy `object` is the string `"@engineering"`

#### Scenario: Package required
- **WHEN** Inference package is selected and no package is selected
- **THEN** Create is unavailable

#### Scenario: No packages exist
- **WHEN** Core holds no package
- **THEN** the Inference package option shows an empty state and Create is unavailable while it is selected

### Requirement: Detail view lists deployments and edits them in a popup
For All models the Deployments section SHALL show the all-models banner. For Specific models it SHALL show a list of the selected models with avatars (not a grid). For Inference package it SHALL show the package name and description. A **+ Add models** button for Specific models, or an equivalent change action for a package, SHALL open a popup with the three radio buttons, the matching picker pre-selected with the current value, and **Cancel** and **Save**. Save SHALL replace the value and raise the pending-changes state; Cancel SHALL leave it unchanged.

#### Scenario: Selected models are listed
- **WHEN** the assignment covers models `m1` and `m2`
- **THEN** both are listed with avatars

#### Scenario: Popup is pre-checked
- **WHEN** a user selects + Add models
- **THEN** `m1` and `m2` are checked in the grid

#### Scenario: Cancel discards popup changes
- **WHEN** a user changes the checks and selects Cancel
- **THEN** the list is unchanged

#### Scenario: Package reference is shown as a package
- **WHEN** a stored policy has `object` `"@engineering"`
- **THEN** the Deployments section shows the package `engineering` and not a model of that name

#### Scenario: Switching the option in the popup
- **WHEN** a user switches from Specific models to Inference package and saves with `learning` selected
- **THEN** the pending value is `"@learning"`

## ADDED Requirements

### Requirement: A stored object the control cannot express is kept untouched
When a stored policy `object` is a list that holds a package reference together with other names, or holds more than one package reference, the Deployments section SHALL show its entries read-only with a notice that it cannot be edited here, SHALL NOT offer the change action, and SHALL write the stored `object` back unchanged when other fields of the assignment are saved.

#### Scenario: Mixed list is read-only
- **WHEN** the policy `object` is `["@engineering", "gpt-6-luna"]`
- **THEN** both entries are listed read-only with the notice and no change action

#### Scenario: Other edits keep the stored object
- **WHEN** a user changes a limit on that assignment and saves
- **THEN** the policy is written with `object` `["@engineering", "gpt-6-luna"]` as stored

#### Scenario: A missing package
- **WHEN** a stored `object` names a package that Core no longer holds
- **THEN** the section shows the name with a warning marker and keeps the value on save
