## 1. Kit user menu

- [x] 1.1 Rewrite `apps/ai-dial-admin/src/components/Header/User/UserMenu/UserMenu.tsx` on the kit `UserMenu`
      (design D1–D5), keeping the logout `ConfirmationPopup`
- [x] 1.2 Pass `isCompact` from `Header.tsx` and from `Menu/MenuContent/MenuContent.tsx` (`!isSidebarOpen`); add
      `min-w-0` to the footer wrapper
- [x] 1.3 Delete `Header/User/AvatarButton.tsx`, `Header/User/UserMenu/UserIcon.tsx` and `SettingsModal/` with
      their specs
- [x] 1.4 Add `HeaderI18nKey.Appearance`; remove `SettingsModalI18nKey` and `AuthI18nKey.Login` from
      `src/constants/i18n.ts` and `src/locales/en.ts`

## 2. Tests

- [x] 2.1 Rewrite `Header/User/UserMenu/tests/UserMenu.spec.tsx`: menu named by name and email, no email,
      theme switch from Appearance, logout confirmation, no Log out without auth or without a session

No browser verification task: the user chose unit tests only.

## 3. Quality checks

- [x] 3.1 Run lint, format, both typechecks and the affected tests
