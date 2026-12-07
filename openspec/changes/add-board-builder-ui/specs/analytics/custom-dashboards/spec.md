## MODIFIED Requirements

### Requirement: View mode and edit mode

A custom dashboard SHALL open in view mode, in which widgets can be neither moved nor resized. Its header
SHALL offer one actions menu holding Edit details, Edit layout and Delete dashboard and, while the board
builder is available, an **Update with AI** control beside it for a viewer who can write the dashboard.
Edit layout SHALL switch to edit mode, in which widgets can be added, removed, moved, resized and
retitled, and the menu and Update with AI SHALL be replaced by Add widget and Cancel. Once the draft
differs from the stored dashboard, Cancel SHALL be replaced by Discard and Save. Cancel SHALL return to
view mode without confirmation. Discard SHALL ask for confirmation and restore the stored dashboard. Save
SHALL write the whole dashboard and return to view mode; on failure the editor SHALL stay in edit mode with
the draft intact.

#### Scenario: View mode cannot be rearranged

- **GIVEN** a dashboard in view mode
- **WHEN** the user drags a widget
- **THEN** the widget does not move

#### Scenario: Edit mode without changes offers only Cancel

- **WHEN** the user chooses Edit layout and changes nothing
- **THEN** Cancel is offered, Save and Discard are not, and Cancel returns to view mode without asking

#### Scenario: Discard restores the stored layout

- **WHEN** the user moves a widget in edit mode, discards and confirms
- **THEN** the widget is back in its stored place and the dashboard is in view mode

#### Scenario: Update with AI is for writers in view mode

- **GIVEN** the board builder is available
- **WHEN** a viewer who can write the dashboard opens it in view mode
- **THEN** Update with AI is shown beside the actions menu
- **AND** it is not shown in edit mode or to a viewer who can only read
