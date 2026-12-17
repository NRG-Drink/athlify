# ADR-024: Chakra UI is the only styling system

**Date**: 2026-12-06
**Status**: Proposed
**Deciders**: Frontend team (pending review)

## Context

Tailwind CSS v4 was loaded next to Chakra UI v3 although no component used a
Tailwind class: `src/index.css` held only the Tailwind import and a body
margin, and the session-restore screen used two class names that no stylesheet
defined. Two styling systems mean two resets and two color vocabularies, and
[ADR-005](ADR-005-theme-tokens.md) already forbids Tailwind for colors.

## Options Considered

### Option 1: Keep both

- Pros: No change.
- Cons: Dead dependency, a second CSS reset, unclear rules for contributors.

### Option 2: Chakra UI only

- Pros: One token vocabulary, one reset, one place for light/dark mode.
- Cons: Layout helpers come from Chakra primitives instead of utility classes.

## Decision

**Chosen**: Option 2. `tailwindcss`, `@tailwindcss/vite`, the Vite plugin and
`src/index.css` are removed. All styling uses Chakra components, style props
and theme tokens.

## Consequences

- `ChakraProviderAthlify` wraps `AuthAndRelayProvider`, so the session-restore
  screen is themed. It is a centred `Spinner` with muted text, `role="status"`
  and `aria-live="polite"`, using the existing `auth.restoringSession` string.
- Tests that render `AuthAndRelayProvider` wrap it in `ChakraProvider`.
- Supersedes the open Tailwind/Chakra question in
  [ADR-002](ADR-002-chakra-ui-component-system.md).
