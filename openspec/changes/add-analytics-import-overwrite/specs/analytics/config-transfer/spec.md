## ADDED Requirements

### Requirement: Changes an Override import makes

The **Tables** and **Pipelines** tabs of the Analytics import preview and result SHALL show two more columns after
**Differs**:

- **Changes**: the entry's `changes`, one item per change, joined by `; `. An item SHALL read the operation's label
  (`update_table` → "Update table", `add_column` → "Add column", `update_column` → "Update column", `disable` →
  "Disable", `redeclare` → "Re-declare"), then the column `name` when present, then the changed `fields` joined by `, `.
- **Kept**: the entry's `not_applied`, one item per entry, joined by `; `. An item SHALL read the kind's label
  (`extra_column` → "Extra column", `column_order` → "Column order", `sensitive_loosening` → "Sensitivity not cleared",
  `target_owned` → "Environment-specific"), the `name`, and the service's `reason`.

A row with empty lists SHALL leave the cell empty. A kind or operation the page does not know SHALL be shown as the
service returns it.

When the policy is **Skip if exists** and any entry carries a non-empty `changes`, the step SHALL show an info notice
saying that existing objects are kept and that the Changes column shows what **Override** would apply.

When any table or pipeline entry carries a non-empty `effects`, the step SHALL show a warning notice listing each effect
as the affected pipeline and the kind's label: `generation_bump` → "generation moves; dependent rollups wait for its next
write", `rebuild_from_zero` → "rebuilds its target from zero", `rearm_required` → "disabled by the import; enable it
again", `existing_rows_not_rederived` → "rows already written keep their values until a backfill". Its title SHALL say
"After this import" under **Override** and "If imported with Override" under **Skip if exists**. The same effect named
twice for one pipeline SHALL be listed once. The notice SHALL also be shown with a completed import result whose entries
carry effects, titled "After this import".

#### Scenario: Planned changes on an existing table

- **WHEN** the preview, under Override, returns a table entry with action `UPDATE`, `changes`
  `[{op: add_column, name: client_version, fields: []}, {op: update_table, fields: [description]}]` and `not_applied`
  `[{kind: extra_column, name: local_note, reason: "never dropped"}]`
- **THEN** the row's Changes cell reads "Add column client_version; Update table description"
- **AND** its Kept cell reads "Extra column local_note: never dropped"

#### Scenario: Skip if exists previews Override

- **WHEN** the policy is Skip if exists and a `SKIP` pipeline entry carries `changes` `[{op: redeclare, fields: [transform]}]`
- **THEN** the row's Changes cell reads "Re-declare transform"
- **AND** the info notice says existing objects are kept and the Changes column shows what Override would apply

#### Scenario: Effects listed after an update

- **WHEN** the preview, under Override, returns a pipeline entry with `effects`
  `[{kind: rearm_required, pipeline: daily_usage}, {kind: rebuild_from_zero, pipeline: daily_usage}]`
- **THEN** a warning notice titled "After this import" lists daily_usage with "disabled by the import; enable it again"
  and daily_usage with "rebuilds its target from zero"

#### Scenario: No effects, no notice

- **WHEN** no table or pipeline entry carries `effects`
- **THEN** no effects notice is shown

## MODIFIED Requirements

### Requirement: Analytics scope on the Import Config page

The Import Config page SHALL offer **Analytics** in its Config Scope selector when `ANALYTICS_ENABLED` is truthy, and
SHALL NOT offer it otherwise.

In the Analytics scope the Files step SHALL:

- accept exactly one file, restricted to `.json` (`application/json`) — the bundle the Analytics export downloads;
  a second file SHALL replace the first, and a file of another type SHALL be refused with the file-format error;
- hide the File Type radio group;
- offer the conflict policy as a radio group with **Fail if exists** (`FAIL_IF_EXISTS`, the default), **Skip if
  exists** (`SKIP_IF_EXISTS`) and **Override** (`OVERWRITE`), in that order;
- when **Override** is selected, show a hint under the group stating that existing tables and pipelines are updated
  where it is safe — columns added, descriptions and tags updated, pipelines re-declared — that nothing is dropped,
  renamed, retyped or made less sensitive, that environment-specific values keep this environment's settings, and that
  an object needing more fails.

The Next button SHALL be disabled until a file is chosen.

#### Scenario: Bundle upload in the Analytics scope

- **WHEN** the user selects the Analytics scope
- **THEN** the File Type radio group is hidden
- **AND** the upload area accepts a single `.json` file
- **AND** the conflict policy offers "Fail if exists" (selected), "Skip if exists" and "Override"

#### Scenario: Override hint

- **WHEN** the user selects "Override"
- **THEN** the hint about safe updates is shown under the conflict policy
- **WHEN** the user selects "Skip if exists"
- **THEN** the hint is not shown

#### Scenario: Wrong file type

- **WHEN** the user drops a `.zip` file in the Analytics scope
- **THEN** the file is refused with the file-format error and Next stays disabled

### Requirement: Analytics import preview

The Configuration step SHALL request `POST {DIAL_ANALYTICS_API_URL}/v1/catalog/import/preview` as multipart form
data with the bundle in the `file` part, `resolution_policy` set to the chosen policy, and
`acknowledge_reused_names=false` — the service reports re-used names either way, and the confirmation travels on
the import (*Re-used pipeline names*). The preview SHALL be requested again when the file, the policy or the
Include access box changes. It SHALL show the tabs **Tables**, **Pipelines** and **Required system tables** in that
order, followed by **Access** under *Access section of the Analytics import preview and result*, each listing the
service's entries:

- every tab: the action (`Create`, `Update`, `Skip` or `Fail`, shown as returned and styled as the admin import's
  action column; the service's `UPDATE` SHALL read `Update` in the admin import's Update style) and the name; the
  entry's `problems` SHALL be shown on the row, and a row with problems SHALL be marked invalid;
- **Pipelines** additionally: whether the pipeline can be enabled here (`armable`), with `arm_problems` reachable
  from the row;
- **Tables** and **Pipelines** additionally: the Changes and Kept columns under *Changes an Override import makes*;
- a row whose `prev` is present SHALL offer **Compare**, which opens the admin import's diff modal with `prev` as
  the current state and `next` as the incoming one; a row whose `differs` is true SHALL be marked as differing,
  and one whose `metadata_only` is true SHALL say that only metadata differs.

A tab with at least one invalid row SHALL be marked invalid. Above the tabs the step SHALL show:

- a validation banner listing the service's `validation_errors`, when there are any;
- the bundle's **environment-specific values** (`env_specific`) as a list headed by a note that these were copied from
  the source environment and should be reviewed, when there are any. Each item SHALL show the object, the field and
  the bundle's `value` ("not set" when absent); when `target_value` is present it SHALL also show this environment's
  value, and it SHALL say "kept" when `kept` is true and "replaced by the bundle's" when `kept` is false.

A failed preview request SHALL be reported by an error notification titled with this app's own string and carrying the service's message and
request id; a request the service cannot be reached for SHALL be reported by a notification saying the preview
could not be loaded. Either SHALL leave the Import button disabled.

#### Scenario: Preview lists the bundle's objects with actions

- **WHEN** the bundle holds one new table and one pipeline whose name already exists, under "Skip if exists"
- **THEN** the Tables tab shows the table with action Create
- **AND** the Pipelines tab shows the pipeline with action Skip and a Compare action

#### Scenario: Update action under Override

- **WHEN** the preview, under "Override", returns a table entry with action `UPDATE`
- **THEN** the Tables tab shows the table with action Update in the admin import's Update style, and a Compare action
- **AND** the Import button stays enabled

#### Scenario: Compare an object the import would keep

- **WHEN** the user opens Compare on a Skip row whose stored definition differs from the bundle
- **THEN** the diff modal opens with the stored definition as current and the bundle's as incoming

#### Scenario: Environment-specific values shown

- **WHEN** the preview returns `env_specific` entries
- **THEN** the step lists each entry's object, field and value under the review note

#### Scenario: Environment-specific value kept on this environment

- **WHEN** the preview returns an `env_specific` entry with `value` `"*/5 * * * *"`, `target_value` `"0 * * * *"` and
  `kept: true`
- **THEN** the item shows both values and says the value is kept

#### Scenario: Environment-specific value set only here

- **WHEN** the preview returns an `env_specific` entry with no `value` and a `target_value`
- **THEN** the item shows the bundle's value as "not set" alongside this environment's value

#### Scenario: Validation errors

- **WHEN** the preview returns `validation_errors`
- **THEN** the validation banner lists them and the Import button is disabled

#### Scenario: Bundle without access while the box is checked

- **WHEN** the box is checked and the bundle was exported without access
- **THEN** the validation banner lists the service's error about the missing access member and the Import button is disabled

#### Scenario: Service that refuses Override

- **WHEN** the user chooses "Override" and the service answers the preview with `422`
- **THEN** an error notification shows the service's message and the Import button is disabled

### Requirement: Analytics import result

Importing SHALL request `POST {DIAL_ANALYTICS_API_URL}/v1/catalog/import` with the same file, policy, confirmation
and Include access choice the preview used. The page SHALL stay on the Configuration step and show the result in
place:

- every tab's grid SHALL gain a **Status** column with each entry's `status` (`created`, `updated`, `skipped`,
  `rolled back`, `rollback failed`, `failed`, and on the Access tab `replaced`);
- a banner SHALL state the `outcome`: **completed** as success; **rolled back** as an error saying nothing the
  import created or changed was kept; **rollback failed** as an error saying some created or updated objects were
  left behind, that re-importing with "Skip if exists" recovers a missing object and that re-importing with
  "Override" also finishes an update;
- a completed import SHALL also state that created pipelines, and updated aggregate pipelines, are disabled, to be
  enabled on this environment, and that updated enrich pipelines keep their state; when the import was sent without
  access, it SHALL also state that imported tables have no access grants, to be set on this environment;
- a completed import whose entries carry effects SHALL show the effects notice under *Changes an Override import
  makes*.

The Import button SHALL stay disabled after a result is shown; choosing another file or scope starts over. A request
the service refuses (for example `409 catalog_import_conflict`, `422 catalog_import_invalid`, `413` for an oversized
file) SHALL be reported by an error notification titled with this app's own string and carrying the service's message and request id, and SHALL
NOT show a result.

#### Scenario: Completed import

- **WHEN** the import, sent without access, returns `outcome: completed`
- **THEN** the Status column shows `created` or `skipped` per row
- **AND** a success banner states the import completed, which pipelines are disabled, and that table access is not imported

#### Scenario: Completed import with access

- **WHEN** the import, sent with access, returns `outcome: completed`
- **THEN** the success banner states which pipelines are disabled and does not say table access is not imported

#### Scenario: Completed Override import

- **WHEN** the import, sent with "Override", returns `outcome: completed` with a table entry of status `updated` and a
  pipeline entry carrying a `rearm_required` effect
- **THEN** the Status column reads updated for the table
- **AND** the effects notice titled "After this import" lists the pipeline as disabled by the import

#### Scenario: Rolled back import

- **WHEN** the import returns `outcome: rolled_back`
- **THEN** the Status column shows which rows were rolled back and which failed
- **AND** an error banner states nothing the import created or changed was kept

#### Scenario: Rollback failed after an update

- **WHEN** the import returns `outcome: rollback_failed`
- **THEN** an error banner states some created or updated objects were left behind, and that re-importing with
  "Override" finishes an update

#### Scenario: Refused import

- **WHEN** the import returns 409
- **THEN** an error notification shows the service's message and no Status column appears
