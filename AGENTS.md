# AGENTS.md

Guidance for AI coding agents (and humans) working in this repository.
See README.md for full end-user/operator documentation — this file focuses
on what an agent needs to know to make correct, safe changes quickly.

## Commits and pull requests

Do not add AI attribution. Commits must not contain `Co-Authored-By`
trailers for AI tools (Claude, GitHub Copilot or any other assistant), and
pull request titles and descriptions must not contain "Generated with …"
footers or other AI credits. This applies to every agent and skill and
overrides any default attribution a tool suggests.

## Code conventions

The backend formatting and code-style settings are in
`src/backend/.editorconfig`. Visual Studio and Rider show them as hints; the
build does not enforce them. Format changed C# files with
`dotnet format src/backend/Athlify.slnx` before committing.

Write a code comment only when the thing it describes is not logic: a type,
a property or field, an enum member, a constant, a configuration option or a
command to run. Keep it to one short line (`/// <summary>…</summary>` or
`//`), not a prose paragraph, and drop it when the name already says it. Do
not comment logic (methods, constructors, branches, queries, rules or
lambdas): name the code so it reads on its own, and remove comments that
restate what the code does. A non-obvious value belongs in a named constant
or option with a one-line comment, not in a comment next to the call.

Avoid static classes. Use one only for an extension method container, which
C# requires to be static. Everything else (resolvers, services, validators,
helpers, nodes, test helpers) is an instance class, and classes with
dependencies receive them through dependency injection. HotChocolate split
object type classes (`[ObjectType<T>]` with a partial `Configure` method)
must be static; HotChocolate reports HC0081 otherwise.

Do not add an interface for a service with one implementation. Inject the
`sealed` class itself. Add an interface only for an external system or I/O
boundary, for several runtime implementations, for a test that must replace
the service and has no other seam, or for a contract between projects
(details in `docs/copilot/backend/CODE-STRUCTURE.md`).

In REST endpoint handlers, mark every parameter with its source:
`[FromRoute]`, `[FromQuery]`, `[FromBody]` or `[FromServices]`
(`HttpContext`, `HttpRequest` and `CancellationToken` need none). GraphQL
resolvers use no binding attributes, and Hot Chocolate's `[Service]` is never
used in REST handlers.

In C#, put each type (class, record, struct, enum, interface) in its own
file, named after the type. This also applies to test projects, including
factories and helpers. A nested private class stays inside its owner.

Seal every concrete class and record that no other class derives from,
including inputs, options and entities. Name every method that returns a
`Task` or `ValueTask` with the `Async` suffix; GraphQL resolvers are the
exception, because they are named after their field.
Give every backend test class two categories: `[Category("#Unit")]`,
`[Category("#Internal")]` or `[Category("#External")]` for what it needs, and its
area (`Auth`, `Wahoo`, `Platform`, `Seed` or `Domain`), as described in
`docs/copilot/backend/TESTING.md`. CI skips `#External`.
`Athlify.Api.Tests/ConventionTests.cs` checks these rules, the static class
rule, one type per file and that namespaces follow the folders, so a broken
convention fails the test run in CI.

Each backend area under `src/backend/Athlify.Api/Domain/<Area>/` uses the
same file names, as far as the area needs them: `<X>Query`, `<X>Mutation`,
`<X>Node`, `<X>Crud`, `<X>Input`, `<X>Validation`, `<X>ObjectType`,
`<X>DataLoader`, `<X>Endpoints` (REST), `<X>Log` (`[LoggerMessage]` log lines)
and `<X>ServiceExtensions` (DI registration). `docs/copilot/backend/CODE-STRUCTURE.md` explains each suffix
and the folder layout. `Program.cs` only calls these `Add…`, `Use…` and `Map…`
extension methods.

Options are read one way: an options class with
`public const string SectionName`, registered with
`AddOptions<T>().BindConfiguration(T.SectionName)` (plus validation where it
has rules) and consumed through `IOptions<T>`. Do not read configuration
values with `GetValue` or `GetSection` in services.

In C#, when an expression-bodied member (`=>`) needs a line break, break before
the arrow: `=>` starts the next line and does not end the declaring line. A
member that fits on one line stays on one line.

```csharp
// Good
public string GetIpAddress(HttpContext? httpContext)
    => httpContext?.Connection.RemoteIpAddress?.ToString() ?? Unknown;

// Bad
public string GetIpAddress(HttpContext? httpContext) =>
    httpContext?.Connection.RemoteIpAddress?.ToString() ?? Unknown;
```

## Running tests

The full frontend suite takes about three minutes (it took six with
the old four-worker setting), the backend suite under one minute including the
build. Do not run the full suites while developing:

- Run only the tests for the area you changed: `npx vitest run <path or name>`
  in `src/frontend/athlify/`, or `npm run test:changed` for the tests affected
  by uncommitted changes (`npx vitest run --changed origin/develop` for the
  whole branch).
- `pwsh scripts/test-changed.ps1` runs the changed-only frontend tests and the
  backend tests in parallel, depending on which side changed.
- Run `npm run typecheck` and `npm run lint` first: they are faster and catch
  most breakage.
- For the backend, filter by category: `--treenode-filter "/*/*/*/*[Category=Wahoo]"`
  after `dotnet run --project src/backend/Athlify.Api.Tests --` runs one area,
  `[Category=#Unit]` only the in-memory tests.
- Run each full suite once, at the end of a task. CI runs it on every push.
- A change to `vite.config.ts`, `vitest.config.ts`, `setup.ts` or a shared
  test utility affects every test, so a full run is justified there.

## Documentation / README

When asked to update README.md, follow the section structure/style of the
Sumonta056/Readme-Template
(title + badges → Overview & Features → Tech Stack & Sources → Getting
Started & Installation → Usage → Contributing → Issues → License), adapted
for this project (it's a public GitHub-hosted repo with no OSS license —
don't add fake GitHub/MIT boilerplate; the "Contributing"/"Issues"/"License"
sections should reflect the real GitHub workflow and proprietary
status). Keep the Table of Contents in sync with the actual headings, and
keep the README itself short — move in-depth explanations (e.g. full config
precedence rules, detailed branching workflow) into docs/ rather than
inlining them.

Longer-form docs (e.g. contribution guidelines, configuration reference)
belong under docs/ — every file added there must be linked from
README.md (Table of Contents plus the relevant section) so it isn't
orphaned. See docs/CONTRIBUTING.md and docs/CONFIGURATION.md for the
current examples.

The configured project documentation root is `docs/copilot/`; documentation
skills must resolve and write through `$DOCS` rather than assuming `docs/`.
For frontend work, read `docs/copilot/frontend/README.md`, and for backend
work read `docs/copilot/backend/README.md`. When a frontend or backend
change introduces, renames or changes the meaning of a user-facing term,
domain concept, UI state, filter, route, API, data-model, integration or
security term, update `docs/GLOSSARY.md` in the same change. Do not change
the glossary for implementation-only changes without new terminology.

Language conventions are fixed across the project: the application UI is
implemented bilingually in German and English. Project documentation under
`docs/` is English-only. Source code, code comments, identifiers, API names,
database names and technical implementation terms are written in English,
unless an external contract requires another spelling. Do not translate code
identifiers into German.

Never hard-code user-visible text in frontend components. Every new or
changed UI string (labels, buttons, titles, placeholders, validation and
error messages, toasts, `aria-label`s, empty states) must go through
i18next (`useTranslation()` / `t('…')`), and the key must be added or
updated in the same change in both `src/frontend/athlify/src/i18n/locales/de.json`
and `en.json`, with the same key structure in both files. Before finishing a
frontend task, check that no component contains untranslated literal UI text
and that `de.json` and `en.json` have identical key sets. Tests run in German
(see `docs/copilot/frontend/LEARNINGS.md`), so assert against the German text.

At the end of every task, actively check whether a durable, verified
repository learning was discovered. If so, update the matching
`docs/copilot/frontend/LEARNINGS.md` or
`docs/copilot/backend/LEARNINGS.md` in the same change without waiting for
the user to request it. Frontend learnings belong in the frontend file,
backend learnings in the backend file, and cross-cutting learnings may be
recorded in both when each context needs the information. Record the
specific rule, why it matters, and the relevant file or command. Do not
record temporary task state, obvious information, guesses, secrets or
personal data. If no durable learning was discovered, leave the files
unchanged.

## Documentation synchronization

Before finishing every task, classify the change as functional, frontend,
backend, technical, documentation-only or conceptual. For any conceptual
change, inspect the complete `docs/` tree and update every affected document
in the same change. At minimum, check:

- `docs/concept/CONCEPT.md` for the functional source of truth;
- `docs/concept/` for shared architecture, data model, API, security,
  activity-management, technology and testing details;
- `docs/copilot/frontend/` for frontend PRD, SAD and learnings;
- `docs/copilot/backend/` for backend PRD, SAD and learnings;
- `docs/GLOSSARY.md` for changed terminology. This existing shared glossary
  remains the terminology source for the concept documents; do not create a
  second glossary under `docs/copilot/`.
- the relevant ADR index and ADR records for architectural decisions;
- `help/` for user-facing behaviour: the matching help page, and its row in
  `docs/help-wiki/PLAYBOOK.md` even when the page is not written yet. Write
  the page as `docs/help-wiki/STYLE-GUIDE.md` describes and add a new function
  to the help page "What Athlify can do";
- links, indexes, user stories, acceptance criteria and open questions that
  may have become inconsistent.

Do not blindly edit every file in `docs/`. Update all affected files, leave
unaffected files unchanged, and explicitly verify that no stale statement,
duplicate requirement or broken relative link remains. A conceptual change
is not complete until the frontend and backend documentation agree with the
functional concept and with each other.

For every technical change, check whether it introduces an architectural
decision. If it is difficult to reverse, constrains future work and had
meaningful alternatives, create or update the appropriate frontend or
backend ADR without waiting for the user to mention ADRs. Never rewrite an
accepted ADR's decision; supersede it with a new ADR when necessary.

For documentation changes, run `git diff --check` and validate all changed
relative Markdown links before finishing.