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

Structure, page types and the content of each page are decided in the
[help wiki playbook](../docs/help-wiki/PLAYBOOK.md), voice, page types and
screenshots in the [style guide](../docs/help-wiki/STYLE-GUIDE.md).

- Pages are Markdown or MDX files in `src/content/docs/`. Every folder there is
  one sidebar section or group, configured in `astro.config.mjs`, and appears
  with its first page. A moved page gets an entry in `moved` there, which
  redirects its old address.
- Button names and column lists come from the app's texts
  ([`en.json`](../src/frontend/athlify/src/i18n/locales/en.json)), in MDX pages:

  ```mdx
  import Ui from '../../../components/Ui.astro'
  import ColumnReference from '../../../components/ColumnReference.astro'

  Select <Ui k="events.add.open" />, or <Ui k="activities.merge.action" values={{ count: 2 }} />.

  <ColumnReference area="events" />
  ```

  The build fails when the app no longer has a text.- Text that several pages carry is an MDX file in `src/partials/`, without
  headings.
- The compose files in `public/` are what people download to host Athlify.
  `<ServerFile name="docker-compose.yaml" />` shows one on a page. Try a change with
  the official image before you publish it.
- Write internal links with the base path, for example
  `/athlify/getting-started/`. The build rejects other forms.
- Screenshots are generated, see [Screenshots](#screenshots).
- Use the terms of the [glossary](../docs/GLOSSARY.md).
- The colours in `src/styles/theme.css` are copied from the app's
  [palette](../src/frontend/athlify/src/theme/palette.ts).

## Creating and updating pages

Two skills for AI agents do the work:
[`help-plan`](../.agents/skills/help-plan/SKILL.md) decides what a page says,
[`help-page`](../.agents/skills/help-page/SKILL.md) builds it. To run one, ask
your agent to follow the linked file and name the topic.

### A new page or a new topic

1. **You:** run `help-plan` with the topic.
2. **Agent:** reads the app's code and concept docs and asks what they cannot
   tell, such as who reads the page and what goes wrong in practice.
3. **Agent:** writes a short script to [`plans/`](plans/): reader, goal,
   outline, common problems, screenshots and what to leave out.
4. **You:** correct the script until you approve it.
5. **You:** run `help-page`.
6. **Agent:** adds missing screenshots and sample data, runs the
   [screenshot command](#screenshots), looks at the images, writes the page and
   builds the site. It then cuts the script down to the decisions.
7. **You:** review wording and terms in the preview, then ask for a commit and a
   pull request.

### A correction

Tell the agent what is wrong. It reads the page's plan, edits the page and
builds the site; no new script is needed. A new topic on an existing page is not
a correction and starts with `help-plan`.

### Page plans

A file in [`plans/`](plans/) is the decision record of one page: reader, goal,
what was left out on purpose and open questions. It does not repeat the page and
is not published. Page and plan change together. When you ask for something the
plan rules out, the agent says so before changing both.

### The app's look changed

1. Run the [screenshot command](#screenshots).
2. Check with `git status` which images changed and look at them.
3. Ask for a correction where the text no longer matches.

Nothing runs this automatically, so a renamed button can also break a screenshot
step. The command then fails at that image; fix its entry in
[`shots.ts`](../src/e2e/screenshots/shots.ts).

## Screenshots

One command regenerates every image in `src/assets/screenshots/`. Run it in the
repository root, with Docker running, the .NET SDK and PowerShell 7:

```bash
pwsh scripts/screenshots.ps1                   # every image
pwsh scripts/screenshots.ps1 dashboard garage  # only these
```

The images are not taken by hand. The command drives a real browser with
[Playwright](https://playwright.dev/) through the running app:

1. It builds the app and starts a throwaway stack with an empty database. Your
   own stack and data are not touched.
2. It creates the administrator and the demo user.
3. It seeds the `help` profile of the [sample data](../docs/SEEDING.md#help-site-data) with a
   fixed seed and date. Every image and example uses this one data set.
4. It uploads drawn pictures of the bicycles and gadgets.
5. It signs in as the demo user and takes one image for each entry of
   [`shots.ts`](../src/e2e/screenshots/shots.ts): open the page, run the entry's
   steps, capture the window or a part of it.
6. It removes the stack.

The window is 1440x900, the app is in English and dark mode, and the browser's
clock is set to the demo date. The photos behind the sign-in page are replaced
by a plain colour. Most unchanged screens give byte-identical files. Images with
a table can differ invisibly in the dotted line under the column headers; discard
such a change with `git restore`.

Every image on a page gets a thin frame and opens larger when a reader selects it
([`starlight-image-zoom`](https://github.com/HiDeoo/starlight-image-zoom)). To show a
single card of the app, use `crop` with the card itself, so that its own border is
not a second frame inside the first.

An entry is all a new image needs:

```ts
{ name: 'dashboard', path: '/dashboard', prepare: collapseFilters },
```

`prepare` holds the steps before the capture, `crop` picks one element and
`clip` a rectangle. `viewport: phone` takes the image at phone size, and
`account: administrator` signs in as the administrator, and `signedOut` shows a
first visit. The demo account and demo date are in
[`demo.ts`](../src/e2e/screenshots/demo.ts), the drawn pictures in
[`pictures.ts`](../src/e2e/screenshots/pictures.ts).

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
  every pull request that changes `help/` or the app's texts.
- [`ci-cd.help-publish.yml`](../.github/workflows/ci-cd.help-publish.yml) builds
  and deploys it on every push to `main` that changes `help/` or the app's
  texts. It can also be started by hand from `main`.

The site does not wait for the app release. If the release fails, the site can
describe features that no image contains until the release is fixed.

Once per repository:

- Set **Settings → Pages → Build and deployment → Source** to **GitHub Actions**.
- Under **Settings → Environments → github-pages**, allow deployments from
  `main` only.

For a custom domain, change `site` and `base` in `astro.config.mjs` and the
internal links that start with `/athlify/`.
