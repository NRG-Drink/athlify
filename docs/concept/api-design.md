# Athlify – API Design

Technical detail documentation for the functional concept in [`CONCEPT.md`](CONCEPT.md).

The API is a GraphQL schema served by Hot Chocolate at `/graphql` (proposed
in [ADR-001](../copilot/adr/ADR-001-graphql-api-contract.md), which replaces
the earlier REST plan). Queries and mutations are organized around the domain
modules. The Wahoo OAuth callback is a frontend route that completes the
connection with a mutation ([Wahoo connection](#wahoo-connection)).

Wahoo synchronization is tested against a local stand-in for Wahoo only. The
Dashboard analyses are calculated in the frontend from the existing list queries
([ADR-014](../copilot/frontend/adr/ADR-014-dashboard-client-side-aggregation.md)). The backend must remain authoritative for validation, calculated
values, synchronization and ownership; the frontend must not infer or replace
those rules.

| Area | Queries and mutations | State |
|---|---|---|
| Auth | Login, logout and token renewal; no self-registration. After too many failed sign-ins, `POST /auth/login` answers `429` with `Retry-After` in seconds | Implemented |
| Auth | First-run setup: `GET /auth/setup/status` (anonymous, `{ "initialized": bool }`) and `POST /auth/setup` (token, names, username, password, language). Errors: `400` validation, `403 SETUP_TOKEN_INVALID`, `409 SETUP_ALREADY_COMPLETE` or `USERNAME_TAKEN`, `429 TOO_MANY_ATTEMPTS` with `Retry-After` | Implemented |
| User | Own profile (`me`); Administrator-only user administration | `me` implemented |
| Wahoo | Credentials, connect, disconnect and status; preview and import | Implemented |
| Activities | List, view, create, edit, delete and merge; rides are imported through Wahoo | Implemented |
| Bikes | List, create, edit and delete | Implemented |
| Bike and gadget photos | Authenticated upload, read and removal | Implemented |
| Gadgets and maintenance cycles | List, create, edit and delete | Implemented |
| Tags, activity types and Event types | List, create, change, delete and restore the initial set | Implemented |
| Body-Stats | List, create, edit and delete | Implemented |
| Events | List, create, edit and delete | Implemented |
| Saved views | List per page in the user's order, save (create or replace by name), update (with optional rename), delete, reorder and colour | Implemented |
| Dashboard | Metrics, charts and analyses | Aggregated in the frontend; no dedicated endpoint (planned) |

All personal endpoints verify authentication and ownership of the requested
data server-side. Errors are returned explicitly in the GraphQL `errors` array so
clients can distinguish validation, authorization, synchronization and
infrastructure failures from successful empty results.

## Conventions

Every domain area follows the Body-Stats pattern described below.

- **Identity.** Every entity implements `Node`; `id` is an opaque global ID
  ([ADR-006](../copilot/adr/ADR-006-relay-global-ids.md)) and `node(id:)`
  resolves it.
- **Lists.** Lists are Relay connections (`first`/`after`, at most 200 per
  page, default 100) with `where` filtering and `order` sorting. Filters on
  linked records take global IDs, for example
  `activities(where: { bike: { id: { eq: $bike } }, tags: { some: { id: { eq: $tag } } } })`.
- **Inputs.** Create and update take an `…Input`. Identity, owner,
  timestamps, `source`, external IDs and calculated values are never input.
  Link lists such as `tagIds`, `gadgetIds` and `bikeIds` are required and
  replace the complete set; send `[]` for none.
- **Results.** Create returns the new record; update returns the record, or
  `null` if it does not exist; delete returns the deleted `id`, or `null`.
  Nested selections in mutation results are loaded like in the lists.
- **Ownership.** Every operation acts on the signed-in user's records
  ([ADR-009](../copilot/adr/ADR-009-ownership-query-filters.md)). Another
  user's record behaves exactly like an unknown id: reads, updates and
  deletes return `null`, and linking it fails with `VALIDATION_ERROR`.
  Development users are provisioned for local use, but personal requests still
  run in the authenticated caller's owner context.
- **Errors.** `VALIDATION_ERROR` lists every invalid value of an input at once
  and stores nothing; `NOT_AUTHENTICATED` means that no user is signed in.
  The English `message` is a diagnostic only: clients identify an error by
  its extensions and translate it
  ([ADR-015](../copilot/adr/ADR-015-validation-error-contract.md)). An input
  validation error names the camelCase input field in `extensions.field`.
  A missing required value carries no rule. Every other rule carries a stable
  `extensions.rule`, and its limit is sent as a further extension. For
  example, a text longer than its limit has `rule: "TOO_LONG"` and
  `maxLength`. A linked record that is missing or belongs to another user
  ("not found") is reported without a field. The users, bicycle, gadget and
  maintenance cycle inputs follow this contract. Activities, merges,
  Body-Stats, Events and Tags still report their older field spelling, and
  most of their rules carry no `rule` yet.
- **Cost.** The query cost limits are raised (default 10,000,000, see
  [Operational settings](../CONFIGURATION.md#operational-settings)) so that a
  filtered page of 200 activities passes; larger nested selections must page.

## Wahoo connection

Every operation acts on the signed-in user
([ADR-022](../copilot/adr/ADR-022-wahoo-integration.md)). `WahooStatus` has
`configured` (the server has an encryption key), `clientId` (`null` without
stored credentials), `connected` and, from the connection, `lastSyncAt`,
`lastSyncStatus` and `lastSyncError` (an error code). Secrets and tokens are
never returned.

| Operation | Behavior |
|---|---|
| `wahooStatus` | The user's Wahoo setup. |
| `saveWahooCredentials(clientId, clientSecret)` | Stores both (required, at most 200 characters, trimmed); the secret encrypted. Refused while connected. |
| `removeWahooCredentials` | Deletes the credentials. Refused while connected. |
| `startWahooConnection(redirectUri)` | Returns Wahoo's authorization address with the scopes `user_read workouts_read`. `redirectUri` is an `http` or `https` address of at most 500 characters. |
| `completeWahooConnection(code, state)` | Checks `state` (signed, same user, ten minutes), exchanges the code and stores the encrypted tokens. A Wahoo account can be linked to one user only. |
| `checkWahooConnection` | Asks Wahoo whether the stored grant still works and returns `outcome` and `status`. `OK`: it works. `DISCONNECTED`: the grant was revoked, its tokens are unreadable, it belongs to another Wahoo account or no connection exists; an existing connection is deleted. `MISSING_PERMISSION`: reading workouts is no longer allowed. `RATE_LIMITED` and `UNAVAILABLE`: Wahoo could not answer; nothing changes. The last two and `MISSING_PERMISSION` keep the connection. |
| `disconnectWahoo` | Deauthorizes at Wahoo and deletes the connection; `deauthorized` is `false` when Wahoo could not confirm it. Imported activities and credentials stay. |
| `previewWahooSync` | Reads the whole ride list and returns the number and distance of new rides, the number of unusable ones and each possible duplicate with the matching manual activity and whether linking is preselected. Nothing about the preview is stored. |
| `importWahooSync(decisions)` | Reads the list again and imports every new ride. A decision (`wahooWorkoutId`, `LINK`, `IMPORT` or `SKIP`, with `activityId` or an optional `typeId`) settles a duplicate; an undecided duplicate waits. A decision that no longer fits is counted and not applied. All changes are saved together. |

A ride is a possible duplicate of a manual activity that starts within 24 hours
and differs by at most 10 % in distance or in duration; one activity matches
only the closest ride. Linking is preselected only for an unambiguous match on
the same local day with both distance and duration within 5 %. A sync can read
many pages, so the GraphQL execution timeout is two minutes.

Error codes: `WAHOO_NOT_CONFIGURED`, `WAHOO_NOT_CONNECTED`,
`WAHOO_CREDENTIALS_MISSING`, `WAHOO_CREDENTIALS_REJECTED`,
`WAHOO_ALREADY_CONNECTED`, `WAHOO_STATE_INVALID`, `WAHOO_SCOPE_MISSING`,
`WAHOO_ACCOUNT_ALREADY_LINKED`, `WAHOO_AUTHORIZATION_REVOKED` (Wahoo
rejected the token; the connection is removed), `WAHOO_SYNC_CONFLICT` (another
synchronization ran at the same time), `WAHOO_RATE_LIMITED` and
`WAHOO_UNAVAILABLE`.
Invalid input is a `VALIDATION_ERROR`.

## Activities and merges

| Operation | Behavior |
|---|---|
| `activities(first, after, where, order)` | Active activities, newest first (ties by `id`). Soft-deleted activities and the originals of a merged activity are never returned. |
| `createActivity(activity)` / `updateActivity(id, activity)` | Saves the editable fields (including the optional `name`, trimmed, at most 150 characters) with `bikeId`, `gadgetIds` and `tagIds`; `updateActivity` also saves the hidden originals of a merged activity. The optional `elapsedTime` (seconds) is rejected when shorter than `time`; empty means the same as `time`. Every update replaces all fields, so a client sends the stored `elapsedTime` back. The optional `tss` is rejected below 0 or above 10000, and a client sends the stored `tss` back too. `averageSpeed` is calculated, `source` is `MANUAL` for created activities. A merged activity is edited with the same input; its totals are not recalculated. |
| `deleteActivity(id)` | Soft delete (`deletedAt`); deleting a merged activity soft-deletes its originals too. |
| `mergeActivities(activityIds)` | Merges at least two of the user's active activities into a new activity with source `MERGED`; returns it. A merged activity among them is merged flat: it is removed and its originals join. An original cannot be picked directly. |
| `resetMergedActivity(id)` | Calculates time, elapsed time, distance, elevation gain, TSS, heart rate and start of a merged activity from its originals again; `null` for an unknown, foreign or not merged activity. |
| `addActivitiesToMerge(mergeId, activityIds)` / `removeActivityFromMerge(mergeId, activityId)` | Changes the originals and recalculates time, elapsed time, distance, elevation gain, TSS and heart rate of the merged activity. Remove returns `null` when fewer than two originals remained and the merge was split. An original of another merge is rejected. |
| `splitActivity(id)` | Removes the merged activity and shows its originals again. |
| `Activity.mergedActivities` | The originals of a merged activity, oldest first; empty for other activities. Originals are not returned by `activities` or `node`. |

Activity validation: `time` greater than 0, `distance` and `elevationGain` not
negative, heart rates between 20 and 250 with minimum ≤ average ≤ maximum,
`effort` from 1 to 10, `name` up to 150 characters, `description` up to 2000 characters, and a `date` no
more than one day in the future. `mood` and `wind` are integers from 1 to 5
([ADR-026](../copilot/adr/ADR-026-mood-and-wind-as-integers.md)); `typeId` is optional
([ADR-027](../copilot/adr/ADR-027-activity-types-as-user-records.md)).
Internal IDs and external Wahoo IDs are separate references, and the
synchronization must be idempotent. The frontend builds the calendar days and
weekly summaries from the activity list query.

## Garage, tags and Events

| Operation | Behavior |
|---|---|
| `bikes`, `createBike`, `updateBike`, `deleteBike` | Bicycles ordered by brand and model, with `tags`, `gadgets`, `maintenanceCycles`, calculated `totalDistance` (km) and `totalTime` (moving time in seconds) and batched `photoId`; `gadgetIds` sets the gadgets mounted on the bicycle. Deleting a bicycle clears it on its activities (soft-deleted ones included) and on its Events and deletes its photo and maintenance cycles. |
| `gadgets`, `createGadget`, `updateGadget`, `deleteGadget` | Gadgets ordered by brand and model; `bikeIds` sets the bicycles the gadget is mounted on. `totalDistance` (km) and `totalTime` (seconds) count only the activities that list the gadget, as described in [CONCEPT §3.5](CONCEPT.md#35-garage-bicycles-and-gadgets). `Gadget.photoId` is batched like `Bike.photoId`. Deleting a gadget removes its links and photo, clears it on its Events and deletes its maintenance cycles. |
| `createMaintenanceCycle`, `updateMaintenanceCycle`, `deleteMaintenanceCycle` | A cycle has exactly one of `bikeId` and `gadgetId`, a name and at least one interval greater than 0. Cycles are read through `Bike.maintenanceCycles` and `Gadget.maintenanceCycles`, with the calculated `distanceSinceService` (km), `daysSinceService` (nullable) and `status`: `OK`, `DUE_SOON`, `DUE`, `UNKNOWN` or `INACTIVE`. |
| `maintenanceCycles(status, bike, gadget, includeRelated)` | Relay connection of the caller's cycles in **urgency order**: `DUE`, `DUE_SOON`, `UNKNOWN`, `OK`, `INACTIVE`; within a status the more used interval first, then name and id. `status` defaults to every status except `INACTIVE`. At most one of `bike` and `gadget`; `includeRelated` (default `true`) adds the cycles of the gadgets mounted on the bicycle, or of the bicycles the gadget is mounted on. Default page size 100, at most 200; no `where` or `order`. A cursor holds the sort values, so a change between two pages does not skip other cycles. |
| `dueMaintenanceCycleCount` | The number of the caller's maintenance cycles whose `status` is `DUE`, calculated by the same rule; shown by the navigation badge. |
| `tags`, `createTag`, `updateTag`, `deleteTag` | Tags in alphabetical order, with an optional `color` (one of `TagColor`; empty means automatic). Names are trimmed, 1–50 characters and unique per user ignoring case (rule `NAME_TAKEN`). `usage` counts the visible activities, bicycles, gadgets and Events that carry the tag. Deleting a tag removes it from every record. |
| `activityTypes`, `createActivityType`, `updateActivityType`, `deleteActivityType` | Activity types with `name`, `color` (as for Event types) and `activityCount`, ordered and named like tags. Deleting a type clears it on its activities (hidden ones included). `ActivityInput.typeId` is optional and must be a type of the caller. |
| `eventTypes`, `createEventType`, `updateEventType`, `deleteEventType` | Event types with `name`, `color` (one of `TagColor`; gray when omitted on create, unchanged when omitted on update) and `eventCount`, ordered and named like tags. Deleting a type clears it on its Events. |
| `restoreInitialTagsAndTypes` | Adds the entries of the initial set that are missing; existing ones are not changed. |
| `events`, `createEvent`, `updateEvent`, `deleteEvent` | Events ordered by start date, latest first, with an optional `type` (`EventInput.typeId`, a type of the caller; filtered and sorted through the type), an optional `endDate` not before `startDate`, `tags` and an optional `equipment` (the `Equipment` interface: a `Bike` or a `Gadget`) set through `EventInput.bikeId` or `EventInput.gadgetId`, of which at most one may be given and which must belong to the caller. Deleting the equipment clears the link; the Event stays. |
| `me`, `updateMe` | The signed-in user (username, name, language, role, `bodyStatsChartMetrics`). `updateMe` changes name, language, password and the chart measurements; `bodyStatsChartMetrics` must list known body-stats keys (`weight`, `bodyFatPercentage`, `musclePercentage`, `waterPercentage`, `boneMass`) once each and not be empty. A field left out stays unchanged. |

## Saved views

Saved views of the grids and Dashboard Presets are stored per user. Their
`data` is an opaque JSON object (scalar `Any`) whose format and `version` the
frontend owns ([ADR-018](../copilot/adr/ADR-018-saved-views-as-opaque-jsonb.md)).
Unlike the domain lists, the list is a plain array: a page holds at most 100
views. Creating a user (`createUser`, development accounts) also saves the six
Initial presets of the `DASHBOARD` scope for them, named in their language
([ADR-019](../copilot/adr/ADR-019-initial-presets-seeded-per-user.md)); no
operation is added.

| Operation | Behavior |
|---|---|
| `savedViews(scope)` | The views of one page (`ACTIVITIES`, `EVENTS`, `BODY_STATS`, `DASHBOARD`) in the user's order; views that were never reordered follow their creation date. |
| `saveSavedView(savedView)` | Creates the view, or replaces `version` and `data` of the view with the same scope and name (names are trimmed and compared exactly); returns it. Concurrent saves are last write wins. A new view goes to the end of the order, a replaced one keeps its place. `savedView.color` (optional, one of `TagColor`) is the colour of a new view; a replaced view keeps its own. |
| `updateSavedView(id, savedView)` | Replaces `version` and `data` of the view and keeps its id and scope; returns it, or `null` when the id is unknown or belongs to someone else. `savedView` is a `SavedViewUpdateInput` (`version`, `data`, optional `name`): with a `name` (trimmed, compared exactly within the scope) the view is renamed in the same save. |
| `setSavedViewColor(id, color)` | Sets the colour (one of `TagColor`; empty means automatic) without touching the name or `data`; returns the view, or `null` when the id is unknown or belongs to someone else. |
| `deleteSavedView(id)` | Deletes the view; returns the deleted `id`, or `null`. |
| `reorderSavedViews(scope, ids)` | Puts the views of the scope in the order of `ids` and returns all of them; views that are not listed follow in their old order. Repeated and unknown ids, and ids of another scope or user, are ignored. |

Saved-view validation (`extensions.field` → `extensions.rule`):

| Field | Rule | When |
|---|---|---|
| `name` | none / `TOO_LONG` (`maxLength: 80`) | Missing / longer than 80 characters. |
| `name` | `LIMIT_REACHED` (`maxCount: 100`) | A new name in a page that already holds 100 views. |
| `name` | `NAME_TAKEN` | `updateSavedView` with the name of another view in the same page. |
| `version` | `VERSION_NOT_POSITIVE` | Below 1. |
| `data` | `NOT_OBJECT` | Not a JSON object (an array, a string, a number …). |
| `data` | `TOO_LARGE` (`maxBytes: 32768`) | Larger than 32 KB as UTF-8 JSON. |

Bicycle and gadget validation (`extensions.field` → `extensions.rule`):

| Field | Rule | When |
|---|---|---|
| `brand`, `model` | none | Missing (required). |
| `brand`, `model`, `nickname` | `TOO_LONG` (`maxLength: 100`) | Longer than 100 characters. |
| `description` | `TOO_LONG` (`maxLength: 2000`) | Longer than 2000 characters. |
| `price` | `PRICE_NEGATIVE` | Below 0. |
| `price` | `PRICE_TOO_LARGE` | Above 99,999,999.99, the largest value the database stores. A price with more than two decimals is rounded to cents. |
| `deactivationDate` | `DEACTIVATION_BEFORE_PURCHASE` | Before the purchase date. |

Maintenance cycle validation:

| Field | Rule | When |
|---|---|---|
| `bikeId` | `EXACTLY_ONE_PARENT` | Neither or both of `bikeId` and `gadgetId` are set. |
| `name` | none / `TOO_LONG` (`maxLength: 100`) | Missing / longer than 100 characters. |
| `description` | `TOO_LONG` (`maxLength: 2000`) | Longer than 2000 characters. |
| `intervalDistance` | `INTERVAL_REQUIRED` | Neither interval is set. |
| `intervalDistance`, `intervalDays` | `INTERVAL_NOT_POSITIVE` | The interval is 0 or less. |
| `lastServiceDate` | `DATE_IN_FUTURE` | More than one day after today (UTC). |

The calculated Garage fields are loaded in batches (one batch per field type
for a whole list, not one query per item). The calculation rules are in
[CONCEPT §3.5](CONCEPT.md#35-garage-bicycles-and-gadgets).

### Photo HTTP endpoints

Photo bytes stay out of GraphQL. An authenticated user uploads them as a raw
HTTP request body using the stable `uid` of the bicycle or gadget, not its Relay
global `id`. Gadgets use the same routes under `/api/gadgets/{uid}/photo`.
GraphQL gives the current `photoId` of each, or `null`. The signed-in user's own
profile picture works the same way through `PUT` and `DELETE
/api/users/me/avatar` and `User.avatarId`; an Administrator may also read the
avatars of others, but no other photo.

| Request | Behavior |
|---|---|
| `PUT /api/bikes/{uid}/photo` | Processes the upload and replaces the bicycle's one primary photo with a new image; success returns `204`. |
| `DELETE /api/bikes/{uid}/photo` | Removes the photo; success returns `204`, including when the bicycle has no photo. An unknown/foreign bicycle returns `404`. |
| `GET /api/images/{imageId}?size=200\|600\|1200\|2560` | Returns WebP with a long edge of up to 200, 600 (default), 1200 or 2560 px, `Cache-Control: private, max-age=31536000, immutable` and `X-Content-Type-Options: nosniff`. An unknown or foreign image returns `404`, another size `400` (`PHOTO_UNKNOWN_SIZE`). |

`GET` accepts only the image cookie
([ADR-036](../copilot/adr/ADR-036-image-reads-use-an-image-cookie.md)); the other
routes accept only the access token.

The app lets the user choose a JPEG, PNG or WebP file of up to 50 MiB and resizes
it before the upload. Uploads are accepted up to 20 MiB. Both limits are fixed.
The server checks the declared
type against the decoded image format, rejects malformed image data, and caps
dimensions at 10,000 per side, 64 million pixels for JPEG and 16 million for PNG
and WebP. Stable failures are JSON `{ "code": "…" }` responses:
`PHOTO_TOO_LARGE` and `PHOTO_TOO_LARGE_DIMENSIONS` (413), a disallowed declared
`PHOTO_UNSUPPORTED_TYPE` (415), and `PHOTO_EMPTY`, `PHOTO_INVALID_IMAGE`,
encoded `PHOTO_UNSUPPORTED_TYPE` or `PHOTO_CONTENT_TYPE_MISMATCH` (400).
The server applies the EXIF orientation, removes all metadata and stores no
original ([ADR-035](../copilot/adr/ADR-035-processed-images-in-postgresql.md)).

The client saves bicycle or gadget metadata through GraphQL first and uploads the
photo second. A photo failure does not roll back the mutation; the client
keeps the selected photo and retries only the HTTP upload.

## Body-Stats

Body-Stats were the first implemented area and define the pattern that the
other domain areas follow. Each entry belongs to the signed-in user.

**Identifiers.** Every `id` is a Relay global ID (an opaque string) following
[ADR-006](../copilot/adr/ADR-006-relay-global-ids.md). Clients never parse or
build it, and `node(id:)` resolves any entity that implements `Node`.

| Operation | Behavior |
|---|---|
| `bodyStats(first, after)` | Relay connection of measurements, newest first (ties by `id`); cursor paging with at most 200 per page (default 100); supports filtering and sorting. |
| `addBodyStats(bodyStats)` | Creates a measurement and returns it. |
| `updateBodyStats(id, bodyStats)` | Replaces the measurement values, including the note; returns `null` if the measurement does not exist. |
| `deleteBodyStats(id)` | Deletes the measurement; returns the deleted `id`, or `null` if it did not exist. |

**Input.** `BodyStatsInput` carries `date`, `weight`, `bodyFatPercentage`,
`musclePercentage`, `waterPercentage`, `boneMass` and the optional string
`comment` (the note, at most 2000 characters; longer is rejected with
`VALIDATION_ERROR`). A null or blank `comment` removes the note.

**Validation.** The server rejects weight and bone mass of 0 or less, any
percentage outside 0–100, and a note longer than 2000
characters. Rejections are returned in the `errors` array with the code
`VALIDATION_ERROR`; nothing is stored. The client validates the same rules
only to give early feedback.
