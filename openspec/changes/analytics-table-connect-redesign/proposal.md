## Why

The table pages have been redesigned one surface at a time; **Connect** is the last one on the old layout: a narrow side
panel with two tabs, where a long text has no overview and a reader scrolls to find an example. The new design turns it
into a wide dialog with a table of contents. It also gives the hand insert of rows, which was removed with the old
header button, a place next to the write instructions.

## What Changes

- **Connect** opens a centered dialog titled **Connect table** instead of a side panel. The **Write data** and
  **Read data** tabs are removed; all sections form one scrollable text.
- A navigation list of the sections stands beside the text. Choosing an entry scrolls to its section, and the current
  entry follows the scroll position.
- The order becomes Authentication, Read data, Write data. The dialog opens at the top for every table.
- New section **Manual insert**: a JSON field with a generated row and an **Insert rows** button, only for a viewer with
  the `write` permission on the table.
- Code blocks take the new look: the language label and a **Copy** button above the block.
- **Read data** lists the roles that can read the table, instead of saying that reading is not restricted per table. The
  notes about administrators and about granting roles match the service and point at the **Access** tab.
- Row limits move under the examples they apply to; the rejection list becomes **Troubleshooting**, the value formats
  become **Data formats**.
- Removed texts, absent from the design: why a system or enrichment table is read-only, the note that the read example
  selects only some columns, and the Python version hint.

Kept from today: the generated examples themselves, the write roles with their loading, empty and unreadable cases, the
notes about a placeholder endpoint, the explanation of how an enrichment is queried through its source table, and the
read path only for system and enrichment tables.

Where the design repeats a block by mistake, the change follows the meaning: no query limit under the write examples, a
`curl` block is labelled cURL, and the Flight SQL setup keeps its own endpoint and package install.

## Non-goals

- The Access tab and the access contract, which the change `analytics-table-access-redesign` covers.
- Validating inserted values against column types, inserting from a file, or a row form.
- Changing the content of the generated examples.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `analytics/tables`: the Connect panel's layout, navigation and texts, the hand insert of rows, and the rule that the
  detail view offers no such insert.

## Impact

- **Service**: `POST /v1/tables/{name}/rows` with `{"rows": [...]}` is called from the console again. The data API client
  still has the method; only its server action returns.
- **Code**: `components/Analytics/Tables/ConnectPanel/`, `TableDetailView.tsx`, `app/[lang]/tables/actions.ts`,
  `Common/CodeSnippet` (used by this panel only), locale keys.
- **Parallel work**: `analytics-table-access-redesign` edits `TableDetailView.tsx` and the locale files too. The two
  changes share no requirement, so only small text conflicts are expected for whichever merges second.
- **Dependencies**: none added.
