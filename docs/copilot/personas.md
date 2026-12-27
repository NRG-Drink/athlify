# Personas

_Who this product is for. Loaded by plan-design-review and build agents.
Keep terse — this is agent context, not a PM document._

## Luca — hobby cyclist who wants their whole riding history in one place

- **Context:** One of the two Athlify developers; rides regularly and
  records every ride with a Wahoo bike computer. Uses Athlify in two moments: a quick check
  on the phone right after a ride (was the tour logged, distance,
  elevation), and a longer session on the laptop in the evening or at the
  weekend to look at weeks, months and years.
- **Goals (ranked):**
  1. See the overall picture: kilometers, hours, elevation and TSS per
     week, month, year and bicycle, in one place and independent of other platforms.
  2. Keep the history complete: Wahoo imports plus manual rides, the
     bicycles and gadgets used, Body-Stats and Events (crashes, injuries,
     breaks) next to the training data.
  3. Understand trends without studying sports science: what changed
     compared with last period, and why.
- **Frustrations / anti-goals:**
  - A "number graveyard": dozens of unexplained metrics, where the
    important value is lost among the rest.
  - Scattered or incomplete data: bicycles, weight, crashes and manual
    rides spread over different tools; missing data shown as `0` as if it
    were a real value.
  - Anything that turns a personal tool into a feed (social, kudos,
    marketing).
- **Design implications:** Lead every view with a few large,
  self-explaining totals (label, unit, comparison period) and let details
  unfold on demand. Never render missing data as zero; show "no data" and
  why. The phone view answers "what did my last ride add?" at a glance,
  and the laptop view supports comparing periods and bicycles side by
  side. Calm, personal and data-first: no feed patterns, no decoration
  that competes with the numbers.

## Noa — invited rider who opens Athlify for the first time

_Assumption, not yet based on a real person. Check it by watching someone's
first ten minutes, then correct this card._

- **Context:** Rides at weekends. A friend who hosts Athlify sent a link, a
  username and a first password. Mostly on the phone, a few minutes at a
  time. Does not know Athlify, has never heard of TSS, and starts with an
  empty account in English, the default language.
- **Goals (ranked):**
  1. See their own rides without a technical setup.
  2. Know how far they rode this month and this year.
  3. Know when the bike needs a service.
- **Frustrations / anti-goals:**
  - An empty screen that does not say what to do next.
  - Technical words without an explanation: TSS, CTL, client secret.
  - Being afraid to break something, or finding values they never entered.
- **Design implications:** Every empty screen says what belongs there and
  offers one next step. Never save a placeholder as if it were a real value.
  Explain a term where it appears. Ask before anything is lost. A first ride
  must be possible without Wahoo, because each user has to
  register a Wahoo developer app first ([ADR-022](adr/ADR-022-wahoo-integration.md)).

## Role: Host

_Not a persona and not scored for persona fit. Read it only for setup, user
management, server settings, compose files and release notes._

- **Who:** Runs Athlify for themselves, family or friends, usually also as
  its Administrator. Can use a terminal, but does not know the code.
- **Needs:** A start with few decisions, updates without surprises, a backup
  that can be restored, and accounts that are quick to create and reset.
- **Design implications:** Safe defaults; a missing required setting
  stops the start and the log names it. A step that cannot be undone says so
  before it runs. Release notes name what the host must do.
