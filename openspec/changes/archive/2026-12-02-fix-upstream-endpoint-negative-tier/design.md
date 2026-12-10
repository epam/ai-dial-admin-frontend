# Design

## Context

`Endpoint.tsx` renders `Weight` and `Tier` as bare `NumberInput`s. The kit's `NumberInput` takes `min`/`max`, forwards them to the native input and to its key guard (`handleKeyDown(e, 'number', min, max)`), and other numeric inputs here already use `min={0}` (`Price`, `LimitRows`). See proposal.md for the problem.

## Goals / Non-Goals

**Goals:** the `Tier` field blocks negative input, once, for every surface that embeds the editor.

**Non-Goals:** error messages, a save-blocking validation field, `Weight`, upper bounds.

## Decisions

**1. `min={0}` on the `Tier` `NumberInput`, nothing else.** Smallest change that matches the agreed scope ("just block negative"). It fixes all five consumers because they share the component. *Alternative:* a per-endpoint validation field with an error message (the `upstream-key-{index}` pattern). Rejected by the product owner as more than needed; it can be added later without changing this.

**2. No custom validator or i18n key.** The kit enforces the bound, so there is no logic of ours to unit-test beyond asserting the prop reaches the DOM.

## Risks / Trade-offs

- **`min` guards typing and the stepper, not every path** (a paste, or a value set programmatically, can still carry a negative) → accepted for this scope; Core stays the authority, and a validation field remains a possible follow-up.
