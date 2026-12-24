<!-- No browser-verification task: the user declined it. The UI scenarios are covered by the component specs below. -->

All paths are under `apps/ai-dial-admin/src/`.

## 1. Section model and helpers

- [x] 1.1 In `components/Analytics/Tables/ConnectPanel/models.ts` replace `ConnectTab` with a `ConnectSection` enum and a section group interface (id and its subsections), and remove `ConnectReadOnlyReason` if nothing else uses it
- [x] 1.2 Add `ConnectPanel/utils.ts` with `getConnectSections` (read-only table, viewer can write), `getCurrentSection` (heading offsets, scroll position, bottom), `buildRowsTemplate` and `parseRowsJson` to the rules of the spec
- [x] 1.3 Unit tests in `Tables/tests/connect-utils.spec.ts`: the section list of source, system and enrichment tables with and without the write permission; the current section at the top, between headings and at the bottom; the generated row for every column type and a `_` column; each invalid text

## 2. Dialog, navigation and content

- [x] 2.1 Restyle `components/Common/CodeSnippet/CodeSnippet.tsx`: language label and text **Copy** button above the block, with an accessible name that tells blocks apart; keep horizontal scrolling. Do not add props to `CopyButton` for it
- [x] 2.2 Add `ConnectPanel/use-section-navigation.ts`: heading refs, scroll to a section with focus and reduced motion, the current section from scrolling, and holding a chosen section until the user scrolls
- [x] 2.3 Add `ConnectPanel/ConnectNavigation.tsx`: a named `nav` with indented entries and `aria-current`, hidden below the tablet breakpoint
- [x] 2.4 Rebuild `ConnectPanel.tsx` on the kit `Popup` with the title **Connect table**, the fixed list and the scrolling content; load the access lists of the table, or of the source table for an enrichment; delete `use-modal-focus.ts`
- [x] 2.5 Replace `ConnectReadTab.tsx` and `ConnectWriteTab.tsx` with `ConnectReadSections.tsx` and `ConnectWriteSections.tsx`: section order, row limits under their examples, **Data formats** and **Troubleshooting** as lists, the enrichment explanation before the first read example, the placeholder notes beside each setup block
- [x] 2.6 Update the `AnalyticsTables` keys in `constants/i18n.ts` and `locales/en.ts`: section titles and block labels added, the removed notices and tab names deleted
- [x] 2.7 Component tests in `Tables/tests/ConnectPanel.spec.tsx`, plus specs for `ConnectNavigation`, `use-section-navigation` and `CodeSnippet`, covering the scenarios of the dialog, the navigation and the role list
- [x] 2.8 Show the roles that can read and the roles that can write through `ConnectRoles.tsx` and `use-access-roles.ts`, with their loading, empty and unreadable cases, and point at the **Access** tab for granting roles

## 3. Manual insert

- [x] 3.1 Restore the `addRows` server action in `app/[lang]/tables/actions.ts` over the existing `analyticsDataApi.addRows`
- [x] 3.2 Add `ConnectPanel/ConnectManualInsert.tsx` on the kit `Textarea` and `Button`: generated row, validity error, a single request at a time, success and error notifications, text kept
- [x] 3.3 Pass `canWrite` from `TableDetailView.tsx` to the panel
- [x] 3.4 Tests in `Tables/tests/ConnectManualInsert.spec.tsx` for every scenario of the insert, and in `TableDetailView.spec.tsx` for the permission passed to the panel

## 4. Quality checks

- [x] 4.1 Run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`, `npm run validate:agent-docs` and `npm run test`, and fix what they report
