## Purpose

Defines where the console's code editors get their colors: every editor takes its surface, text and syntax colors
from the active theme, so an editor matches the page around it in any theme the themes service serves.

## ADDED Requirements

### Requirement: Code editors take their colors from the active theme

Every code editor in the console — JSON editors, diff views, the SQL and JSONata editors, the log viewer and the
read-only content viewers — SHALL take its background, text, selection, line-number, scrollbar and syntax colors
from the colors of the active theme as the themes service serves them. This SHALL hold for a theme with any id,
not only `dark` and `light`. No editor color SHALL be a fixed value that ignores the active theme.

#### Scenario: Standard theme

- **WHEN** the active theme is one the themes service serves under the id `dark` or `light` and an administrator
  opens a JSON editor
- **THEN** the editor's background, text and syntax colors SHALL equal that theme's served values for the tokens
  the editor reads

#### Scenario: Theme with another id

- **WHEN** the themes service serves a theme under an id other than `dark` or `light`, that theme is active, and
  an administrator opens a JSON editor
- **THEN** the editor SHALL render with that theme's own colors
- **AND** the editor SHALL NOT render with the colors of the built-in light or dark set

#### Scenario: Theme that lacks a color the editor reads

- **WHEN** the active theme does not carry one of the colors an editor reads
- **THEN** the editor SHALL use the built-in value for that color
- **AND** every other editor color SHALL still come from the active theme

### Requirement: Syntax colors come from theme tokens

Object keys, string values, numbers, keywords, brackets and comments SHALL each be colored from a token of the
active theme, and the same token SHALL color the same kind of element in JSON, SQL and JSONata.

#### Scenario: Numbers and keywords follow the theme

- **WHEN** an administrator opens a JSON document that contains a number and a `true`, `false` or `null` literal
- **THEN** the number and the literal SHALL each be drawn in a color taken from the active theme
- **AND** switching to another theme SHALL change both colors to that theme's values

#### Scenario: Brackets follow the theme at every nesting depth

- **WHEN** an administrator opens a JSON document with objects and arrays nested inside each other
- **THEN** every bracket SHALL be drawn in the bracket color of the active theme, whatever its nesting depth

### Requirement: Editor chrome matches the brightness of the theme

The editor's own interface — the context menu, the find and replace widget, the command palette and scrollbars —
SHALL use dark chrome when the active theme's surface is dark and light chrome when it is light. The choice SHALL
depend on the theme's colors and SHALL NOT depend on its id.

#### Scenario: Dark theme under a custom id

- **WHEN** the active theme has a dark surface and an id other than `dark`, and an administrator opens the
  editor's context menu
- **THEN** the context menu SHALL be drawn with dark chrome

#### Scenario: Light theme under a custom id

- **WHEN** the active theme has a light surface and an id other than `light`, and an administrator opens the
  editor's find widget
- **THEN** the find widget SHALL be drawn with light chrome

### Requirement: All code editors share one surface

Every code editor — an editable editor, a diff view, the log viewer and a read-only schema viewer — SHALL have the
same background, taken from one surface of the active theme. Which surface that is SHALL depend only on whether
the theme's surface is dark or light, and SHALL be the surface an editable editor has today in the served `dark`
and `light` themes.

#### Scenario: Diff view and editable editor

- **WHEN** an administrator opens an entity's JSON editor and then its JSON diff in the same theme
- **THEN** the diff view SHALL have the same background color as the editable editor

#### Scenario: Read-only schema viewer and log viewer

- **WHEN** an administrator opens a read-only schema viewer or an installation log
- **THEN** its background SHALL be the same color an editable editor has in the active theme

#### Scenario: Custom theme

- **WHEN** the active theme has an id other than `dark` or `light`
- **THEN** every code editor SHALL use the surface an editable editor uses in the standard theme of the same
  brightness, with the active theme's own value

### Requirement: Editors open when no theme can be resolved

When the theme configuration is unavailable, or the stored theme id does not match a served theme, a code editor
SHALL open with the built-in light colors, matching the fallback the page itself applies. Opening an editor SHALL
NOT fail because of the theme.

#### Scenario: Stored theme is no longer served

- **WHEN** the browser has a stored theme id that the themes service no longer serves, and an administrator
  switches an entity to JSON Editor mode
- **THEN** the editor SHALL render the entity's JSON with the built-in light colors
- **AND** the page SHALL NOT show an error

#### Scenario: Themes service unavailable

- **WHEN** the themes service is unavailable and an administrator opens a code editor
- **THEN** the editor SHALL render with the built-in light colors

### Requirement: Open editors follow a theme switch

When the user switches the theme while a code editor is open, the editor SHALL change to the new theme's colors
without a page reload and SHALL keep its content, cursor position and scroll position.

#### Scenario: Switching theme with an editor open

- **WHEN** an administrator has a JSON editor open with unsaved edits and switches the theme
- **THEN** the editor SHALL be drawn in the new theme's colors
- **AND** the unsaved edits, the cursor position and the scroll position SHALL be unchanged
