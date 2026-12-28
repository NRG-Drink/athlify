# Help wiki style guide

How a page of the [user help](../../help/README.md) reads and looks. What goes
where is decided in the [playbook](PLAYBOOK.md). Follow both and a new page
feels like the ones beside it.

## Contents

1. [The spirit](#the-spirit)
2. [Voice](#voice)
3. [Page types](#page-types)
4. [Reading flow](#reading-flow)
5. [Screenshots](#screenshots)
6. [Before you finish](#before-you-finish)

## The spirit

The help invites the reader to use Athlify. It starts from what they **want**,
shows what it **looks like**, and lets them **go deeper** when they choose.

- **Wishes before features.** A heading says "Know how far it has gone", not
  "Distance fields".
- **Tease, then explain.** Overview pages name what is possible in one line each
  and link to the page that explains it. They hold no steps.
- **Honest about limits.** Where a reader would expect something Athlify cannot
  do, say so plainly. No promises about the future.
- **Show it.** A reader recognises a picture faster than a description.

## Voice

- Address the reader as "you", in the present tense, in plain English for
  non-native readers. Aim at sentences below 20 words.
- Warm and direct. No marketing words ("powerful", "easily"), no exclamation
  marks, no congratulations.
- Say *activity* for the entry in Athlify and *ride* for what you did on the
  road. Say *bike*, *gadget*, *Body-Stats* and *event* as the app does. Terms
  come from the [glossary](../GLOSSARY.md).
- Write button and menu names with `<Ui k="…" />`, never by hand. Name an icon
  button by its look and its label: "the plug icon (**Synchronize**)".
- Say *select*, not *click* or *tap*; "double-click" and "double tap" name a gesture and are fine. When the phone differs, say it in the same
  step.
- Explain an abbreviation on every page that uses it: "fitness (CTL)".
- Say what will be lost **before** the step that loses it, in a caution note. At
  most two notes per page.

## Page types

Every page has one type. Copy the matching skeleton.

### Overview

The first page of a section with several pages. A teaser, up to 250 words. It ends with a **Next:** line.

```mdx
One or two sentences: what this view is for, in the reader's words.

![What the whole view shows](../../../assets/screenshots/<view>.png)

## <A wish, such as "Never miss a service">

- What you can do, in one line. [Page](/athlify/…/)

## What it can't do

- One line per limit a reader would expect.
```

Two to four wish headings. Each line starts with a verb and ends with one link.
A view built from shared controls ends its wishes with a `**Uses:**` line. No
numbered steps, warnings or explanations.

The page [What Athlify can do](../../help/src/content/docs/getting-started/features.mdx)
is the overview of the whole app: it may be longer, with one picture per group.
TSS, Fitness and form is one long explanation on purpose, because each part builds
on the one before: it starts with the idea in everyday words and links to its own
sections.
The home page has no type: a tagline, one card per view and "I want to …" links.

### One-page view

A view too small for several pages: the overview's sentence, picture and wish
list on top, where each line jumps to a heading below, then the tasks.

### Task

```mdx
What you achieve, and when you need it. One to three sentences.

## <Do one thing>

1. One action, and its result when that is not obvious.

![The part of the screen you just reached](…)

## Common questions

### The question as the reader would ask it

**Next:** [the page a reader most likely wants now](/athlify/…/).
```

Up to 600 words and seven steps per task heading. A shared control has the same shape
with one heading per variant.

### Explanation

For **How it works**: the answer in everyday words, an example with numbers,
how to read it in the app, the exact calculation in `<details>`, common
questions.

### Reference and help

Tables and lists with one introducing sentence. Troubleshooting entries are
headed by **what the reader sees** and link to the answer instead of repeating
it.

## Reading flow

- The first sentences answer the title.
- Order headings as the reader meets things: see it, do it, change it, remove it.
- One idea per paragraph, at most three sentences. Break up walls of text with a
  list, a table or a picture.
- A link names its destination. Never "click here" or "see above".
- A page in a sequence (Getting started, the pages of a view) ends with one
  **Next:** line. Pages a reader lands on for one answer need none.
- A `<details>` block holds only the optional: a calculation or a rare case.
  Never a step, a warning or anything about losing data.
- Text that several pages need is a shared block in `help/src/partials/`, at
  most five sentences and without headings.

## Screenshots

- Every overview, task and explanation page shows at least one picture, unless
  its subject has no screen (a server command). Aim at one per task heading
  that opens a dialog or menu, and at most four per page.
- All images are generated by [`shots.ts`](../../src/e2e/screenshots/shots.ts)
  from the `help` sample data, in **dark mode**. Never take one by hand.
- Overviews show the whole view. Task pages show the part the step is about:
  `crop` a dialog or card instead of shrinking the whole window.
- Phone pictures sit in `<div style="max-width: 18rem">`.
- The image follows the sentence or step it illustrates.
- The alt text says what the image shows. No information exists only in an image.

## Before you finish

- [ ] The page is one type and follows its skeleton.
- [ ] A reader arriving from search understands the first sentences.
- [ ] Its section's overview links to it, and so does
      [What Athlify can do](../../help/src/content/docs/getting-started/features.mdx)
      for a new function.
- [ ] Shared controls and rules are linked, not explained again.
- [ ] Every surprise the [playbook](PLAYBOOK.md#page-inventory) lists for it is
      stated outside `<details>`.
- [ ] No other page still says Athlify cannot do what this one describes.
- [ ] Steps were checked against the running app or its code.
- [ ] `npm run build` in `help/` passes and every new image was looked at.
- [ ] It reads well at phone width.
