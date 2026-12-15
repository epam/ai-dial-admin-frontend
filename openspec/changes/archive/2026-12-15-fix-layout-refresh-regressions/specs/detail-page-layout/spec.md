## ADDED Requirements

### Requirement: Publication metadata and property alignment
Publication detail views SHALL display metadata in the same padded metadata section and divider treatment as other detail pages. The following properties SHALL share a single content inset, and standard-width fields including the folder selector SHALL align without duplicate padding. This applies to regular and complex-resource publication views.

#### Scenario: Application approval properties
- **WHEN** an administrator opens the Properties tab of an application approval
- **THEN** publication metadata has the shared metadata spacing and divider, and Author, Folder Storage, ID, Display Name and Version share a left edge and standard field width

#### Scenario: Complex-resource approval properties
- **WHEN** an administrator opens a complex-resource approval's Properties tab
- **THEN** its metadata and properties use the same section alignment without duplicate padding
