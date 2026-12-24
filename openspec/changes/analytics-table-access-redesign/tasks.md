## 1. Contract and permissions

- [ ] 1.1 Compare the merged version of epam/ai-dial-analytics#135 with design.md, Context: the three forms of `columns`, `columns` mandatory with `read`, `sensitive` refused as a privilege, `get` implied by `modify` only, the `permissions` flags, and the code `column_not_entitled`. Update the specs of this change first if any of them differs. Blocked until that PR is merged
- [x] 1.2 In `src/models/analytics/table.ts` add `ColumnSelector`, `ColumnSelectorPolicy` and `TableColumnPolicy`, type `TableAccessEntry.columns` as `TableColumnPolicy | null`, and remove `sensitive` from `TablePermissions` and `TableGrantKey` and `SensitiveWithoutVerb` from `IneffectiveGrantReason`; fix the fixtures the two typechecks report
- [x] 1.3 Remove `canChangeSensitive` from `src/hooks/use-analytics-table-permissions.ts`, `isSensitiveLocked` from the column panel components in `Tables/` and `TableDetailView.tsx`, and the lock's locale key; keep the scan-metadata rule of the switch
- [x] 1.4 Replace `sensitive_column_not_entitled` with `column_not_entitled` in `Pipelines/Preview/constants.ts` and wherever else the code is matched
- [x] 1.5 Update the unit tests of the hook, the column panel, the pipeline preview failures, and the export and import previews for the new shapes

## 2. Entry model of the Access tab

- [x] 2.1 In `Tables/access/models.ts` and `constants.ts` replace the role selection with schema access (None, Get, Modify), Read and Write, add the three column access choices, and remove the sensitive step's types
- [x] 2.2 In `Tables/access/utils.ts` rewrite `buildRoleRows`, `selectionFromEntry` and `buildEntry` to design.md: Get implied by Modify only, the hidden policies sent back as stored, `columns` always present with `read`, enrichment entries limited to `write` and `modify`; add the comparison that enables **Apply** and the searchable text of each grid cell
- [x] 2.3 In `Tables/access/row-limit.ts` add `isRowFilterChippable` (parse, serialize, compare) and the short text of a condition shared by the grid and the editor
- [x] 2.4 Unit tests in `access/tests/utils.spec.ts` and `row-limit.spec.ts`: every entry shape, kept policies, the round trip with nested groups, a comma in a list item, a caller value stored on either side, NOT over one and over several conditions

## 3. Roles grid

- [x] 3.1 Rebuild `AccessTab.tsx`: the **Roles** title with **Add role**, the columns in the specified order, `ONE_ACTION_COLUMN` with the trash button, selection of the open row, Enter and focus return as in `TableProperties.tsx`; remove the outer search and `FilterToggle.tsx`
- [x] 3.2 Add the cell renderers in `Tables/access/`: the role with the kit `Avatar` (the group icon for Everyone) and the warning indicator, the permission mark with its accessible name, the column chips with **+N**, and the row condition; show the kept note for an entry without `read`
- [x] 3.3 Add the True/False header filter in `Tables/access/` and the text filters of Role, Columns access and Rows access
- [x] 3.4 Update `RemoveRoleDialog.tsx` for the new permissions and column access
- [x] 3.5 Component tests in `AccessTab.spec.tsx` and `RemoveRoleDialog.spec.tsx`, and a spec for the filter component

## 4. Role panel

- [x] 4.1 Add `use-role-panel.ts` and render `RolePanel` from `TableDetailView.tsx` as a card beside the page card, only on the Access tab with the JSON editor off; close it when either changes
- [x] 4.2 Build `RolePanel.tsx` from the kit's `RadioGroup`, `Checkbox` and `Select`: role choice, Schema permissions, Data permissions with their hints, the locks for system tables, enrichments and Everyone, and the footer with **Delete**, **Cancel** and **Add** or **Apply**
- [x] 4.3 Add `RoleColumnsField.tsx` over `ColumnPicker` with removable tags, enrichment groups and unknown stored names kept; add the notice of **All columns** and the note about derived tables
- [x] 4.4 Carry over saving from `RoleDrawer.tsx`: one request with the generation, the conflict banner with **Reload role**, the busy answer, the warnings of a saved role, and the Everyone warning with its confirmation
- [x] 4.5 Delete `RoleDrawer.tsx`, `ColumnLimitStep.tsx`, `PrivilegeCard.tsx`, their locale keys and tests
- [x] 4.6 Component tests in `RolePanel.spec.tsx`, `RoleColumnsField.spec.tsx` and `TableDetailView.spec.tsx` for the scenarios of the specs

## 5. Row access editor

- [x] 5.1 Add `RowConditionForm.tsx` with Column, Operator, Type and Value, on the helpers of `QueryBuilder/Chips/utils/filter.ts`, and the conversion between the form and a predicate that holds a caller value
- [x] 5.2 Replace `RowLimitEditor.tsx` with `RowAccessEditor.tsx`: chips with `ChipPopup` and `ChipPopupPanel`, the AND, OR, NOT choice with the text for NOT, and the JSON view with the highlighted field
- [x] 5.3 Add the switch between the views with the **Switch to the builder?** confirmation and the note for a predicate that opens as JSON
- [x] 5.4 Component tests in `RowConditionForm.spec.tsx` and `RowAccessEditor.spec.tsx`; confirm the Query Builder's own chip specs still pass unchanged

## 6. Quality checks

- [x] 6.1 Run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run validate:agent-docs` and `npm run test`, and fix what they report
