## 1. Navigation shell

- [x] 1.1 Rewrite `components/SideBar/SideBar.tsx` on `ResizableContainer` with `use-sidebar-width.ts` (D1, D2)
- [x] 1.2 Delete `SideBar/ResizeIcons.tsx` and `CENTRAL_WINDOW_MIN_WIDTH`; add `MenuI18nKey.ResizeNavigation`
- [x] 1.3 `Tooltip asChild` in `Menu/MenuContent/MenuAction.tsx`; delete unused `MenuActions.tsx`

## 2. Drawer

- [x] 2.1 Rewrite `components/Common/Drawer/Drawer.tsx` on `SideDrawer` with `width` and `closeOnScrimPress` (D3)
- [x] 2.2 Simplify `BackfillDrawer.tsx`; `BACKFILL_DRAWER_CLASS` becomes `BACKFILL_DRAWER_WIDTH`

## 3. Tests

- [x] 3.1 Rewrite `SideBar/tests/SideBar.spec.tsx` against the kit handle; extend `Drawer.spec.tsx` (width);
      update the backfill width assertion

No browser verification task: the user chose unit tests only for this migration.

## 4. Quality checks

- [x] 4.1 Run lint, format, both typechecks and the affected tests
