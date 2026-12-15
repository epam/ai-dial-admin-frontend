## MODIFIED Requirements

### Requirement: Folder list renders a read-only folder tree
`FolderList` SHALL render the folders held by its folder context as a tree using the FileManager folders tree, showing folders only and including folders whose names start with a dot. Folders at a file-root path SHALL NOT be listed. The tree SHALL offer no rename, create, delete or context-menu actions. When the folder context exposes org units, a row whose folder is a unit SHALL carry the provided unit SVG marker that is hidden from assistive technology; a context without units SHALL render exactly as before. The same marker SHALL be used in file-manager trees and grids.

#### Scenario: Folders are listed, files are not
- **WHEN** the context holds folders and items
- **THEN** only folders appear as tree rows

#### Scenario: Dot-prefixed folder is shown
- **WHEN** the context holds a folder named `.config`
- **THEN** it appears in the tree

#### Scenario: Root path is excluded
- **WHEN** the context holds a node whose path is a file-root path
- **THEN** that node is not rendered

#### Scenario: No folder actions
- **WHEN** a user right-clicks or hovers a row
- **THEN** no context menu or row action button appears

#### Scenario: Unit row is marked
- **WHEN** a listed folder is a unit
- **THEN** it displays the supplied unit SVG in place of the folder icon, while plain folders retain their normal icon

#### Scenario: Unit icon is neutral and distinct
- **WHEN** a unit row is drawn
- **THEN** it uses the supplied distinct unit SVG in place of the former neutral organisation-structure icon

#### Scenario: Content-page file manager marks units too
- **WHEN** a file manager lists a unit folder in its tree or grid
- **THEN** it uses the same supplied unit SVG marker

#### Scenario: Context without units is unchanged
- **WHEN** the context exposes no unit map
- **THEN** no row shows a unit marker
