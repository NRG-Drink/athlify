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
- Screenshots are generated, see [Screenshots](#screenshots).
- Use the terms of the [glossary](../docs/GLOSSARY.md).
- The colours in `src/styles/theme.css` are copied from the app's
  [palette](../src/frontend/athlify/src/theme/palette.ts).

A page is made in two steps, each with a skill for AI agents:

1. [`help-plan`](../.agents/skills/help-plan/SKILL.md) works out a short script
   in [`plans/`](plans/): reader, goal, outline and screenshots. Review it
   before anything is written. The scripts are not published.
2. [`help-page`](../.agents/skills/help-page/SKILL.md) builds the page from the
   approved script.

## Screenshots

One command regenerates every image in `src/assets/screenshots/`. Run it in the
repository root, with Docker running, the .NET SDK and PowerShell 7:

```bash
pwsh scripts/screenshots.ps1
```

It builds the app, starts a throwaway stack with an empty database, creates the
demo account, seeds [sample data](../docs/SEEDING.md) and captures the images
with Playwright, in the app's dark mode. Your own stack and data are not touched. Unchanged screens give
byte-identical files, so `git status` shows what changed in the app.

To add an image, add an entry to
[`shots.ts`](../src/e2e/screenshots/shots.ts) and run the command. The demo
account and demo date are in
[`demo.ts`](../src/e2e/screenshots/demo.ts), the drawn pictures of the bicycles
and gadgets in [`pictures.ts`](../src/e2e/screenshots/pictures.ts).

Maintenance intervals in days are measured against the server's real date, so
the demo data uses distance intervals only.

## Adding a language

English is the root locale, so its URLs have no language prefix. To add German:

1. Add `de: { label: 'Deutsch', lang: 'de' }` to `locales` in `astro.config.mjs`.
2. Put the German pages in `src/content/docs/de/`, with the same file names.
   Pages that are not translated yet show the English text.

Sidebar section labels are translated with a `translations` entry per section.

## Deployment

The site describes the released app, so it is published from `main`:

- [`ci-cd.help-test.yml`](../.github/workflows/ci-cd.help-test.yml) builds it on
  every pull request that changes `help/`.
- [`ci-cd.help-publish.yml`](../.github/workflows/ci-cd.help-publish.yml) builds
  and deploys it on every push to `main` that changes `help/`. It can also be
  started by hand from `main`.

The site does not wait for the app release. If the release fails, the site can
describe features that no image contains until the release is fixed.

Once per repository:

- Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**.
- Under **Settings → Environments → github-pages**, allow deployments from
  `main` only.

For a custom domain, change `site` and `base` in `astro.config.mjs` and the
internal links that start with `/athlify/`.
