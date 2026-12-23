# ADR-015: Validation errors name the input field and a stable rule; the client translates them

**Date**: 2026-11-29
**Status**: Proposed
**Deciders**: Beat Zimmermann, Marco Ebneter (pending team review)

## Context

The user interface is bilingual (German and English,
[ADR-003](../frontend/adr/ADR-003-i18next-localization.md)), and a form must
show a server validation error under the field that caused it. The backend is
authoritative for validation ([SAD](../backend/SAD.md)), and the server
messages are English. The Settings and Admin user forms already map
`extensions.code`, `extensions.field` and `extensions.rule` to translated
text (`mapFieldErrors` in
`src/frontend/athlify/src/features/settings/settingsErrors.ts`). Other
validators sent PascalCase field names, no field at all, or no rule, so a
client could not tell "required" from "too long" or "negative". The Garage
forms (#88) need the same mapping for bicycles, gadgets and maintenance
cycles.

## Options Considered

### Option 1: Field, stable rule id and limit extensions; the client translates

- Pros: One language-neutral contract. The client owns every user-visible
  text in its i18n files. Rule ids can be asserted in tests. Limits
  (`maxLength`) reach the message without the client duplicating
  configuration.
- Cons: Rule ids become public API that must not be renamed. Every new
  rule needs a translation key in the client.

### Option 2: Localized server messages (`Accept-Language`)

- Pros: The client shows `message` as it is; no mapping table.
- Cons: A second translation source next to i18next. The language has to
  travel with every request. The user-visible text lives in two codebases
  and drifts.

### Option 3: A distinct error code per rule (`PRICE_NEGATIVE` as `extensions.code`)

- Pros: No second level below `code`.
- Cons: Breaks the existing "`VALIDATION_ERROR` lists every invalid value at
  once" contract, and clients would need to know every code to recognise a
  validation failure.

## Decision

**Chosen**: Option 1 — field, stable rule id and limit extensions.

Every input validation error keeps `extensions.code = VALIDATION_ERROR`. It
names the camelCase input field in `extensions.field`. For every rule other
than "required" it carries a stable SCREAMING_SNAKE `extensions.rule`, and
sends its limit as a further extension (for example `maxLength`). The
English `message` is a diagnostic and is never shown. This is the shape
Settings and Admin users already use. The client keeps every user-visible
text in its i18n files, and the backend stays the single authority for the
rules.

## Consequences

### Positive

- The Garage forms can show every server rule under its field in German and
  English, with no English text in the UI.
- Tests assert rule ids against the same constants the validators use.

### Negative / Trade-offs

- A published rule id is frozen. Renaming it silently degrades a client to
  its fallback text ("required").
- Link resolution errors ("not found" for a missing or foreign linked id)
  carry no field. A client shows them as a general error.
- Activities, merges, Body-Stats, Events and Tags still use the older shape
  until their forms map server errors.

## Implementation Notes

- Build validation errors only through `ValidationErrors`
  (`src/backend/Athlify.Api/Domain/Common/ValidationErrors.cs`). Use
  `Text(...)` for text, which adds `TOO_LONG` + `maxLength`, and
  `AddIf(condition, message, field, rule)` for other rules.
- Keep rule ids as public constants on the validator that raises them, for
  example `EquipmentValidation.PriceTooLargeRule` or
  `MaintenanceCycleValidation.IntervalRequiredRule`.
- Field names are the camelCase GraphQL input field names.
- Share a limit between the EF configuration and the validator through one
  constant, and derive dependent values from it: `EquipmentValidation.MaxPrice`
  is computed from `PricePrecision` and `PriceScale`.
- The rule ids and their fields are listed in
  [`api-design.md`](../../concept/api-design.md).
