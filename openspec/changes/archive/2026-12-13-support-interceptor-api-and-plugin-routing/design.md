# Design

## Context

See the proposal for motivation. `Platform/Interceptors/Properties.tsx` already uses `InterfacesField`, but `INTERCEPTOR_INTERFACE_TYPES` exposes only Chat and its URL controls are HTTP-only. `BaseUrlControl` and `readPluginOptions` already serve models and routers. The direct-Core interceptor action retains resource content apart from `_metadata`; do not introduce a lossy DTO projection. Core's current contract is documented in `ai-dial-core/openspec/specs/deployment-interfaces-config/spec.md` and `plugin-registry/spec.md`.

## Goals / Non-Goals

**Goals:** Reuse established components, preserve every unedited wire value, and make failure risks understandable without claiming a live health check.

**Non-Goals:** Do not change entity-backed interceptor authoring, Core execution or attach pickers. Do not add a new plugin entity type or duplicate the existing plugin management workflow.

## Decisions

1. **Wire existing Core options into the interceptor view.** Load plugin options and named translators independently of resource lookup so an option failure does not cause a 404. Pass the options through `View` and `TabsContent` to `Properties`, like the model view. Use `PluginTarget.Interceptor` for shared and interface passthrough URLs and `PluginTarget.Translator` for inline translators. Preserve the existing option-loader partial/unavailable warnings. Alternative: fetch each picker from the client; rejected because it duplicates authenticated server-side discovery and error handling.

2. **Use one shared interface editor with explicit interceptor capabilities.** Extend the platform interceptor allowlist to Chat, Responses and Anthropic. The entity-backed interceptor has an endpoint control, not an interface editor, and stays unchanged. Add per-row translator availability, not the router's whole-form translator switch. New Anthropic rows offer passthrough only; a pre-existing translated Anthropic row stays visible, warns and remains untouched on unrelated edits. Keep Chat/Responses named and inline translator references, including unknown names. Reuse defaults, headers and override-path editors; do not show interceptor features. Alternative: copy the model editor; rejected because validation and preservation would diverge.

3. **Keep the wire representation authoritative.** Add typed `responsesEndpoint` to `DialInterceptorResource`, retain both legacy endpoint controls and the shared `baseUrl`, and write interface URLs as `base_url`. Existing interface entries take precedence over legacy fields according to Core; shared `baseUrl` provides a fallback only for declared entries. Retain legacy values during unrelated edits. Reuse current Core notification and ETag save flow. No auto-migration is needed.

4. **Make plugin suffixes editable only on the new interceptor fields.** Extend `BaseUrlControl` with an opt-in path suffix input for interceptor shared/interface URLs and their inline translators; leave existing consumers' documented no-suffix-editor behavior unchanged. Keep the full raw URL when untouched, clear on deliberate source change, and follow current behavior when choosing a different plugin. Distinguish a missing reference with a complete options list from discovery failure, and never block merely because a plugin is missing: Core permits forward references. Provider targets filter recommendations, not a claim Core enforces compatibility.

5. **Warn about unsupported combinations, not runtime health.** The view must not claim a plugin or translator actually works. For inherited plugin URLs with override paths, reuse shared validation without clearing existing paths. A user switching a supported row from passthrough to translator is an explicit edit and follows existing override-path removal behavior.

## Risks / Trade-offs

- **Security-sensitive gaps:** Core silently skips interceptors for APIs they do not serve; the form does not verify deployed chains.
- **Existing unsupported configurations:** a translated Anthropic entry must not be converted on render → preserve it verbatim until an explicit edit; cover read-only and round-trip cases.
- **Shared controls affect other surfaces:** optional interceptor-only behavior and regression tests keep models, routers, applications and standalone translators stable.
- **Preview and rollout:** older Core pods can reject plugin URLs and provider lists can differ by pod → surface the Core rejection without losing drafts; deploy Core support before using plugin URLs. Rolling back the UI does not migrate stored resources and can make the new fields uneditable through the old form.
- **Conflicting supplied note:** the inspected Core tests and spec intercept Anthropic `count_tokens`, including its override path → follow that checked-out contract; different deployed Core versions may differ.
