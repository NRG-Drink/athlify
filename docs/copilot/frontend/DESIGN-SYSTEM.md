# Athlify design system

The brand book for the "Night Ride" theme. It turns the decisions in
[ADR-005](adr/ADR-005-theme-tokens.md), the [personas](../personas.md) and the
existing UI into usage rules that name tokens. Build agents and
`plan-design-review` load it before UI work.

**Values live in code, not here.** Token names below are the Chakra names
from `src/frontend/athlify/src/theme/`. Look up values there:
`palette.ts` (raw values), `semantic.ts` (meaning, light `base` and dark
`_dark`), `index.ts` (gradients, fonts, radii, text styles). When the theme
changes, update this file only if a rule or a token name changes.

The light mode is *Day* and the dark mode is *Night Ride*. The default mode
follows the operating system. Every rule below holds in both modes.

## Principles

- **Data first, calm and personal.** Open every view with a few large,
  self-explaining totals, then let details unfold on demand. No feed
  patterns, kudos, marketing or decoration that competes with the numbers.
- **Missing data is not zero.** Show "—" and say why. Never render `0` for
  a value that wasn't measured.
- **Meaning lives in tokens.** Views use semantic tokens (`bg*`, `fg*`,
  `border`, `brand.*`, `spark.*`, `chart.*`) and never hex values, raw
  scale steps (`brand.400`) or Chakra's built-in palettes (`teal.*`,
  `blue.*`). `npm run lint` rejects hex values and any `colorPalette` other
  than `brand` or `red` in views.
- **Two moments.** On the phone, answer "what did my last ride add?" at a
  glance. On the laptop, compare periods and bicycles side by side.

## Content and voice

- The UI is bilingual, English by default and German (i18next, ADR-003). Swiss
  German spelling: "schliessen", "grösser", never "ß". Bicycles are
  "Fahrräder".
- Address the rider with informal *du*: "Fahrräder erfassen
  kannst du bald."
- Use sentence case for titles and buttons: "Seite nicht gefunden",
  "Erneut versuchen". Domain nouns keep their product spelling:
  "Body-Stats", "Events", "Garage", "Dashboard" (see the
  [glossary](../../GLOSSARY.md)).
- Keep it short and concrete. Errors say what failed and offer a way out:
  "Die Daten konnten nicht geladen werden." + **Erneut versuchen**.
  Loading text ends in a spaced ellipsis: "Wird geladen …".
- Period labels come in pairs. Short labels go on toggles ("30 T", "90 T",
  "1 J", "Alle"); long labels go in accessible names and notes ("Letzte 30
  Tage", "in 30 Tagen").
- No emoji in text. The one exception is a rating scale where the emoji
  carries the value (effort, mood and wind of an activity): number, emoji and
  text are shown together in the table chip, under the slider and in filter
  checklists. A narrow table column hides the text of a chip, which stays in
  its `aria-label` and `title`; the emoji is never shown without the number.
- Dates are `DD.MM.YYYY` and date-times `DD.MM.YYYY, HH:MM` (24 h) in
  every language (`lib/dates.ts` through `useFormat`); only chart axes
  name months ("Okt."). Number
  formats follow the locale (`useFormat`); use a real
  minus sign in deltas ("−0.7 kg").

## Colour

| Token | Use for |
|---|---|
| `bg` | Page canvas. Dark mode adds the `headlight` glow, top-left. |
| `bg.panel` | Panels, KPI tiles, the sticky header (`bg.panel/80` with an 8px backdrop blur). |
| `bg.subtle`, `bg.muted` | Quiet fills and hover states (drawer item hover is `bg.muted`). |
| `fg` | Body text and headings. |
| `fg.muted` | Descriptions, units, KPI notes, kicker labels in tiles, inactive navigation. |
| `border` | Decorative hairlines (≈1.3:1). Never the only cue that separates or selects a control. |
| `brand.solid` + `brand.contrast` | Primary actions, spinner, selected tile outline. Dark mode puts navy text on cyan, never white. |
| `brand.fg` | Active nav item, kickers, links, empty-state icon. |
| `brand.subtle` | Selected states: selected KPI tile, active drawer item, active period toggle, empty-state icon chip. |
| `brand.emphasized` | Hover outline of an unselected KPI tile. |
| `brand.focusRing` | Focus rings, drawn outside the element (`focusVisibleRing="outside"`). |
| `spark.fg`, `spark.solid` | Effort and power data only (TSS, watts). |
| `maintenance.ok`, `dueSoon`, `due`, `unknown`, `inactive` (`fg`, `subtle`) | Maintenance status only, always with text and an icon. The navigation's due count is the exception: it is a number only. `due` also has `contrast`, the text on a solid `due.fg` fill. |
| `chart.primary`, `chart.secondary`, `chart.effort`, `chart.form` | Chart series, in that order; series with a fixed colour (below) do not use up a palette colour. |
| `chart.ctl`, `chart.atl`, `chart.tsb` | Fitness (blue), Fatigue (pink) and Form (orange): fixed colours that always mark these three values, in every chart and in the activities calendar week summary. They are never used for other series. |

- **Blue means the app and interaction.** The App Layout sets
  `colorPalette="brand"`. Portal content (dialogs, toasts) sits outside it,
  so set `colorPalette="brand"` on `Dialog.Content`, as `FormDialog` does.
- **Brand cyan (`brand.300`–`brand.500`) is never text in light mode.** It
  fails contrast on light surfaces.
- **Orange (`spark`) is never used for buttons, links, navigation, errors
  or warnings.** Errors and destructive actions use Chakra's `red` palette
  (for example the confirm-delete button). In light mode `spark.fg` reaches
  only 4.3:1 on `bg.muted`, so keep it on `bg`, `bg.panel` or `bg.subtle`.
- **Charts.** `chart.secondary` and `chart.form` never appear in the same
  chart. Never tell series apart by colour alone: add labels, markers or
  line styles.
- **Value axes.** Series of one unit share a y-axis. Fitness, Fatigue and Form
  share one axis titled "Fitness" so that their proportions stay true; TSS
  keeps its own axis because its sums are far larger. An axis with negative
  values draws a visible zero line (`fg.muted`, 1.5px).
- **Contrast floors.** Text needs 4.5:1 and graphics, focus rings and
  meaningful icons need 3:1 in both modes. `src/tests/theme/contrast.test.ts`
  enforces this for the theme. New colour pairs in views must meet it too.
- **Tag chips** are the one exception to the token rule: `tagColorPalette`
  (`lib/tagColors.ts`) gives the built-in Chakra palette the user chose for the
  tag (`TAG_COLORS`, picked from swatches, never a free colour code) or, without
  a choice, one derived from the tag's id, orange included, so one tag looks the
  same everywhere. Event types use the same swatches (without the automatic
  choice) for their chart markers, and saved views use them like tags.
- **Info alerts** set `colorPalette="brand"`.

## Gradients

- `volt` is the full logo gradient (cyan → middle blue → cobalt). Use it
  **only for the brand mark**. `voltAcross` is its horizontal version.
- The **indicator** bar marks "this one is active". It uses the half of the
  gradient that stays visible on each surface: `indicator` (middle → cobalt
  in light mode, cyan → middle in dark mode). It is `1` (0.25rem) thick and
  skewed by −20°, the logo's lean. It sits on the bottom edge of the active
  header nav item, of the selected KPI tile and of the selected tab. In the mobile drawer it runs
  vertically along the left edge without skew (`indicatorDown`).
- Use at most **one gradient element per visible area**.
- Reference gradient tokens without the category prefix:
  `bgImage: 'indicator'`, not `'gradients.indicator'`.

## Type

- Headings and big numbers use **Barlow Semi Condensed 600** (`heading`);
  everything else uses **Inter Variable** (`body`). Both fonts are
  self-hosted through `theme/fonts.ts`; never add a font CDN.
- **Page title:** the page `h1` in `Page`. Pages that the Primary Navigation
  names hide it visually (`hideTitle`); the header shows the page name below
  md. Other pages show it, 2rem below md and 2.5rem from md, line height 1.1.
- **`textStyle="kpi"`:** totals in italic Barlow with tabular numerals and
  line height 1 (2rem below sm, 2.5rem from sm; 1.5rem/2rem inside a
  KPI tile). Always pair it with a unit in `fg.muted`, a `kicker` label and
  a comparison period ("in 30 Tagen").
- **`textStyle="kpiSmall"`:** the same italic Barlow with tabular numerals
  at 1.375rem and line height 1.2, for values inside compact surfaces: the
  rows of the chart hover details and the Fitness, Fatigue and Form tiles of
  the calendar week summary. In the hover details the unit follows in
  `fg.muted`; the tiles carry the value name above it instead.
- **`textStyle="kicker"`:** 0.75rem, semibold, uppercase, 0.08em tracking.
  It is `brand.fg` by default and `fg.muted` inside tiles.
- **Wordmark:** `Wordmark` shows "Athlify" beside the mark, bold, 1.125rem,
  −0.02em, in the header and on the pages before sign-in.
- Buttons are semibold (button recipe). Body copy is 1rem/1.5rem; notes,
  deltas and table cells are 0.875rem.

## Spacing and layout

Follow [`css-conventions`](../../../.agents/skills/css-conventions/SKILL.md).
In short:

- Spacing follows an **8px rhythm written in rem**: `2` (0.5rem), `4`
  (1rem), `6`, `8`, `10`, `16`. Use `1` (0.25rem) for fine gaps such as icon
  to label or value to unit. 0.125rem is the floor. Never use arbitrary
  values like 13px.
- **Grid first** for page structure, card grids and forms. Use Flexbox only
  for one-dimensional inline rows (icon + label, button groups).
- **Gap, not margin.** The parent owns sibling spacing.
- **Shell:** a sticky header (`h="16"`, bottom `border`) and main content in
  a `Container maxW="7xl"`. A table the user switched to Full width (see the glossary) leaves the container with `FullWidthBleed`; header, filters and charts keep the container width. Content padding is `6` vertically on mobile and
  `10` from md. Page sections stack at `gap="8"`.
- Below md, the primary nav collapses into a drawer with `h="12"` rows. Nav
  icons show from lg in the header row and always in the drawer.
- **Due badge:** `DueCountBadge`, the number of due maintenance cycles ("99+"
  above 99) without an icon, hidden at zero or while unknown. In the header it
  is a soft `due.subtle` pill after the Garage label, on the same line and
  vertically centred; in the drawer the same pill ends the Garage row. On the
  menu button it is a solid round counter at the top right, with a `bg.panel`
  outline, taking no width and leaving the menu icon free. No animation; it is
  hidden from screen readers, and the link's and button's accessible names say
  the number.

## List pages

Activities, Events, Body-Stats and the Dashboard keep their controls in one
**view bar** of a views line and a filter line, so the data starts right under the
header.

- **Views line**, above the filter line: a segmented track (`bg.muted`) with one
  button per saved view, an arrow, a divider, and the icon buttons "Speichern"
  and "Wiederherstellen"; on Activities the table and calendar switch sits at the
  right end of the line. Each view has a dot in its colour, the one the user chose
  or else one derived from its id; the chosen one has that colour's subtle fill and a border, and
  `aria-pressed`. While the shortcuts are on, the first nine show their digit
  here and in the list (not on the phone); switched off, the digit keeps its
  space, so nothing moves. The line never wraps or scrolls: what does not fit is
  under the arrow, which names how many ("+2"); the chosen view is always shown.
  - **Changed view.** The chosen button carries "✱" and is named "…, geändert";
    "Speichern" turns solid and "Wiederherstellen" subtle. Unchanged, both are
    greyed out from `sm` and hidden on the phone.
  - **Leaving changes.** Switching away from a changed view asks in a dialog:
    "Abbrechen" (focused), "Verwerfen", "Speichern". An unchanged view switches
    with one click.
  - **Undo.** Save, Delete, Restore and a switch that replaces settings of no
    view act without a further question; a line below says what happened and
    offers "Rückgängig" until the next such action. It has no timeout. "Verwerfen"
    in the dialog is already an answer, so no line follows it.
  - **View colour.** In the view list the dot is a button that opens the
    swatches of `ColorPicker` (the tag colours and "Automatisch").
  - **View list** under the arrow: "Keine Ansicht", one row per view with a grip
    handle on its left (drag, or ↑ and ↓), then Neue Ansicht, Umbenennen,
    Kopieren and Löschen and the checkbox "Schnellwechsel mit Alt+Shift+1–9".
    There are no sorting modes.
  - Naming a new view (a draft row at the end of the list) and renaming one
    happen in place: Enter stores, Escape leaves the field.
  - **Filter chips** in the menu and the phone sheet are pills: outlined and muted
    until chosen, then with the subtle fill and solid border of their colour. A tag
    chip carries the tag's dot and colour, any other the brand colour. The count on
    the "Filter" button is a badge, and "Filter zurücksetzen" shares the footer with
    "Fertig".
- **Filter line**, two looks in this order:
  - **Filters** change which data shows: outlined fields and buttons, highlighted
    while set. Grid pages have "Von", "Bis" and the search; the Dashboard has
    "Von", "Bis", types and tags. One "Zurücksetzen" clears them, also the column
    header filters, and returns to the default time range; it is disabled when
    there is nothing to clear. Column header filters get no chips of their own.
  - "Von" and "Bis" are `RelativeDateField`s (fixed or relative) with their name
    in front. A date after today cannot be picked or typed; a later date that a
    view or link holds stays.
  - **Display settings** change only how data shows: borderless buttons on
    `bg.muted` with an icon, each opening a list in a `FilterPopover` (comparison,
    grouping and layout as radio lists, columns as checkboxes). To
    save width, comparison shows its chosen mode in place of its name while one is
    chosen, and grouping reads "nach Woche"; the tooltip names the setting.
  - **Full width** is an icon button before "Spalten" on the grid pages, shown from
    1280 px, with `aria-pressed` and the subtle brand colour while it is on.
  - **Full screen** (`FullScreenButton`) sits beside "Spalten", on the Dashboard in the title
    row of the table card, and on phones in the grid pages' "Darstellung" sheet. In the view,
    `FullScreenBar` replaces the header: page name, "Filter (n)" to fold the views and filter
    lines (not on phones, where the views line is hidden) and "Vollbild verlassen" with `Esc`.
    Escape stays with a field, a cell editor or an open popup. The table ends at the bottom of
    the window; the Dashboard shows its table only, both tables when it compares. The focus
    moves to the exit button on entering and back to the Full screen button on leaving.
- **Row from `sm`:** filters, reset, then the display settings and the page
  actions with the primary action last; it wraps when it has to.
- **Dashboard from `sm`:** "Von" and "Bis", then a "Filter" button (types,
  tags and the reset) and a "Darstellung" button (comparison, grouping and
  layout), all on one line. The table's columns are chosen in the title row of
  the "Aggregierte Daten" card, on every width.
- **Phone:** nothing is pinned. One row holds the search (grid pages), "Filter",
  "Darstellung" and the page actions; "Filter" and "Darstellung" open bottom
  sheets that close with "Fertig". The Filter sheet of Activities also holds
  type, bicycle, tag and wind chips.
- **Below the bar** grid lists show `GridToolbar` (count and the actions for
  ticked rows) and the grid.

## Shape, depth and motion

- Radii: `l2` (0.5rem) for buttons, inputs and drawer items; `l3` (0.75rem) for KPI tiles, panels, empty states and icon
  chips; `l1` (0.125rem) for tight corners; `full` for pills. Corners stay small and precise. `npm run lint` rejects any
  other radius value except `full` and `none`.
- Depth of in-page surfaces comes from surface steps and hairline borders, not
  shadows. Only floating layers (popovers, menus, chart hover details, cell
  editors) cast one; popovers and menus drop it in dark mode.
- A popover taller than the space available scrolls its body; the `popover`
  slot recipe in `theme/index.ts` does this, so a single popover sets no overflow.
- Transitions are 150ms on colour, border and opacity only, eased out.
  Every transition turns off under `prefers-reduced-motion`
  (`_motionReduce`). A fold chevron is always `FoldIndicator`.

## States and accessibility

- Every view has four states, provided by `Page`: **ready**, **loading**
  (centred spinner in `colorPalette.solid` with a hidden "Wird geladen …"),
  **empty** (dashed `l3` box with an icon chip in `brand.subtle`/`brand.fg`
  and the page's primary action repeated) and **error** (an alert with
  **Erneut versuchen**).
- Selected toggles and tiles set `aria-pressed`. Destructive confirms
  (`ConfirmDialog`) give initial focus to **Abbrechen**, so Enter never
  deletes by accident.
- Every page offers the skip link "Zum Inhalt springen". Dialogs open from
  the bottom on mobile and in the centre from sm.

## Row actions and forms

- **Row actions.** Activities, Events and Body-Stats are edited directly in
  cells; clicking a row does not open a form. Their actions live in the leftmost
  pinned column as ghost icon buttons for "Show details" (the item form) and
  delete. Delete opens a confirmation dialog. The column can be hidden in the
  columns menu, moved and pinned like any other.
- **Item form.** One `FormDialog` per kind of item adds and edits it
  (`fullScreenOnPhone`, `size="xl"`, sections with `FormSection`); an existing
  item has a red outline Delete button at the start of the footer.
- **Forms.** `*` means "calculated or system value" (user story US-03), so a
  form that shows such values does not show Chakra's required indicator;
  required fields set `required` (so `aria-required` is set) and explain
  themselves through the error text. Calculated and system values sit in a
  read-only block below the fields, headed by a `kicker` "Berechnet", marked
  with `*` and explained by the note "* Wird automatisch berechnet."; a
  missing value shows "—".
- **Required selects.** A required `SelectField` without a chosen value shows
  "Bitte wählen", never its first option.
- Dialog forms (for example, the Garage) use `DateField` (a Chakra `DatePicker`, typed as
  `TT.MM.JJJJ`, `1.2.25` is read as 01.02.2025; text that is not a date
  stays as typed and the form's validation reports it) and times with
  `TimeField` (`HH:MM`, typed or picked from hours and five-minute steps);
  `DateTimeField` puts both under one label. Activities use grid cell
  editing instead; their date and duration cells open popup editors with
  `DateTimeField` and `DurationField` (`h:mm:ss`, hours 0–23 and five-second
  and five-minute steps picked, longer durations typed as `h:mm:ss`, `h:mm` or hours). Never use native `date`, `time` or `datetime-local`
  inputs: they follow the browser's locale (`11/01/2026, 11:31 PM`).
- Every text field is normalised when it is left: numbers to their
  canonical form (`42,50` → `42.5`), durations to `h:mm:ss`
  (whole and decimal hours with `.` or `,` are converted: `3` → `3:00:00`, `1.5`
  and `1,5` → `1:30:00`), times to `HH:MM`, dates to `DD.MM.YYYY`.
- Activity durations are shown and edited to the second; picking hours or
  minutes keeps the seconds. A duration above `596523:14:07`
  (the API's 32-bit seconds) is rejected with "Höchstens 596523:14:07.";
  a rejected cell edit shows a toast and puts the old value back.
- Number fields carry their unit as an addon beside the input. A group of
  fields with the same unit (heart rate min/Ø/max) names it once in the
  legend ("Herzfrequenz (bpm)") instead, so three fields fit side by side
  on phones.
- Activities and Events choose type, bicycle, gadgets and tags with the entity
  picker (see its row under Components), in the tables and in the edit dialog
  of the activity calendar; the Garage forms use it for the equipment of a
  maintenance cycle and the bicycles of a gadget. In a form the picker opens in
  a popover under a button that shows the chosen names (`EntityPickerField`,
  which takes `required` and `error`); with `chips` the picks of a multiple
  field are removable chips beside an add button.
- `FormDialog` scrolls its body inside the dialog; the footer with
  "Speichern" and "Abbrechen" always stays visible. It has no close (X)
  button: "Abbrechen", Escape or a click beside the dialog discard the
  input without a confirmation question. A destructive action goes into
  `footerStart`, apart from Cancel and submit; `fullScreenOnPhone` replaces the
  bottom sheet for a long form. A dialog whose input took a server
  request to build, such as the Wahoo preview, sets
  `dismissOnOutsideClick={false}`, and a result view sets
  `cancelable={false}` so that only "Fertig" remains.

## Account forms (Settings)

- **Panels.** A form page that is not a list groups its forms in panels:
  `bg.panel`, `borderWidth="1px"`, `l3`, padding `6`, an `h2` heading in the
  `heading` font. Two columns from md, stacked below; each panel has one
  primary `brand` button, full width on phones, and `alignSelf="start"` so
  panels of different height do not stretch.
- **Independent forms.** Every panel saves on its own; a failure or a wrong
  value in one never blocks the other. The save button stays disabled until
  the form differs from the saved values (profile) or is complete
  (password).
- **Side effects before the click.** A consequence the user would not guess
  is stated in a `fg.muted` note above the button ("Nach dem Ändern meldest
  du dich auf allen Geräten neu an."), not discovered afterwards.
- **Password fields** are `type="password"` with `autoComplete`
  (`current-password` / `new-password`), are never prefilled and are cleared
  after a successful change. The confirmation is checked on the client and
  never sent.
- **Read-only identity.** The username is a labelled text row, not a
  disabled input.
- **Errors** sit under their field (`Field.ErrorText`), focus moves to the
  first invalid field, and the server's English messages are never shown;
  the field and error code select the translated text.

## Wahoo (Settings)

The third Settings panel, "Wahoo", shows one state at a time:

- **Server key missing:** an info alert with a title and the setting to add (`Wahoo:EncryptionKey`), no action.
- **No credentials:** intro, setup help, a link to the Wahoo developer portal, the redirect URL pattern
  `https://<your-host>/settings`, client
  ID, client secret (password field, never prefilled) and a `brand` save button.
- **Credentials stored:** the client ID, the `brand` connect button, and ghost
  buttons to change or delete the credentials.
- **Connecting:** spinner with text (`role="status"`).
- **Restoring the session (full-page loading screen):** a centred `Spinner` (`brand.solid`) with muted `fg.muted` text, `role="status"` and `aria-live="polite"`, inside the Chakra provider; tokens only.
- **Connected:** check icon with "Verbunden", the last synchronization time or
  error, an outline button to check the connection, a `brand` "Synchronisieren"
  button and a ghost disconnect button.

Failures are an `error` alert above the state; a disconnect Wahoo did not
confirm is a `warning`. The result of a connection check is an alert above the
state: `success` when it works, `error` when Wahoo ended the connection, and
`warning` for a missing permission or an unavailable Wahoo. Disconnecting and deleting ask in a `ConfirmDialog`.
Primary buttons are full width on phones. The panel ends with the attribution
"Daten von Wahoo"; logos follow only with Wahoo's media kit. After returning
from Wahoo, focus moves to the panel heading.

### Synchronization

- **Activities view bar:** an outline icon button "Wahoo synchronisieren" among
  the page actions of the filter line. "Zuletzt: …" is its tooltip and
  stays readable for screen readers. After a failed synchronization the button
  stays, so that the user can retry, and its tooltip says why it failed. From
  `xl` an error icon linking to Settings ("Details") precedes it; below, where
  there is room for one control, the button carries a small error mark
  instead. Without a connection it is an icon link "Wahoo verbinden"; without a server setup
  nothing is shown.
- **Dialog** (`FormDialog`, `lg`): loading text, preview, "Alles aktuell" or the
  result. The count and distance use `textStyle="kpi"`.
- **Comparing a possible duplicate:** a `fieldset` per ride with a small table
  "Wahoo" against "Deine Fahrt" (differing values semibold) and the four choices
  as radios, stacked below md. A permanent choice says so under the radios.
- Closing after changed choices asks in a `ConfirmDialog`.

## Tabs

- Chakra `Tabs` in the `brand` palette. The selected tab is `brand.fg` with
  the skewed `indicator` bar (`indicatorBar` in `theme/indicator.ts`, shared
  with the navigation) instead of the default underline, and triggers are
  2.75rem high.
- The selected tab lives in the URL (`?tab=`), set without a new history entry,
  and an unknown value shows the first tab. The tab list stays visible while the
  content loads or fails.

## Empty tables

A table without rows says what to do, with the icon of its page: how to create
the first entry, with a button that does it, or, while the time range or a
filter hides entries, that nothing matches, with "Alle anzeigen". The default
time range counts as such a filter as soon as an entry exists. Activities,
Events and Body-Stats show this inside the table (`emptyHint` of
`InfiniteAgGridTable`), so the view bar, the chart and the toolbar stay. No data
page replaces itself with the hint.

## Garage equipment

The Garage is a gallery that fits its equipment on one desktop screen. Its
permanent sections, in order, are "Fahrräder", "Gadgets" and "Wartung"; they
are not tabs. From `md` each section has a line above it and a narrow left
column with the actions at the top and the title, rotated 90° to the left,
centred vertically in the space below them; on
phones the title is horizontal with the actions to its right. Empty states
repeat the section's create button.

- **Section count.** A neutral `bg.muted` badge above the rotated title (on
  phones at its top right) counts what the section shows, for maintenance every
  matching interval, loaded or not. Hidden at zero and while unknown; a screen
  reader hears "3 Einträge". The showroom's panel of the item in focus has none.
- **Section actions.** Outline icon buttons with `aria-label`: add (+) and out
  of service (archive box, `aria-pressed`, a count badge above zero). Pressed,
  the section shows only its retired items or inactive intervals.
- **Bikes.** One row that scrolls sideways, freely and without snapping, with a
  thin scrollbar in `border.emphasized`; the mouse can also drag the row (a drag
  does not open a card). Each card uses
  `bg.panel`, hairline `border`, `l3` and padding `3`, with no shadow or
  coloured left border.
- **Photo.** A panel as wide as its container with a fixed ratio (`PHOTO_RATIOS` in
  `features/garage/photoRatio.ts`): 16:9 for a bicycle (card, showroom, preview card),
  4:3 for a gadget and for every thumbnail (gadget tile, pickers). It uses `bg.subtle`
  and `l2`. The 16:9 panel contains the image without cropping (`photoFitOf` in the same file);
  the 4:3 panel covers its frame, so a wide photo fills it and loses its left and right edges
  (the crop is centered). Show the bicycle or watch icon when no photo is available. It is decorative in the card, as the card names the item. The edit
  dialog previews the photo in both ratios side by side, each captioned, so the user sees
  how it will be framed.
- **Card content.** Four rows of one line each, so everything sits at the same
  place on every card: name with the tags on the right (tags that do not fit
  fold into "+N"), brand and model (empty without a nickname), the total
  distance (`kpi` and unit) beside the bike's status badge with a bike icon, and
  the mounted gadgets ("Gadgets: keine" without any) beside their worst status
  with a gadget icon. Long text ends in an ellipsis; the tooltip of the data
  area shows name, model and gadgets in full above "Bearbeiten". Status words
  are short ("OK", "2 fällig", "1 bald"). A screen reader hears which the badge
  belongs to.
- **Gadgets.** Tile buttons in three columns (one on phones): icon, name,
  "model · An <Fahrräder>" and status badge, no distance. The grid scrolls in a
  box a little over three rows high (a part of the fourth row shows that there are more) and loads more at its end; few gadgets leave no
  empty space.
- **Maintenance.** One panel with a row per cycle, none folded away, at most
  25rem high (20rem on phones) and scrolling on its own. The interval name
  (until its row is opened) and the equipment chip keep one line and end in an
  ellipsis, with the full text as their title. The
  closest to expiring first: name, equipment,
  last service, status badge (translated text and icon), used/interval values, a
  decorative progress bar (the further of distance and days) and "Service
  erfassen".
- **Log service.** An inline form in the row with a `DateField` preset to today;
  no dialog. Inactive cycles do not offer it.
- **Out of service.** Retired cards and tiles carry a `bg.muted`/`fg.muted`
  badge naming the date, never red or orange.
- **Opening an item.** Cards and tiles hold two buttons: the image (photo or
  icon) opens the showroom, the data beside or below it opens the edit dialog.
  Both stay quiet (only a faint hover background) and name their action in a
  `Tooltip`.
- **Showroom.** The image of a card or tile swaps the gallery for the item in focus: the
  section of its kind (a back icon button in the place of the section actions),
  the related section and Maintenance, whose toggle (watch or bike icon, solid
  when pressed) shows the related intervals. The panel sets the photo (or a watch icon) beside name (`h1`),
  the figures Distance, Age and Maintenance, tags and one muted line of facts.
  Its actions live in one ⋯ menu; the panel has no text buttons.
- **Maintenance status.** Order by the used share of the interval (distance or
  days, whichever is further), cycles without one last. Status always has translated
  text and an icon; semantic status colors are supplementary, never the only
  signal. An unknown status says why in place of the last service date.
- **Edit dialogs.** Bicycle, gadget and maintenance dialogs follow the activity
  edit dialog: `xl`, full screen on phones, the fields grouped in `FormSection`s
  whose titles sit left of them from `md`, fields side by side in `FormColumns`,
  and Delete (outline red) at the start of the footer. A delete confirmation
  hides the form; cancelling it returns to the form with its input.
- **Equipment form.** Sections "Fahrrad" or "Gadget" (brand, model, nickname),
  "Foto" (bicycles and gadgets. With a photo: previews of one height, shaped like the card's
  photo panels (a bicycle 16:9 and 4:3, a gadget 4:3), the first opening the large view; on
  the right, below on phones, the buttons "Foto bearbeiten", "Foto ersetzen" and, in red,
  "Foto entfernen". Without one: a dashed box with "Foto auswählen" and the accepted
  formats; files cannot be dropped on it), "Zuordnung" (the bicycles of a gadget or the gadgets of a
  bicycle, and tags, all as entity pickers with chips; the tag picker creates
  tags), "Kauf und Einsatz"
  (purchase date, deactivation date, price) and "Notizen". Nothing is folded. A
  price has no currency unit until the currency is decided. For a gadget, a
  `FieldInfo` beside each date says which rides count.
- **Maintenance form.** Sections "Wartung" (name, equipment in the entity
  picker, deactivated equipment marked), "Fälligkeit" (distance and time
  intervals side by side from `sm` with "km" and "Tage" as addons, the note that
  one of them is required, the last service as a `DateField`) and "Notizen".
- **Item actions.** Edit and delete sit in a "…" menu named after the item
  ("Aktionen für «Gravi»"); after a delete the focus goes to "Hinzufügen".
- **Missing values** show "—" and the reason ("Kaufdatum: — (nicht erfasst)").

## Account entry (Login and first-run setup)

- **Layout.** The pages before sign-in share `AuthLayout`: a centred `maxW="md"`
  column on `bg`, the brand mark above one `bg.panel` `l3` card with padding `6`.
  Behind it sits a full-viewport cycling photo (`object-fit: cover`) under a
  `blackAlpha.600` scrim in both colour modes, so the white wordmark keeps at
  least 4.5:1 contrast on the brightest sky. One of two photos is picked at
  random when the app loads (`authBackground.ts`), so the photo does not change
  between login and setup. `<picture>` serves a phone WebP below 768 px and a
  desktop WebP above (budget: under 300 KB desktop, under 120 KB phone); both
  ship in `src/assets/auth/`, with their source and licence in `SOURCES.md`. The
  `bg` colour shows until the image has loaded, and the pages after sign-in keep
  the `headlight` glow. While the first-run status is open, `AuthPending`
  shows the same frame with a spinner (`role="status"`), so no page flashes before
  the right one is known.
- **First-run status.** A failed status request shows the login form with a
  warning that the server is not ready and a retry button. The warning replaces
  the session-restore error, which has the same cause. A retry keeps the
  entries and either removes the warning or opens the setup page.
- **First-run setup page.** One task: the `h1` "Athlify einrichten", one sentence,
  then the token (first, with the hint where to find it), first and last name,
  username, password and confirmation, and one full-width `brand` button. Errors
  sit under their field; focus starts on the token and moves to the first invalid
  field. After success the login page shows a success alert and the username;
  the user does not sign in directly.

## Admin screens

- **Entry.** Administration is a rare task, so its entry lives in the user
  menu under "Einstellungen" and only administrators see it. The primary
  navigation keeps the data areas.
- **No access.** A role-gated route shows `NoAccessPage` inside the shell
  ("Kein Zugriff", a short reason and a link back to the Dashboard), like Not
  Found, and fires no query.
- **List.** An `AgGridTable`, the same wrapper as the Events grid, with plain
  column definitions and the client row model. The list has no header sort
  (`sortable: false`), because the server orders it. Editing is a click on any
  cell except the "⋯" column; the name cell's button names the action for
  assistive technology. The "⋯" menu holds reset and delete. The
  signed-in administrator's row carries "(du)". On narrow screens the username
  and language columns are hidden, and the count line sits below the grid.
- **Role badge.** Administrator is a `brand` `subtle` badge, Benutzer a
  `bg.muted` badge with `fg.muted` text; the label is real text, not colour
  alone.
- **Password setting.** A dialog that sets another person's password follows
  the "Account forms" rules (`type="password"`, `autoComplete="new-password"`,
  never prefilled) and states the consequence before the click ("Die Person
  wird auf allen Geräten abgemeldet.").

## Components to reuse

Before designing something new, check whether one of these already covers it
(`src/components/`, `src/layouts/`):

| Component | What it is |
|---|---|
| `Page` | Page frame: title, description, actions and the four states. |
| `KpiTile` | Selectable total with kicker, `kpi` value, unit, delta arrow and note; selected = `brand.subtle` + indicator bar. |
| `PeriodPicker` | Attached toggle group for 30 T / 90 T / 1 J / Alle. |
| `ViewBar` (`components/view-bar/`) | The views line and the filter line of a data page. A page passes its filters and display settings, each for the row and for the phone's sheet. `DisplayButton`, `RangeFilterField`, `FilterMenu`, `DisplayMenu`, `ChoiceList`, `ColumnChoices`, `ToggleChips` and `FullWidthToggle` are their parts. |
| `GridViewBar` (`components/ag-grid/`) | The view bar of a grid list: search, date range, columns and the Full width button; page filters in the phone sheet. |
| `PageActions`, `PageActionsTarget` (`layouts/`) | A page declares its actions where their state lives; they appear in the `view` slot of the views line or the `header` or `primary` slot of the filter line. |
| `FoldIndicator` | The fold chevron: 150ms rotation, off under reduced motion. |
| `GridPageSkeleton` | Loading placeholder of a page with a view bar and a grid; `ViewBarSkeleton` is its bar. |
| `Checklist` | Multi-select as a group of checkboxes (`fg.muted` outline, `brand.solid` when ticked), an optional search for long lists, "N ausgewählt" and "Auswahl löschen". In a filter it lives in the `FilterPopover` (popover from `sm`, bottom sheet below), which ends with "Fertig"; garage forms use `showLabel` to show the group name without wrapping the checkboxes in `Field.Root`. |
| Entity picker (`components/entity-picker/`, grid editors in `components/ag-grid/entity-picker/`) | Popup under the cell: search field over a list of at most 50 rows, each with an icon, colour dot or bike photo and a name. Single mode marks the value with a check and starts with "Keine Auswahl"; multi mode has a box per row and lists the ticked entries first. "«Name» erstellen" appears when no entry has the typed name. Enter or Tab confirms and moves on, Escape cancels; in multi mode Space toggles after an arrow key or with an empty search. The management link below is reached with ArrowDown from the last row. |
| Chart hover details (`TrendChart`) | The popover of the hovered bucket. A `fg.muted` title (the period) over one row per series in a four-column grid: colour swatch, name, right-aligned `kpiSmall` value (negative with a real minus sign) and the unit in `fg.muted`. A series without a value keeps its row with a muted "—", so the popover does not change height; events follow in their own colour. |
| Calendar week summary (`CalendarGrid`) | Week title in `fg.muted`, one size larger than the hover title, then the Fitness, Fatigue and Form tiles (1px border in the value's fixed colour at 40 %, no fill, name above a `kpiSmall` value), then time, distance, TSS and elevation gain as label and value rows. |
| `Tooltip` (`components/ui/tooltip`), `TableTooltip` | Explains an abbreviated or technical term, never more. Every data table (Dashboard, Activities, Body-Stats, Events) uses `TableTooltip` (`components/ag-grid/`): a column header explains itself (unit, calculation, grouping) through a dotted `fg.muted` underline on its label, a cell whose text is clipped by its column shows the full text, and an icon-only row action shows its name. It opens on hover and keyboard focus after 300 ms and on a long press (500 ms) on touch, on `bg.panel` with a hairline `border`, `l2`, 0.875rem, at most `20rem` wide. Every column of an AG Grid table has a hint (`*.columnHints.*`); a clipped cell is focusable only while it is clipped. The tooltip is never the only place for data except for the rest of a clipped text, which the cell editor and the column width also give access to. |
| `FieldInfo` | An "i" button beside a field label that opens the field's hint in a popover (click, tap or Enter), for a hint that would make one field of a row taller than the others. The field keeps the hint as a screen-reader-only helper text. |
| `ScaleSlider`, `ScaleField` | A rating as a row of steps (`role="slider"`; arrows, Home, End, digits, Delete, click) with number, emoji and text below; a mouse over a step previews it, and clearing returns the focus to the slider; `ScaleField` adds the label, "Leeren", the error and Enter to submit. The grid's `ScaleCellEditor` wraps the same slider. |
| `FormDialog`, `ConfirmDialog` | Add/edit dialog (`size="lg"` for long forms, `xl` for sectioned ones) and destructive confirmation. `ConfirmDialog` takes `finalFocusEl` when the element that opened it disappears with the delete. |
| `NumberField` | A number typed as text (decimal comma works), unit as an addon, normalised on blur; every form uses it. |
| `DateField`, `TimeField`, `DateTimeField` | Date with calendar (`DD.MM.YYYY`; the calendar floats over a dialog or popup and stays in its focus trap), time with hour/minute picker (`HH:MM`), and both under one label; never native date inputs. |
| `TimeGrid` | Labelled grid of two-digit hour or minute buttons shared by `TimeField` and the Activities `DurationField`. |
| Chakra `Menu` | The "⋯" row menu (see row actions below). `Menu.Content` sets `colorPalette="brand"`, because it renders in a portal. |
| `FormSection`, `FormColumns` | The titled groups and field columns of the edit dialogs for activities and Garage items. |
| `TagChips` | The tags of one item as coloured chips. With `limit` they stay on one line and end in "+N"; without it every chip flows in the surrounding wrapping row. No tags render nothing. It wraps `ChipList`, which the Activities table also uses for gadgets. |
| `ChipList` | Chips of any items (`id`, `label`, optional palette and content). With `limit` it becomes one line that fits its container: a `ResizeObserver` measures the width, the chips that fit are shown and the rest folds into a focusable "+N" chip, which is always inside the column. A single chip that is too wide shrinks with an ellipsis. `limit` is only the count shown where the width cannot be measured. The "+N" is a button: a click, Enter or Space opens a popover of fixed width (17.5rem) that lists the hidden items as chips in a flow layout, and Escape, a second click or a click outside closes it; its `aria-label` names the hidden items. In a grid cell the click is stopped natively so it does not start the cell editor. Every table cell that lists several items uses it: tags in Activities and Events, gadgets in Activities, and the events of a bucket in the dashboard table. Chips take the font size of their cell and are 1.5rem high with a small radius. Events in the dashboard table are plain gray chips. Grid cells that hold it center it vertically (`chipCellStyle`). |
| `EquipmentPreviewCard` (`features/garage/`) | A bike or gadget name as a button that opens a 13.75rem `Popover` card: photo or placeholder, the nickname (else brand and model) as a link to `/garage?equipment=<id>` with the bike or gadget icon on the right, brand and model below when a nickname exists, and the row "Nächste Wartung" with a status badge that links to `/garage?equipment=<id>&section=maintenance`. No field labels. Data (`useEquipmentPreview`) and the full photo load on the first open and are kept for the life of the cell; a failed photo shows the placeholder. In editable grid cells the click is stopped natively so it does not start the cell editor, and the button is not in the tab order so Enter and F2 still open the editor. Used for the bike and gadget names in Activities and the equipment in Events. |
| `PrimaryNav`, `MobileNav`, `UserMenu`, `AppHeader` | Shell navigation with the indicator bar. |
| `DueCountBadge` (`layouts/`) | The navigation's due maintenance count as a `pill` (header, drawer) or a `counter` (menu button), placed by its caller. |
| `BrandMark` | The logo mark with the `volt` gradient. |
| `Wordmark` | The brand mark beside "Athlify". |
| `AgGridTable` (`components/ag-grid/`) | The AG Grid wrapper used by the Activities, Events and Body-Stats grids and the admin user list. It translates the empty text (`pageControls.noRows`). Its theme follows the app color mode through `gridThemeFor` (`components/ag-grid/gridTheme.ts`). |
| `InfiniteAgGridTable` (`components/ag-grid/`) | `AgGridTable` with the server-paged row model, the shared paging settings and the translated filter labels (`localeNamespace`). Used by the Activities, Events and Body-Stats grids. Their shared behaviour lives in `useGridColumnPreferences`, `useGridUrlSync`, `usePinnedRows` and `handleGridFilterChanged`. |
| `GridToolbar` (`components/ag-grid/`) | Result count and the actions for ticked rows above the Activities, Events and Body-Stats grids; its add button is the page's primary action. Labels come from `<namespace>.resultCount` and `.add.open`. |

## Grids

- `AgGridTable` takes its colours from the semantic tokens in `gridTheme.ts`,
  never from AG Grid's defaults: panel background (`bg.panel`), hovered row
  (`bg.muted`), selected row (`brand.subtle`), text (`fg`), header text
  (`fg.muted`, semibold), hairline `border`, accent `brand.solid`, and the
  `l3` wrapper radius. Both modes follow the same mapping.
- The grid does not add its own focused-row styling. Row colours come only from
  the hover and selected mappings above.

## Iconography and brand mark

- Icons come from **Lucide** via `react-icons/lu` (for example `LuArrowUp`,
  `LuArrowDown`, `LuMinus` for deltas, `LuInbox` for empty states). They
  are line icons that inherit `currentColor`, sized to the adjacent text.
  Decorative icons get `aria-hidden`.
- The only brand graphic is the mark (`public/favicon.svg`, rendered by
  `BrandMark`): an "A" with a lightning-bolt counter in the `volt`
  gradient, at `boxSize="7"` beside the wordmark with `gap="2"`. Never
  recolour it, flatten it or reuse `volt` elsewhere.
- No emoji (except the value scales above), illustrations or stock imagery.

## Not this

Purple or blue-purple gradients, emoji as decoration, identical card grids,
centred-everything layouts, cards with a coloured left border, shadows for
depth, orange buttons, `0` for missing data, and vague microcopy.
