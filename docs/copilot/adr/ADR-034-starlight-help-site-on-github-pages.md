# ADR-034: The user help is a Starlight site on GitHub Pages

**Date**: 2026-12-20
**Status**: Proposed
**Deciders**: NRG-Drink

## Context

Users cannot discover how the app works, and [`docs/`](../../README.md) is
written for developers. Issue
[#351](https://github.com/NRG-Drink/athlify/issues/351) asks for a public help
wiki with screenshots that the app links to. It starts in English and may get
German later.

## Options Considered

### Option 1: GitHub Wiki

- Pros: No build or hosting to maintain.
- Cons: Lives in a separate repository, is not reviewed with the pull request
  that changes the app, and offers little control over structure, theme or
  languages.

### Option 2: Help pages inside the application

- Pros: Available offline to self-hosted installations and matches the running
  version.
- Cons: Grows the application bundle and image, needs its own navigation and
  search, and is not public.

### Option 3: Static documentation site in the repository (Starlight)

- Pros: Markdown reviewed in the same pull requests; search, dark mode and
  multiple languages built in.
- Cons: A second npm package with its own dependencies.

## Decision

**Chosen**: Option 3, Starlight in the top-level folder `help/`, deployed to
GitHub Pages on every push to `main` that changes it.

Publishing from `develop` was rejected, although issue
[#353](https://github.com/NRG-Drink/athlify/issues/353) proposed it: the site
would describe features that are not released. Publishing as a step of the
application release was rejected too: a change to `help/` alone would need
change detection or a manual start. The application tests run on the pull
request into `main`.

## Consequences

### Positive

- User help changes together with the code and is checked on pull requests.
- A second language needs only a content folder and a configuration entry.

### Negative / Trade-offs

- The site is published independently of the image, so a failed release leaves
  it ahead of the application until the release is fixed.
- The site describes the latest release, which can be newer than a self-hosted
  installation.
- The theme colours are a copy of the app palette.

## Implementation Notes

- `help/` is a standalone npm package, outside the application image. Its only
  dependency on the application are the texts in `src/i18n/locales/`, from which
  it takes labels and column descriptions, so a build needs the whole repository.
- Commands, writing rules and deployment are described in
  [`help/README.md`](../../../help/README.md).
