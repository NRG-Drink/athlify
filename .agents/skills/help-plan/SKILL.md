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

## 1. Find out what the reader meets

- Walk the feature as a first-time user would: routes, components, empty states
  and error messages in `src/frontend/athlify/src/`, and `docs/concept/`.
- Note where the app is surprising or unclear. These are what a page is for.
- Note what you could not confirm from the code.

## 2. Ask what the code cannot tell

Ask the user, at most four questions at a time, each with your recommendation:
who reads the page, what they want to get done, what goes wrong in practice and
what belongs elsewhere. Do not ask what the code answers. Without an answer,
list the point under **Open** instead of guessing.

## 3. Write the script

`help/plans/<section>-<page>.md`, mirroring the page's path, at most one screen:

```markdown
# <page title>

- **Page:** `help/src/content/docs/<section>/<page>.md`
- **Reader:** who, and what they already have or know
- **Goal:** what they can do after reading

## Outline
1. <heading>: the facts or steps, one line each

## Common problems
- <what goes wrong>: <what to do>

## Screenshots
- `<name>`: what it shows, and why words are not enough

## Leave out
- <topic>: why, or where it belongs instead

## Open
- <question nobody has answered yet>
```

- One page, one goal. Split it when the outline serves two.
- Every step must be something the app really does.
- A screenshot needs a reason: the reader has to find or recognise something.

## 4. Stop

Show the user the script and wait. Change it until they approve it, then
suggest the `help-page` skill.

The plan stays in the repository as the page's decision record. `help-page`
removes the outline, common problems and screenshots once the page holds them.
