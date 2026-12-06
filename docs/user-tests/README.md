# User tests

How Athlify is tested with real people. Results go to [`findings.md`](findings.md);
photos and recordings are governed by [`evidence/README.md`](evidence/README.md).

## Goal

Find out whether the target persona [Luca](../copilot/personas.md) can reach
the main goals of the application without help, and where the interface slows
them down or misleads them.

## Method

- **Participants:** 3 to 5 people who ride a bicycle regularly. Nobody who
  developed Athlify.
- **Setting:** moderated session of about 30 minutes on a prepared instance
  with sample data. One facilitator guides, one person takes notes.
- **Think-aloud:** participants say what they look for, expect and think while
  working. The facilitator does not explain the interface and only helps when
  a participant is stuck for more than two minutes; every help is noted.
- **Consent:** participants agree before the session starts (see
  [`evidence/README.md`](evidence/README.md)).

## Tasks

| # | Task | Done when |
| - | ---- | --------- |
| 1 | Sign in with the given account | The Dashboard is shown |
| 2 | Activity management: add a ride manually, edit its distance, find it again with a filter | The ride shows the corrected distance in the filtered list |
| 3 | Dashboard analysis: say how many kilometers were ridden in the last month and how that compares with the previous period | The participant names the correct values |
| 4 | Garage equipment: add a bicycle and a gadget, and find out whether any maintenance is due | Both exist and the participant states the maintenance status |

Per task the notes record: success (yes, with help, no), time, number of
wrong clicks and spoken remarks.

## Questionnaire

After the tasks, each participant answers on a scale from 1 (disagree) to 5
(agree), with a free comment:

1. I found my way around without help.
2. The numbers and labels were understandable.
3. I found what I was looking for quickly.
4. The application looks tidy and trustworthy.
5. I would use the application for my own rides.

## Severity scale

| Level | Meaning |
| ----- | ------- |
| 0 | Not a problem |
| 1 | Cosmetic: fix when time allows |
| 2 | Minor: slows the participant down |
| 3 | Major: the participant needs help or takes a detour |
| 4 | Blocker: the participant cannot finish the task |
