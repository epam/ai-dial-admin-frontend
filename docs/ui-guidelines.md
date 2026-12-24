# UI layout guidelines

Layout rules every listing and detail page follows. They come from the design board and describe what the shared
components already do: use those components and the rules hold without extra styling. The exact behaviour is
specified in `openspec/specs/listing-page-layout` and `openspec/specs/detail-page-layout`.

Analytics grids keep their own table styling and are out of scope for the grid rules below.

## Page header

One row, 64px high, 24px side padding. The title or the breadcrumbs are on the left, the actions on the right.

| Rule                                                                                       | Provided by                            |
| ------------------------------------------------------------------------------------------ | -------------------------------------- |
| A listing shows one `h1` title in `dial-h1-text`, without an entity count                  | `Common/PageHeader`                    |
| A detail page shows breadcrumbs, copy control and status badges in the same row as actions | `EntityHeaderControls/DetailHeader`    |
| Help is the last item in the row                                                           | both                                   |
| Tabs follow the header with no gap                                                         | `EntityHeaderControls/Tabs/HeaderTabs` |

Do not add a second row for buttons and do not put a separate title under the breadcrumbs.

### Title and tabs share one left edge

Align them by **text**: the title has 24px of padding; the tab row has 12px, because each tab adds 12px of its own.
Use `px-6` on the header and `px-3` on the tab row.

### Breadcrumbs name pages and folders only

- `public` is a tab of the listing, not a page, so it is never a breadcrumb: `Applications > team > My app`.
  The same goes for the other sources (Platform, config.json).
- Folders inside the source stay, and each opens its own full path.

### Actions collapse into "…"

When the breadcrumbs are at their smallest width and the buttons still do not fit, **all** buttons move into one
round ghost "…" button. The JSON editor toggle and Help stay visible.

- Menu items keep their icon and label. A dropdown button becomes a submenu.
- Delete is the last item, in the danger color.
- Never let header buttons wrap, shrink or overlap the title.

A page declares its actions with `HeaderActions` as children of the entity header; `AdaptiveHeaderActions` does the
measuring and the menu. A raw button placed in the header does not collapse.

```tsx
<SimpleEntityHeader {...props}>
  <HeaderActions actions={[{ id: 'run', label: t(ButtonsI18nKey.Run), icon: <IconPlayerPlay />, onClick: onRun }]} />
</SimpleEntityHeader>
```

## Content surface

- The page body is one raised surface: `Common/ListingSurface` for listings.
- A folder tree sits on the **same** surface as the content. Only a 1px `border-tertiary` line separates them: no
  gap, no second background, no shadow between them.

## Listing grids

| Rule                                                                                  | Provided by                                |
| ------------------------------------------------------------------------------------- | ------------------------------------------ |
| The first column has a 40px left inset, header and rows alike                         | `.listing-page-grid` in `ag-grid.scss`     |
| When a checkbox, drag handle or expander comes first, that column keeps its own inset | `.listing-page-grid`                       |
| Rows are 56px high                                                                    | `ListView`, `FlatAssetGrid`, `FileManager` |
| The grid has no frame, background or shadow of its own                                | `.listing-page-grid`                       |

A fixed-width first column needs room for the inset: add about 32px to the width its content needs.

## Icons in grids

- Every row icon is **24px**: avatars, folders, units and file types.
- Every entity except a file shows an avatar with the first letters of the first two words of its name. An entity
  that has its own picture shows the picture instead, as models do.
- Do not draw a separate icon per entity type (application, prompt, skill and so on).
- Files show their file-type icon; folders and units show the folder and unit icons.

`DisplayNameCellRenderer`, `RadioNameCellRenderer` and `CheckboxNameCellRenderer` default to this. Do not pass
`iconSize` in a listing.
