# Design

## Context

See proposal.md. `CreateProperties.tsx` renders the PluginId `Select` (from `@epam/ai-dial-ui-kit`, the 2.0 control),
a disabled Targets `Input`, and, when the provider description is non-blank, a disabled `DescriptionControl`
textarea. The details page reuses the same component with `isModal={false}`. `Select` has `caption?: string`,
"rendered below the field when there is no `error`", linked through `aria-describedby` by the kit.

## Goals / Non-Goals

**Goals:**
- The description reads as help for the chosen PluginId and cannot be mistaken for an editable field.

**Non-Goals:**
- A visual redesign of the properties form.

## Decisions

- **Use the `Select`'s own `caption`** rather than a hand-rolled `dial-tiny-text` line or a standalone
  `CaptionText`. `components.md` §5 prefers the 2.0 control's caption, and the kit wires the accessible
  description, so no `id` plumbing is needed. Alternative: `CaptionText` after the select with a manual
  `aria-describedby`; rejected as more code for the same result.
- **Pass `undefined` when the description is blank**, so the caption is absent rather than empty. The trimmed
  value is what is shown.
- **Descriptions can be a locale map** (`LocalizedText`); `DescriptionControl` resolved that. Use
  `resolveLocalizedText` from `utils/entities/localized-value` so a map still produces a string. Verify what a
  provider's `description` type is before dropping the control; if it is always a plain string the resolver is not
  needed.
- **While providers load the Select is replaced by a spinner**, so no caption shows then. That is acceptable: the
  description is meaningless before a provider is known.
- **Targets is left alone** to keep the change scoped. It is still a disabled `Input`; revisit separately if the
  same confusion is reported.

## Risks / Trade-offs

- [Very long descriptions make the caption tall] → The caption wraps and pushes Targets down; accepted, descriptions
  come from provider metadata and are short in practice. Truncation with a tooltip is a possible follow-up.
- [The caption is not selectable as a form control] → Intended; it is help text.
