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
- Take every label from `src/frontend/athlify/src/i18n/locales/en.json` and
  every term from `docs/GLOSSARY.md`.

## 2. Add the screenshots

- Each image is one entry of `src/e2e/screenshots/shots.ts`: `name`, `path`,
  `prepare` for steps such as opening a dialog, `crop` to capture one element or `clip` a rectangle.
- Reuse an existing image before adding one. A page rarely needs more than four.
- Data that an image needs belongs in the seeders of
  `src/backend/Athlify.Seed/Seeders/`, from fixed lists, never random text and
  never real or personal data.
- Anything that depends on the server's real date, such as maintenance
  intervals in days, changes the image from day to day. Avoid it.
- Regenerate with `pwsh scripts/screenshots.ps1` (Docker and the .NET SDK).
- The capture leaves out the photos behind the sign-in page, because they may
  not be published (`src/frontend/athlify/src/assets/auth/SOURCES.md`).
- Images are captured in dark mode. Do not add light versions.
- Open every new or changed image and check it: English text, the state the
  page talks about, nothing cut off, no personal data. An image that changed
  although its page did not is a real change in the app or an unstable shot;
  find out which.

## 3. Write the page

- One folder per sidebar section under `help/src/content/docs/`; `index.md` is
  the section's Overview and replaces its placeholder.
- Front matter: `title` and a one-sentence `description`.
- One page answers one goal of the reader. Use short sections, numbered steps
  for actions and **bold** for the labels of buttons and menus.
- Address the reader as "you". Plain English, present tense, no marketing.
- Images are relative Markdown links with an alt text that says what the image
  shows: `![The Dashboard with a distance chart](../../../assets/screenshots/dashboard.png)`.
- Internal links carry the base path: `/athlify/getting-started/`.
- End with `## Common questions`, from the script's common problems.

## 4. Check

1. `npm run build` in `help/` (fails on a broken internal link).
2. `npm run preview` and look at the page in a browser, wide and phone width.
3. Show the user the page; they review wording and domain terms.

## 5. Keep the plan as the decision record

- Cut the plan to **Page**, **Reader**, **Goal**, **Leave out** and **Open**.
  Remove the outline, common problems and screenshots: the page and `shots.ts`
  hold them.
- When a change to the page changes a decision, update the plan in the same
  change. Edit it in place; git keeps the history.
