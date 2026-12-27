# Help wiki playbook: summary

The short version of the [playbook](PLAYBOOK.md) for the user help
([#351](https://github.com/NRG-Drink/athlify/issues/351)). When the two differ,
the playbook is right.

## Goal

A newcomer understands Athlify in three minutes. Someone who is stuck finds the
answer in one minute. Every feature is described, once.

## Readers

The two [personas](../copilot/personas.md) and the host role: Luca wants the last
ride on the phone, trends on the laptop and no unexplained numbers. Noa was
invited, is new, and starts with an empty account in German. The host runs the
server and looks after the accounts. The help also plans for anyone who is stuck.
[More](PLAYBOOK.md#2-readers)

## Three levels of depth

| Level | Answers | Size |
| --- | --- | --- |
| 1 Overview | What is this for? | One screen |
| 2 Task or explanation | How do I do it? What does it mean? | One goal, up to 600 words |
| 3 Reference | What exactly is …? | Tables |

Every page answers its title first and links one level down. A page that grows
too long is split. [More](PLAYBOOK.md#3-the-idea-three-levels-of-depth)

## Structure

42 pages in thirteen sidebar sections; only the current section is open.

| Section | Pages |
| --- | --- |
| Home | Cards and "I want to …" links |
| Getting started | Sign in · Tour · First steps · On your phone · Install Athlify |
| Connect your data | Overview · Connect Wahoo · Import your rides |
| Dashboard | Overview · Period and filters · Charts and table · Compare |
| Activities | Overview · Add and edit · Calendar · Merge · Fields |
| Garage | Overview · Bikes and gadgets · Maintenance · How distance is counted |
| Body-Stats | One page |
| Events | One page |
| TSS, fitness and form | Overview · TSS · Fitness, fatigue and form · Example: a race |
| **Tables, filters and views** | Overview · Edit · Find, filter and sort · Columns and full screen · Saved views |
| Settings and account | Your account · Tags and types · Manage users |
| Terms, FAQ | One page each |
| Host Athlify | Install with Docker · HTTPS and other devices · Update and back up · Switch on Wahoo |

[Site map](PLAYBOOK.md#4-site-map) ·
[What each page covers](PLAYBOOK.md#7-what-each-page-covers)

## Topics shared by several pages

**One home, one signpost, only the differences.** Tables are explained once, in
their own section. The pages for Activities, Body-Stats and Events carry the same
short block with links into it, and then say only what is special there, for
example that deleting an event does not ask first.

- Full explanation: **link** to its home.
- Signpost or repeated warning: **shared block**, five sentences at most, no
  headings.
- Button names and column descriptions: **generated** from the app's own texts,
  so they cannot go stale.

[More](PLAYBOOK.md#6-topics-that-several-pages-share)

## Order of work

1. Foundation: PR 373, sidebar, components
2. Home, Getting started, Wahoo and one Overview per area; then the app can link to it
3. Account, tags, users
4. Tables, filters and views, **after PR 363**, which replaces those controls
5. Dashboard and Activities
6. Garage
7. The rest, Terms and FAQ

[More](PLAYBOOK.md#12-order-of-work)

## Tooling and skills

The setup from PR 373 fits and stays. Now in place on top of it:

- `help-plan` and `help-page` follow the playbook: page types, surprises, shared
  topics.
- A label component and a column component read the app's `en.json`; the build
  stops when a text is gone, and also runs when the app's texts change.
- The sidebar knows all sections and shows one with its first page.
- Screenshots can be taken at phone size. All of them show one data set, the
  `help` profile of the seed tool.
- `AGENTS.md` and `code-review` ask for the help page when user-facing behaviour
  changes.

Still suggested: a check that every app route has a page, planning a whole
section at once, and a cold reader for finished pages.
[All suggestions](PLAYBOOK.md#13-tooling-and-skills-review-and-suggestions)

## Your decisions

German names or pages, the wording of the "no documentation website" non-goal, a
test with a real Wahoo account, and eight places where [fixing the app](PLAYBOOK.md#better-fixed-than-explained) beats
explaining it. [More](PLAYBOOK.md#14-open-decisions)
