# Design

## Context

See `proposal.md` for motivation. Assets > Models writes Core model resources directly; `DialModelResource` and the asset Properties tab are distinct from the admin-backend entity model. Both model editors share `UpstreamEndpoints`, whose ID validation currently depends on endpoint fields. Core's PR 2412 introduces `webSearchAffinity`, defaults it to false, and requires IDs for configured upstreams when enabled.

## Goals / Non-Goals

**Goals:**
- Keep the configuration in the existing model-resource edit/save flow, including read-only and save-validation behavior.
- Make the new ID rule opt-in at the asset model call site, not a global change to the shared editor.

**Non-Goals:**
- Detect provider compatibility or Core versions at runtime.
- Change Core's affinity algorithm or introduce a separate persistence path.

## Decisions

### Asset-only switch and model type

Add optional `webSearchAffinity` to `DialModelResource` and render the ui-kit switch in the asset model Properties tab near upstreams. Bind it directly to the edited asset, honor `useIsReadOnlyAdmin`, and use localized label/help text. Do not add it to `DialModel` or the entity model editor. A shared model switch was considered but rejected because only the asset surface is in scope.

### Explicit, scoped upstream validation

Pass an opt-in affinity-ID requirement from the asset model Properties tab through `UpstreamEndpoints` to each `Endpoint`. Keep the derived endpoint state and existing save-validation registrations together in `use-endpoint-validation`, and compose the affinity rule with response-endpoint ID validation so the required label, error and save state agree. Apply it to configured upstream entries, not the editor's synthetic empty placeholder, and clean up validation on removal or unmount. Since Properties unmounts when switching tabs or entering the JSON editor, the model asset view also checks the same invariant before enabling or executing save. Other call sites omit the option and retain their existing rules. Relying exclusively on Core rejection was rejected because it would defer an actionable form error until save.

### Optional-field semantics

Do not initialize or normalize absent affinity fields on read or on unrelated edits. Enabling writes `true`; disabling writes `false`. A stored explicit `false` is retained on unrelated edits. This avoids introducing an unknown field when editing older Core configurations without touching the switch, but changing it requires a Core version that supports the field. Verify the existing resource serialization preserves this behavior rather than adding an unnecessary API transformation.

### Operator guidance

Explain the intended Anthropic use case, that IDs are client-visible rather than secret, and that unreadable web search content can be removed during routing changes. Use the established localized control/help pattern and accessible labeling. Avoid inventing provider gating because the asset's configuration need not reliably identify provider behavior.

## Risks / Trade-offs

- [Older Core rejects the new field] -> Preserve absence until changed; deploy Core support on all instances before changing the switch.
- [Shared editor regressions] -> Scope the new option to the model asset call site and test existing entity and route behavior.
- [Upstream edits change eligibility] -> Recompute validation as affinity and upstream rows change, including deletion and the placeholder state.
- [Search context may be lost, and IDs are client-visible] -> Explain both consequences in the control's help; do not suggest sensitive IDs.

## Migration Plan

Deploy a Core version supporting PR 2412 to every instance before changing affinity. Existing resources need no migration; untouched missing fields stay absent. Before rolling back to a Core version that does not recognize the field, remove it from affected models using a configuration interface that supports removing fields. Existing conversations containing stamped content can still fail on an older Core version, so removing the field alone does not restore those conversations.
