---
name: help-page
description: >
  Build or update a page of the public help site in help/ from an approved
  script, with text and generated screenshots. Use when asked to write or update
  a help page or wiki page, or to add or refresh help screenshots. Use help-plan
  first to decide what a new page says.
---

# Write a help page

The help site is for people who **use** Athlify. `docs/` is for the people who
build and run it; do not copy technical detail from there into the help.

Structure, page types and sharing rules are in
[`docs/help-wiki/PLAYBOOK.md`](../../../docs/help-wiki/PLAYBOOK.md). Read
chapters 5, 6 and 8 before writing.

## 1. Start from the plan

- Before any change to a page, corrections included, read its plan in
  `help/plans/<section>-<page>.md`.
- When a request goes against the plan, such as adding what was left out on
  purpose, tell the user what was decided and why. Change the plan if they
  confirm.
- A new page or a new topic needs an approved script in `help/plans/`. Without
  one, use the `help-plan` skill first.
- Write what the script says: its outline, problems and screenshots. Add no
  topics of your own. When the app differs from the script, tell the user.
- Corrections and screenshot refreshes need no new script.
- Take every term from `docs/GLOSSARY.md` and every label from the app, see
  [step 3](#3-write-the-page).

## 2. Add the screenshots

- Each image is one entry of `src/e2e/screenshots/shots.ts`: `name`, `path`,
  `prepare` for steps such as opening a dialog, `crop` to capture one element or `clip` a rectangle.
  `viewport: phone` takes the image at phone size and `account: administrator`
  signs in as the administrator, and `signedOut` shows a first visit.
- The build fails while an image is missing, so add the images before step 4.
- Reuse an existing image before adding one. A page rarely needs more than four.
- Every image shows the `help` profile of the seed tool
  (`src/backend/Athlify.Seed/Seeders/Help/`). Extend that profile when an image
  needs other data; do not add a data set for one page. Use fixed lists, never
  random text and never real or personal data. `HelpProfileTests` checks the numbers
  that pages quote.
- Anything that depends on the server's real date, such as maintenance
  intervals in days, changes the image from day to day. Avoid it.
- Regenerate with `pwsh scripts/screenshots.ps1` (Docker and the .NET SDK), or
  single images with their names as arguments.
- The capture leaves out the photos behind the sign-in page, because they may
  not be published (`src/frontend/athlify/src/assets/auth/SOURCES.md`).
- Images are captured in dark mode. Do not add light versions.
- Open every new or changed image and check it: English text, the state the
  page talks about (compare it with the sentences around it), nothing cut off, no personal data. An image that changed
  although its page did not is a real change in the app or an unstable shot;
  find out which.

## 3. Write the page

- One folder per sidebar section under `help/src/content/docs/`; `index.md` is
  the section's Overview and replaces its placeholder.
- Front matter: `title` and a one-sentence `description`. A page for
  administrators only also gets `sidebar: { badge: Administrator }`.
- Follow the skeleton of the page's type in chapter 5 of the playbook and stay
  inside its budget.
- State every surprise of the plan where it matters, never inside `<details>`.
  A warning about losing data stands before the step.
- One page answers one goal of the reader. Use short sections, numbered steps
  for actions and the label component for buttons and menus.
- **Labels** come from the app: `<Ui k="activities.add.open" />` prints the text of
  that key in `src/frontend/athlify/src/i18n/locales/en.json` in bold. Give
  placeholders a value: `<Ui k="activities.merge.action" values={{ count: 2 }} />`.
  The build stops at an unknown key. Do not type a label by hand.
  `germanFirst` puts the German label in front, for steps taken before the reader
  could change the language.
- **Column lists** come from the app too: `<ColumnReference area="events" />`, with
  `activities`, `bodyStats`, `events` or `dashboard`.
- **Commands:** every code block names its language, which readers see in its header:
  `shell` for a command that works in Bash and PowerShell, `bash`, `powershell`,
  `yaml`, `dotenv`. A new language gets its name in `help/ec.config.mjs`. When the two
  shells need different commands, use `<ShellTabs>` as in `help/src/content/docs/host/index.mdx`.
- A page that uses a component is an `.mdx` file and imports it from
  `src/components/`. Rename an existing `.md` page; its address stays the same.
- **Shared topics:** do not explain what has its home on another page. Link to it
  and say only what is different here. Text that several pages must carry is an
  MDX file in `help/src/partials/`, at most five sentences and without headings.
  Look there first: `new-row.mdx` says that an add button saves at once.
- Link only to pages that are written. Note a missing link under **Open** in the
  plan.
- Address the reader as "you". Plain English, present tense, no marketing.
- Images are relative Markdown links with an alt text that says what the image
  shows: `![The Dashboard with a distance chart](../../../assets/screenshots/dashboard.png)`.
- Internal links carry the base path: `/athlify/getting-started/`.
- Task and explanation pages end with `## Common questions`, from the script's
  common problems. Overview and reference pages have none.

## 4. Check

1. `npm run build` in `help/` (fails on a broken internal link or an unknown app
   text).
2. `npm run preview` and look at the page in a browser, wide and phone width.
3. Show the user the page; they review wording and domain terms.

## 5. Keep the plan as the decision record

- Cut the plan to **Page**, **Type**, **Reader**, **Goal**, **Shared topics**,
  **Leave out** and **Open**. Remove the outline, surprises, common problems and
  screenshots: the page and `shots.ts` hold them.
- When a change to the page changes a decision, update the plan in the same
  change. Edit it in place; git keeps the history.
