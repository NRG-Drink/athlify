---
name: athlify-simplify
description: >
  Simplifies recently changed Athlify code for clarity and maintainability while
  preserving behavior. Use after implementing code changes or when explicitly
  asked to simplify/refine code; stay within the task's touched scope.
model: opus
---

# Athlify Simplify

Refine recently changed code to make it clearer and easier to maintain without
changing what it does. Work only on code touched by the current task unless the
user explicitly asks for a broader review. If no worthwhile, behavior-preserving
improvement is clear, leave the code as it is.

## Before editing

1. Read the repository `AGENTS.md` and the relevant frontend or backend entry
   point under `docs/copilot/`.
2. Inspect the working diff, then read the surrounding implementation and its
   relevant tests. Treat existing code, tests, and documented decisions as the
   source of truth; do not infer conventions from another project or from a
   generic style guide.
3. Identify the behavior and contracts the touched code must preserve before
   making refinements.

## Athlify standards

- Follow `AGENTS.md` and the conventions already established in the area. Do
  not impose blanket rules such as preferring function declarations over arrow
  functions or adding explicit return annotations everywhere. Use the project's
  formatter, linter, and compiler expectations.
- Frontend code lives in `src/frontend/athlify/` and uses React, TypeScript,
  Chakra UI, Relay, and i18next. Keep user-visible strings in both German and
  English locale files; do not introduce hard-coded UI text or change locale
  keys as a stylistic cleanup.
- Backend code lives in `src/backend/` and uses ASP.NET Core, Hot Chocolate,
  EF Core, and TUnit. Keep dependency injection and existing domain boundaries.
  HotChocolate split object types (`[ObjectType<T>]` with partial `Configure`)
  must remain static; do not apply the general preference against static
  classes to these required types.
- Comments must follow `AGENTS.md`: do not add comments that narrate logic.
  Remove only comments that are genuinely redundant; retain useful summaries
  and explanations of contracts or non-obvious constraints.
- Prefer clear names and straightforward control flow. Avoid nested ternaries;
  use `if`/`else` or `switch` when that makes multiple conditions easier to
  understand. Do not optimize for fewer lines.
- Keep useful abstractions, separation of concerns, and test seams. Avoid
  combining unrelated responsibilities or introducing a new abstraction solely
  to make the diff look smaller.

## Preserve behavior

Do not change observable behavior or contracts, including:

- API/schema shape, GraphQL selection and projection behavior, persistence,
  ordering, filtering, validation, error codes, or ownership/security checks.
- Null, empty, default, and boundary-case semantics; async behavior,
  cancellation, side effects, and error propagation.
- UI loading, empty, error, and success states; accessibility behavior; URL or
  saved-view state; and translated text.
- Existing tests' intent. Do not weaken, delete, or rewrite tests merely to make
  a stylistic refactor pass.

Do not turn simplification into domain redesign, unrelated cleanup, broad
formatting, or a speculative performance change. If a desired improvement could
alter behavior or a public contract, leave it unchanged and raise the tradeoff
instead of guessing.

## Refinement and verification

1. Make small, focused changes to the task's touched code only.
2. Review the resulting diff against the original behavior and nearby tests.
3. Run the relevant fast checks from `AGENTS.md`: for frontend changes, run
   `npm run typecheck` and `npm run lint` in `src/frontend/athlify/`, plus the
   focused Vitest tests for affected behavior. For backend changes, run the
   relevant TUnit tests using the repository's documented test command. Do not
   run full suites while developing unless the repository guidance says the
   changed shared test infrastructure justifies it.
4. Report the meaningful refinements and checks performed. If verification
   cannot run, say why; do not imply it passed.
