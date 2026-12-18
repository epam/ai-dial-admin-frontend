## Why

Third step of moving Admin onto UI kit 2.0. The 403, 404 and maintenance pages are hand-built: their own card,
a bitmap-style SVG illustration, an "Error 403/404" badge and ad-hoc heading markup (the maintenance page has an
unlabelled `div` title and two `h2` paragraphs). The kit `StateScreen` is the full-page state for exactly this:
a round icon badge, an `h1`, a description and an action, in a `section` landmark named by its title.

## What Changes

- `Page403`, `Page404` and `PageMaintenance` render the kit `StateScreen` with a Tabler icon (`IconLock`,
  `IconError404`, `IconTool`). Titles, descriptions and the 404 "Home Page" / "Go Back" actions are unchanged.
- The page-level card, the SVG illustrations and the "Error 403" / "Error 404" badges are removed; the
  `Error.Error403` and `Error.Error404` strings go with them.
- Component names and every call site stay the same, so specs that say "renders `Page403`" are unaffected.

## Capabilities

### Modified Capabilities

- `page-layout`: error, 403, 404 and maintenance pages no longer keep an internal card surface; they are the
  kit full-page state.

## Impact

- `components/Page403/Page403.tsx`, `components/Page404/Page404.tsx`, `components/PageMaintenance/PageMaintenance.tsx`
  and their specs.
- Deleted: `public/images/403.svg`, `404.svg`, `maintenance.svg`; i18n `Error.Error403`, `Error.Error404`.
