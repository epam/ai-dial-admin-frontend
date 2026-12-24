## 1. Listings

- [x] 1.1 Align the tab rows with the page title
- [x] 1.2 Put the folder tree and the content on one surface with a border between them, in file-manager
      listings and the permissions page
- [x] 1.3 Add the 40px first-column inset and 24px row icons to `.listing-page-grid`; widen the Runs status column
- [x] 1.4 Default the name cell renderers to 24px, remove the per-type icons and their assets

## 2. Detail headers

- [x] 2.1 Skip the `public` root in folder breadcrumbs
- [x] 2.2 Add `HeaderActions` and the title-aware collapse to `AdaptiveHeaderActions` (design D1, D2)
- [x] 2.3 Use it in every entity header wrapper and convert the pages and components that rendered raw buttons

## 3. Page templates

- [x] 3.1 Add `PageLayout`, `ListPage` and `DetailPage` and move the listing and detail pages to them (design D8)
- [x] 3.2 Add lint rules that reject hand-built pages and plain buttons in entity headers (design D10)
- [x] 3.3 Describe the choice of a template in the doc comments and point to it from `AGENTS.md` (design D9)

## 4. Tests and checks

- [x] 4.1 Update the affected specs; cover the breadcrumb root, declared actions, the menu order and the title width
- [x] 4.2 Run `npm run lint`, `npm run lint:specs`, `npm run format`, `npm run typecheck`, `npm run typecheck:specs`,
      `npm run validate:agent-docs` and `npm run test`, and fix what they report
