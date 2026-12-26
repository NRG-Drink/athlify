# Contributing to Athlify

Athlify is a private, two-person student project hosted on GitHub. This guide
describes the working agreements observed in the repository. The binding
rules for documentation and AI-assisted work are in [`AGENTS.md`](../AGENTS.md).

## Branches and pull requests

- `develop` is the default and integration branch. `main` is only used to
  publish releases: the container image and the help site.
- Create a branch from `develop` for every change and open a pull request
  back into `develop`. The other team member reviews it.
- Branch prefixes used so far: `feature/<topic>` or `feat/<topic>` for
  features, `poc/<topic>` for throw-away experiments, and author-prefixed
  variants such as `me_feat/<topic>`. The team has not settled on one
  convention yet.
- How `develop` is promoted to `main` has not been defined yet.

## Commit messages

Use a short conventional prefix followed by an imperative summary, as in the
existing history: `feat:`, `chore:`, `test:`, `deps:`, `docs:`.

## Local checks

The frontend is a standalone npm package: run `npm install` in
`src/frontend/athlify/`. There is no `package.json` in the repository root.
The project uses no git hooks, so run the checks yourself before committing:

```bash
cd src/frontend/athlify
npm test              # frontend tests (Vitest), full suite
npm run test:changed  # only tests affected by uncommitted changes
npm run typecheck
npm run lint
npm run build
cd ../../..
dotnet run --project src/backend/Athlify.Api.Tests   # backend tests (TUnit; no PostgreSQL server required)
dotnet run --project src/backend/Athlify.Seed.Tests  # tests of the seed tool
dotnet format src/backend/Athlify.slnx               # apply src/backend/.editorconfig
scripts/test-e2e.sh   # end-to-end journeys; needs only Bash and Docker with Compose
bash scripts/count-lines.sh                          # lines of code and docs in tracked files
```

The C# code style is defined in `src/backend/.editorconfig`; the rules that
an editorconfig cannot express (comments, one type per file, no static helper
classes) are in the "Code conventions" section of [`AGENTS.md`](../AGENTS.md).

The end-to-end script starts a throwaway Compose stack with an empty database,
apart from your own stack and `.env`, and writes reports and traces to
`artifacts/e2e/`. Arguments go to `playwright test`. The specs are in
`src/e2e/`; keep the `@playwright/test` version and the image tag in
`src/e2e/Dockerfile` equal. See
[ADR-029](copilot/adr/ADR-029-playwright-end-to-end-tests.md).

## Documentation

- Keep the [functional concept](concept/CONCEPT.md), the technical concept
  documents, the [Copilot documentation](copilot/README.md) and the
  [glossary](GLOSSARY.md) consistent with every change.
- Record difficult-to-reverse decisions as ADRs. Numbers form one sequence
  across the [shared](copilot/adr/README.md),
  [frontend](copilot/frontend/adr/README.md) and
  [backend](copilot/backend/adr/README.md) ADR directories.
- Record verified, durable findings in the frontend or backend
  `LEARNINGS.md`.
- Documentation is English-only. The UI is German and English. Code and
  identifiers are English.
- Help for users of the app belongs in the [help site](../help/README.md), not
  in `docs/`.
- For documentation changes, run `git diff --check` and check that changed
  relative links resolve.
- Link every new file under `docs/` from the [root README](../README.md)
  and the [documentation hub](README.md).
