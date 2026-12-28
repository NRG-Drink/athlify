---
name: help-plan
description: >
  Work out what a help page should say before it is written: the reader, their
  goal, the steps, the problems and the screenshots. Use when asked to plan,
  outline or script a help page or wiki page, or before writing a new page or
  adding a topic to one. The help-page skill then builds it.
---

# Plan a help page

The result is a short script in `help/plans/` that the user approves. Do not
write the page, take screenshots or change `shots.ts`.

When the page already has a plan, read it first: it records what was decided for
that page, such as what was left out on purpose. Extend that file.

## 1. Read the playbook

[`docs/help-wiki/PLAYBOOK.md`](../../../docs/help-wiki/PLAYBOOK.md) decides what
goes where, and the [style guide](../../../docs/help-wiki/STYLE-GUIDE.md) how a
page reads. Take from them:

- where the topic goes, by the playbook's four questions;
- the page's row in the page inventory: its type, what it covers and its
  **surprises**. A page without a row needs one first; propose it to the user;
- the skeleton and length of its type;
- the shared controls and rules that have their own page. Plan a link to them,
  not a second explanation;
- the reason the reader opens the page.

## 2. Find out what the reader meets

- Walk the feature as a first-time user would: routes, components, empty states
  and error messages in `src/frontend/athlify/src/`, and `docs/concept/`.
- Note where the app is surprising or unclear. These are what a page is for.
- Check each surprise of the playbook against the code; the app may have changed.
  Correct the playbook when it has.
- Note what you could not confirm from the code.

## 3. Ask what the code cannot tell

Ask the user, at most four questions at a time, each with your recommendation:
what the reader wants to get done, what goes wrong in practice and what belongs
elsewhere. Do not ask what the code answers. Without an answer,
list the point under **Open** instead of guessing.

## 4. Write the script

`help/plans/<section>-<page>.md`, mirroring the page's path, at most one screen:

```markdown
# <page title>

- **Page:** `help/src/content/docs/<section>/<page>.md`
- **Type:** overview, one-page view, task, explanation, reference or help
- **Reader:** the situation from the playbook, and what they already have or know
- **Goal:** what they can do after reading

## Outline
1. <heading>: the facts or steps, one line each

## Surprises
- <what the app does that the reader does not expect, especially losing data>

## Shared topics
- <topic>: <the page that explains it>, and what is different here

## Common problems
- <what goes wrong>: <what to do>

## Screenshots
- `<name>`: what it shows, and why words are not enough

## Also changes
- <page that names a limit or lists functions>: <what to update>

## Leave out
- <topic>: why, or where it belongs instead

## Open
- <question nobody has answered yet>
```

- One page, one goal. Split it when the outline serves two.
- Every step must be something the app really does.
- A screenshot needs a reason: the reader has to find or recognise something.

## 5. Stop

Show the user the script and wait. Change it until they approve it, then
suggest the `help-page` skill.

The plan stays in the repository as the page's decision record. `help-page`
removes the outline, surprises, common problems and screenshots once the page holds them.
