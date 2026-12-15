# Design

## Context

See `proposal.md` for motivation. `ConsentDialog` already renders the shared warning key for a saved star and displays its saved rights separately. The component test's mocked `t()` returns keys rather than localized text.

## Goals / Non-Goals

**Goals:** Correct the misleading wording without changing the dialog's behavior or consent contract.

**Non-Goals:** Construct permission-specific warning variants or modify rights validation.

## Decisions

- Replace `ResourceDependencies.StarApproveWarning` in `src/locales/en.ts` with the issue's access-neutral wording: the application gets callers' data within declared access and with their rights, administrators included, and approval covers all users. A single shared string covers both read-only and read/write stars; dynamically branching on rights adds needless logic.
- Extend `AdminConsent.spec.tsx` with a saved read-only star and assert the listed rights and warning key. Add an assertion of the actual English value in `src/locales/tests/en.spec.ts`, since the component's i18n mock cannot detect a wording regression.

## Risks / Trade-offs

- [Generic wording could be misunderstood as unlimited access] → Explicitly state that access is within the declaration and retain the separate rights list.
