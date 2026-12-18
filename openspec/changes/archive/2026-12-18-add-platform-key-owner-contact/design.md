# Design

## Context

See the proposal for motivation. Core PR #2534 adds a nullable, optional `owner` string to the key resource. Core omits null on reads, accepts empty strings as values, and replaces ordinary fields on PUT: omitting or sending null clears the owner. Older Core releases reject the unknown property.

The Core-backed Catalog Keys route uses `DialKeyResource`, not the legacy `DialKey` model. `mergeKeyResource` and `toKeyPayload` spread ordinary fields; rotation and duplication also spread the fetched key. The create modal constructs a new resource and the Properties tab edits a local draft. These existing pass-through paths must retain the contact but are not a substitute for regression tests.

## Goals / Non-Goals

**Goals:** Keep a contact round-trippable on every key write, including writes for another field, while leaving existing keys without contacts usable.

**Non-Goals:** No changes to Core, legacy contact migration, or automatic feature detection. The contact does not become a user identity or an authorization input.

## Decisions

### Use a free-form field in the existing forms

Add `owner?: string` to `DialKeyResource` and a labeled, localized text input beside Project in the create Details step and Properties tab. Use the existing ui-kit input pattern and read-only behavior. Do not require or validate an email: Core permits any contact string. The label must make the contact purpose clear.

Alternative: reuse `projectContactPoint` or infer a user. Rejected: those are separate legacy and identity concepts, not Core's key field.

### Normalize a cleared form field to absence

An untouched or cleared form input uses `undefined` and is omitted from the PUT; non-empty values are sent unchanged. Omission clears an existing contact because Core replaces non-secret fields. Do not trim or otherwise rewrite user-entered non-empty strings. Raw JSON remains a direct representation of the Core contract, so its explicit empty string remains a value and null clears the owner.

Alternative: submit an empty string on clear. Rejected: Core would retain an empty contact instead of removing it. Alternative: omit the owner from all non-owner writes. Rejected: Core would clear it.

### Retain the fetched value through other workflows

Keep the existing resource pass-through in `mergeKeyResource` and `toKeyPayload`; test GET-to-PUT preservation on property and role changes, rotation, JSON editing and duplication. Duplication copies the source contact like other ordinary fields and generates a fresh secret. Existing key policy operations must not lose the owner when a key write is needed.

Alternative: reconstruct a separate owner value at each write site. Rejected: it creates more opportunities for a future write path to omit it.

### Support deployment ordering rather than guessing capabilities

Do not send `owner` for a new or unchanged key without a contact. Do not attempt to infer the Core version or silently retry a rejected write without the contact; surface the existing Core error. An operator must deploy Core containing PR #2534 before using the field.

## Risks / Trade-offs

- [Older Core rejects `owner`] -> Upgrade Core before entering a contact; a failed write follows the existing error path without dropping the entered value.
- [Rollback to older Core after storing contacts] -> Do not roll Core back with incompatible stored key data; follow Core's rollout/rollback guidance and remove or migrate `owner` values before downgrading.
- [Accidental removal on unrelated PUT] -> Cover the merged read, update, rotation, duplication and budget-bearing write paths with contact-preservation tests.
- [User mistakes a contact for an identity] -> Use contact-oriented labeling and avoid identity lookup, email-only validation, or permission logic.
