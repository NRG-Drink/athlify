# Athlify help site

The public help wiki for people who **use** Athlify, built with
[Starlight](https://starlight.astro.build/) and published to
<https://nrg-drink.github.io/athlify/>. It is written in English.

[`docs/`](../docs/README.md) is something else: the documentation for the people
who build and run Athlify. Keep user help here and technical documentation
there.

## Commands

Needs Node.js 24 LTS with npm. Run in `help/`:

```bash
npm install
npm run dev       # development server on http://localhost:4321/athlify/
npm run build     # static site in dist/, fails on a broken internal link
npm run preview   # serves the build
```

The search works in the build and preview only, not in the development server.

## Writing pages

- Pages are Markdown or MDX files in `src/content/docs/`. Every folder there is
  one sidebar section, configured in `astro.config.mjs`.
- Write internal links with the base path, for example
  `/athlify/getting-started/`. The build rejects other forms.
- Screenshots belong in `src/assets/screenshots/`.
- Use the terms of the [glossary](../docs/GLOSSARY.md).
- The colours in `src/styles/theme.css` are copied from the app's
  [palette](../src/frontend/athlify/src/theme/palette.ts).

## Adding a language

English is the root locale, so its URLs have no language prefix. To add German:

1. Add `de: { label: 'Deutsch', lang: 'de' }` to `locales` in `astro.config.mjs`.
2. Put the German pages in `src/content/docs/de/`, with the same file names.
   Pages that are not translated yet show the English text.

Sidebar section labels are translated with a `translations` entry per section.

## Deployment

The site describes the released app, so it is published together with the app
from `main`:

- [`ci-cd.help-test.yml`](../.github/workflows/ci-cd.help-test.yml) builds it on
  every pull request that changes `help/`.
- [`ci-cd.help-publish.yml`](../.github/workflows/ci-cd.help-publish.yml) builds
  and deploys it. [`ci-cd.publish.yml`](../.github/workflows/ci-cd.publish.yml)
  calls it after the tests passed and the container image is published.

A change to `help/` alone does not start a release. To publish it, merge it into
`main` and start `ci-cd.help-publish` by hand from `main`. This does not run the
app's tests.

Once per repository:

- Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**.
- Under **Settings → Environments → github-pages**, allow deployments from
  `main` only.

For a custom domain, change `site` and `base` in `astro.config.mjs` and the
internal links that start with `/athlify/`.
