# Athlify – Data Model

Technical detail documentation for the functional concept in [`CONCEPT.md`](CONCEPT.md).

The backend stores this model in PostgreSQL with EF Core migrations and
exposes it through the GraphQL API ([backend SAD](../copilot/backend/SAD.md)).
Authenticated requests determine the owner context. The frontend does not store
domain data; it keeps only column layouts and last-used page choices in the
browser. The modelling decisions are recorded in
[ADR-008](../copilot/adr/ADR-008-domain-data-model.md) (tags, merges,
equipment), [ADR-009](../copilot/adr/ADR-009-ownership-query-filters.md)
(ownership),
[ADR-010](../copilot/adr/ADR-010-activity-and-event-value-domains.md) (value
domains) and [ADR-022](../copilot/adr/ADR-022-wahoo-integration.md) (Wahoo
connection).

## Conventions

- Every entity has an internal `id` (exposed as a Relay global ID, see
  [ADR-006](../copilot/adr/ADR-006-relay-global-ids.md)), a stable `uid` and
  the system timestamps `createdAt` and `modifiedAt`. Join tables have only a
  composite key.
- Every personal record belongs to exactly one user (`userId`), directly or
  through its parent record. A record of another user behaves like a record
  that does not exist.
- External Wahoo IDs are stored separately from internal IDs.
- Enum values are stored as strings.

## Entities

- **User**: username, password hash, first and last name, language and role,
  and the measurements the Body-Stats chart shows (`bodyStatsChartMetrics`;
  empty until the user chooses, then the chart shows the weight).
  The role is an enum (`User`, `Administrator`); an Administrator retains all
  regular-user permissions and gains user-management permissions.
- **WahooCredentials**: the client ID and encrypted client secret of the
  user's own Wahoo application. At most one per user; never exposed through
  GraphQL except for the client ID.
- **WahooSkippedWorkout**: a Wahoo ride the user chose never to import. It
  stays after disconnecting.
- **WahooConnection**: a user's Wahoo connection with Wahoo user ID,
  encrypted tokens and synchronization status (last synchronization time,
  status and error).
- **Activity**: see [Activity fields](#activity-fields).
- **Merged activity**: an Activity with source `Merged` that stands for at
  least two original activities; see [Activity merges](#activity-merges).
- **Bike**: brand, model, nickname, purchase date, tags, description,
  deactivation date, price and source.
- **Image**: the optional primary photo of one bike or gadget, or the avatar of
  a user. It belongs to exactly one of them and to that user; it is not a GraphQL
  entity.
- **ImageVariant**: the WebP bytes of one size (`Thumb`, `Card`, `Full`) of an
  Image.
- **Gadget**: brand, model, nickname, purchase date, tags, description,
  deactivation date, price and source.
- **Equipment**: the API treats bikes and gadgets alike through the GraphQL
  interface `Equipment` (common fields, tags, total distance, maintenance
  cycles); the tables stay separate
  ([ADR-023](../copilot/adr/ADR-023-equipment-as-shared-abstraction.md)).
- **MaintenanceCycle**: a maintenance schedule of exactly one bike or
  gadget with `name`, `intervalDistance` (km), `intervalDays`,
  `lastServiceDate` and `description`. At least one interval is set.
- **Calculated equipment fields** (not stored, calculated per request):
  - `totalDistance` and `totalTime` of a bike and of a gadget;
  - `distanceSinceService`, `daysSinceService` and `status`
    (`MaintenanceStatus`) of a maintenance cycle.

  See [CONCEPT §3.5](CONCEPT.md#35-garage-bicycles-and-gadgets) for the
  rules.
- **BodyStats**: measurement date, weight, body-fat percentage, muscle
  percentage, water percentage and bone mass.
- **Note**: optional free text (at most 2000 characters), stored as the plain
  string column `comment` of the Body-Stats entry. There is no separate table,
  link or list; a model that gets a note later gets the same column.
- **Event**: name, type, description, tags, start date and optional end
  date. The type is optional, and so is the link to one piece of equipment:
  `bikeId` or `gadgetId`, never both (two nullable columns, as for maintenance
  cycles, [ADR-023](../copilot/adr/ADR-023-equipment-as-shared-abstraction.md)).
- **EventType**: a kind of Event defined per user, with a name (unique like tag
  names), a predefined `color` and, for the initial set, an internal
  `systemKey`
  ([ADR-027](../copilot/adr/ADR-027-activity-types-as-user-records.md)).
- **ActivityType**: a kind of ride defined per user, with a name (unique like
  tag names), a predefined `color` and, for the initial set, an internal
  `systemKey`
  ([ADR-027](../copilot/adr/ADR-027-activity-types-as-user-records.md)).
- **Tag**: a label defined per user, with an optional predefined `color`. One tag can be assigned to activities,
  bikes, gadgets and Events, so the Dashboard tag filter works across them.
  Names are unique per user, ignoring case and surrounding spaces.
- **SavedView**: a named Saved view of a grid or a Dashboard Preset with
  `scope` (`Activities`, `Events`, `BodyStats`, `Dashboard`), `name`,
  `version`, `data`, an optional `color` (one of the tag colours; empty means
  automatic) and `position` (the place in the user's order of the scope,
  0 by default; equal places follow the creation date). `data` is a JSON object stored as `jsonb`; the
  frontend owns its format and `version`, and the backend does not read it
  ([ADR-018](../copilot/adr/ADR-018-saved-views-as-opaque-jsonb.md)). A new user
  starts with six Dashboard rows (the Initial presets), which are ordinary
  rows of that user afterwards
  ([ADR-019](../copilot/adr/ADR-019-initial-presets-seeded-per-user.md)).

## Relationships

- A user owns any number of activities, bikes, gadgets, Body-Stats,
  Events, tags and Saved views, and has at most one Wahoo connection
  and one set of Wahoo credentials.
- A bike or gadget has at most one optional primary photo. The photo and its
  bike or gadget always have the same owner.
- An activity can optionally be assigned to a bike.
- An activity has at most one activity type.
- An activity can be assigned to multiple gadgets, and a gadget to multiple
  activities.
- A bike can be linked to multiple gadgets, and a gadget can be linked to
  multiple bikes.
- A maintenance cycle belongs to exactly one bike or one gadget; a bike
  or gadget can have several maintenance cycles. Selecting a cycle shows its
  current interval and service details in the Garage.
- An original activity belongs to at most one merged activity; a merged
  activity groups at least two originals.
- Activities, bikes, gadgets and Events can carry any number of tags.
- Events are not linked to activities; the Dashboard timeline relates them by
  date. An Event may be linked to one bike or one gadget.
- A Body-Stats entry has at most one note; the note lives in the entry itself.
- A soft-deleted activity remains with its deletion timestamp and is hidden from
  normal views and synchronization. A later Wahoo synchronization must not
  reactivate it.

## Activity fields

| Field              |   Editable   | Description                                          |
| ------------------ | :----------: | ---------------------------------------------------- |
| `id`*              |      No      | Unique internal identifier                           |
| `date`             |     Yes      | Date and start time                                  |
| `typeId`           |     Yes      | Optional activity type, one of the user's own        |
| `bikeId`        |     Yes      | Assigned bicycle                                     |
| `gadgetIds`        |     Yes      | Gadgets used                                         |
| `mergedIntoId`*    |      No      | Merged activity this original belongs to; set by merging |
| `time`             |     Yes      | Activity duration (moving time)                      |
| `elapsedTime`      |     Yes      | Optional start to end, stops included; not below `time` |
| `distance`         |     Yes      | Distance                                             |
| `averageSpeed`*    |      No      | Average speed calculated from time and distance      |
| `elevationGain`    | Yes/imported | Elevation gain                                       |
| `tss`              | Yes/imported | Optional Training Stress Score, 0 to 10000           |
| `name`             |     Yes      | Optional short name, at most 150 characters, trimmed |
| `description`      |     Yes      | Description or note                                  |
| `tags`             |     Yes      | The user's tags (n:m to Tag)                         |
| `heartRateMin`     | Yes/imported | Minimum heart rate                                   |
| `heartRateMax`     | Yes/imported | Maximum heart rate                                   |
| `heartRateAverage` | Yes/imported | Average heart rate                                   |
| `mood`             |     Yes      | Integer 1 (very bad) to 5 (very good)                |
| `effort`           |     Yes      | Subjective effort from 1 to 10                       |
| `wind`             | Yes/imported | Integer 1 (calm) to 5 (stormy)                       |
| `source`*          |      No      | Activity source: Wahoo, manual or merged             |
| `wahooWorkoutId`*  |      No      | External reference for Wahoo rides                   |
| `createdAt`*       |      No      | Creation timestamp                                   |
| `modifiedAt`*      |      No      | Last modification timestamp                          |
| `deletedAt`*       |      No      | Soft-delete timestamp; empty for active activities   |

An asterisk marks system or calculated data. These fields are displayed but
cannot be edited directly through the form. A Wahoo synchronization never
overwrites an entered TSS. `averageSpeed` is distance
divided by time in km/h. Athlify's own TSS calculation remains open; until it
is decided, `tss` holds what the user enters and what imported rides take over
from Wahoo. A later calculation must not replace a value the user entered;
whether to store the origin of a value is decided with that calculation.

## Activity merges

A merge is an activity of its own: an Activity with source `Merged` that holds
the values of the whole ride. The original activities stay in the same table
so that no data is lost and the Wahoo synchronization keeps matching them;
each original points to the merged activity through `mergedIntoId`, and a
named query filter (`NotMergeMember`) hides the originals from every list and
total, so only the merged activity is listed and counted
([ADR-020](../copilot/adr/ADR-020-merged-activity-as-activity-row.md)).

The merged activity starts at the earliest original's start with that
original's type, name, description, bicycle, gadgets, tags, mood, effort and wind.
Time, distance, elevation gain and TSS are the sums of the originals (a sum of
missing values stays empty), the elapsed time runs from the first start to the
last end (an original without one ends after its `time`) and is never below the
summed time, the heart rate minimum and maximum are the
extremes and the average is weighted by time. After that the merged activity
is edited like any activity; its values are recalculated only when originals
are merged, added or removed. An original belongs to at most one merge, a
merging a merged activity merges flat (its originals join the new merge),
and a merge with fewer than two originals is split. Splitting removes the merged activity and shows the
originals again; deleting the merged activity soft-deletes its originals too.

**Reset to originals** calculates time, elapsed time, distance, elevation
gain, TSS, heart rate and start from the originals again and so discards
manual edits of these values. Name, description, bicycle, tags and the other
fields stay as they are.

## Entity relationship diagram

Join tables (`ACTIVITY_GADGET`, `BIKE_GADGET` and the `*_TAG` tables) are
persistence details; the API exposes them as list fields such as
`Activity.gadgets` or `Activity.tags`.

```mermaid
erDiagram
    USER ||--o{ ACTIVITY : owns
    USER ||--o{ BIKE : owns
    USER ||--o{ IMAGE : owns
    USER ||--o{ GADGET : owns
    USER ||--o{ BODY_STATS : records
    USER ||--o{ EVENT : records
    USER ||--o{ TAG : defines
    USER ||--o{ ACTIVITY_TYPE : defines
    USER ||--o{ EVENT_TYPE : defines
    ACTIVITY_TYPE |o--o{ ACTIVITY : classifies
    EVENT_TYPE |o--o{ EVENT : classifies
    USER ||--o| WAHOO_CONNECTION : connects
    USER ||--o| WAHOO_CREDENTIALS : stores
    USER ||--o{ WAHOO_SKIPPED_WORKOUT : "never imports"
    USER ||--o{ MAINTENANCE_CYCLE : owns
    USER ||--o{ SAVED_VIEW : saves

    BIKE |o--o{ ACTIVITY : "used for"
    USER ||--o| IMAGE : "has avatar"
    BIKE ||--o| IMAGE : "has primary photo"
    GADGET ||--o| IMAGE : "has primary photo"
    IMAGE ||--|{ IMAGE_VARIANT : "stored as"
    ACTIVITY |o--o{ ACTIVITY : "merges originals"
    ACTIVITY ||--o{ ACTIVITY_GADGET : uses
    GADGET ||--o{ ACTIVITY_GADGET : "used in"
    BIKE ||--o{ BIKE_GADGET : equips
    GADGET ||--o{ BIKE_GADGET : "mounted on"
    BIKE |o--o{ MAINTENANCE_CYCLE : "maintained by"
    GADGET |o--o{ MAINTENANCE_CYCLE : "maintained by"
    BIKE |o--o{ EVENT : "concerns"
    GADGET |o--o{ EVENT : "concerns"

    TAG ||--o{ ACTIVITY_TAG : labels
    ACTIVITY ||--o{ ACTIVITY_TAG : tagged
    TAG ||--o{ BIKE_TAG : labels
    BIKE ||--o{ BIKE_TAG : tagged
    TAG ||--o{ GADGET_TAG : labels
    GADGET ||--o{ GADGET_TAG : tagged
    TAG ||--o{ EVENT_TAG : labels
    EVENT ||--o{ EVENT_TAG : tagged

    USER {
        int id PK
        uuid uid UK
        string username UK
        string passwordHash
        string firstName
        string lastName
        enum language "de | en"
        enum role "User | Administrator"
        string[] bodyStatsChartMetrics
        datetime createdAt
        datetime modifiedAt
    }
    WAHOO_CREDENTIALS {
        int id PK
        int userId FK, UK
        string clientId
        string clientSecret "encrypted"
        datetime createdAt
        datetime modifiedAt
    }
    WAHOO_SKIPPED_WORKOUT {
        int id PK
        int userId FK
        bigint workoutId "unique per user"
        datetime createdAt
        datetime modifiedAt
    }
    WAHOO_CONNECTION {
        int id PK
        int userId FK, UK
        bigint wahooUserId UK
        string accessToken "encrypted"
        string refreshToken "encrypted"
        datetime tokenExpiresAt
        datetime lastSyncAt "nullable"
        enum lastSyncStatus "Never | Success | Failed"
        string lastSyncError "nullable"
        datetime createdAt
        datetime modifiedAt
    }
    ACTIVITY {
        int id PK
        uuid uid UK
        int userId FK
        int bikeId FK "nullable"
        int mergedIntoId FK "nullable, original of a merged activity"
        datetime date "date and start time"
        int typeId FK "nullable"
        int time "duration in seconds"
        int elapsedTime "seconds incl. stops, nullable"
        double distance "km"
        double averageSpeed "calculated"
        double elevationGain "m, nullable"
        double tss "nullable"
        string name "nullable, max 150"
        string description "nullable"
        int heartRateMin "nullable"
        int heartRateMax "nullable"
        int heartRateAverage "nullable"
        int mood "1 to 5, nullable"
        int effort "1-10, nullable"
        int wind "1 to 5, nullable"
        enum source "Manual | Wahoo | Merged"
        bigint wahooWorkoutId "nullable, unique per user"
        datetime createdAt
        datetime modifiedAt
        datetime deletedAt "nullable, soft delete"
    }
    ACTIVITY_GADGET {
        int activityId PK, FK
        int gadgetId PK, FK
    }
    BIKE {
        int id PK
        uuid uid UK
        int userId FK
        string brand
        string model
        string nickname "nullable"
        date purchaseDate "nullable"
        string description "nullable"
        date deactivationDate "nullable"
        decimal price "nullable"
        enum source "Manual"
        datetime createdAt
        datetime modifiedAt
    }
    IMAGE {
        int id PK
        uuid uid UK
        int userId FK
        int bikeId FK, UK "nullable"
        int gadgetId FK, UK "nullable"
        int avatarUserId FK, UK "nullable"
    }
    IMAGE_VARIANT {
        int imageId PK, FK
        enum size PK "Thumb, Card, Full"
        int userId
        bytes data
    }
    GADGET {
        int id PK
        uuid uid UK
        int userId FK
        string brand
        string model
        string nickname "nullable"
        date purchaseDate "nullable"
        string description "nullable"
        date deactivationDate "nullable"
        decimal price "nullable"
        enum source "Manual"
        datetime createdAt
        datetime modifiedAt
    }
    BIKE_GADGET {
        int bikeId PK, FK
        int gadgetId PK, FK
    }
    MAINTENANCE_CYCLE {
        int id PK
        uuid uid UK
        int userId FK "owner of the bike or gadget"
        int bikeId FK "nullable, exactly one of bikeId or gadgetId"
        int gadgetId FK "nullable"
        string name
        double intervalDistance "km, nullable"
        int intervalDays "nullable"
        date lastServiceDate "nullable"
        string description "nullable"
        datetime createdAt
        datetime modifiedAt
    }
    BODY_STATS {
        int id PK
        uuid uid UK
        int userId FK
        datetime date
        double weight "kg"
        double bodyFatPercentage
        double musclePercentage
        double waterPercentage
        double boneMass "kg"
        string comment "note, max 2000 chars, optional"
        datetime createdAt
        datetime modifiedAt
    }
    EVENT {
        int id PK
        uuid uid UK
        int userId FK
        string name
        int typeId FK "nullable"
        int bikeId FK "nullable, not with gadgetId"
        int gadgetId FK "nullable, not with bikeId"
        string description "nullable"
        date startDate
        date endDate "nullable"
        datetime createdAt
        datetime modifiedAt
    }
    TAG {
        int id PK
        uuid uid UK
        int userId FK "unique with normalizedName"
        string name
        string normalizedName "upper case, trimmed"
        string color "nullable, predefined"
        datetime createdAt
        datetime modifiedAt
    }
    EVENT_TYPE {
        int id PK
        uuid uid UK
        int userId FK "unique with normalizedName and with systemKey"
        string name
        string normalizedName "upper case, trimmed"
        string color "predefined"
        string systemKey "nullable, initial set only"
        datetime createdAt
        datetime modifiedAt
    }
    ACTIVITY_TYPE {
        int id PK
        uuid uid UK
        int userId FK "unique with normalizedName and with systemKey"
        string name
        string normalizedName "upper case, trimmed"
        string systemKey "nullable, initial set only"
        datetime createdAt
        datetime modifiedAt
    }
    SAVED_VIEW {
        int id PK
        uuid uid UK
        int userId FK "unique with scope and name"
        enum scope "Activities | Events | BodyStats | Dashboard"
        string name "1-80 characters"
        int version "payload format, set by the frontend"
        jsonb data "JSON object, at most 32 KB"
        datetime createdAt
        datetime modifiedAt
    }
    ACTIVITY_TAG {
        int activityId PK, FK
        int tagId PK, FK
    }
    BIKE_TAG {
        int bikeId PK, FK
        int tagId PK, FK
    }
    GADGET_TAG {
        int gadgetId PK, FK
        int tagId PK, FK
    }
    EVENT_TAG {
        int eventId PK, FK
        int tagId PK, FK
    }
```

## Constraints

Rules that the diagram cannot express:

1. A merged activity has at least two originals.
2. A maintenance cycle has exactly one of `bikeId` and `gadgetId`.
3. Join tables and `mergedIntoId` only connect records of the same owner.
4. A Body-Stats entry holds at most one note, the `comment` string (max 2000 characters, validated by the API).
5. `averageSpeed` is calculated by the backend and is never client input;
   `tss` is client input from 0 to 10000 or empty. Equipment distances and maintenance status are calculated
   by the backend on read and have no column.
6. `(userId, wahooWorkoutId)` is unique for activities and `(userId,
   workoutId)` for skipped rides, which keeps Wahoo synchronization idempotent.
7. `(userId, normalizedName)` is unique for tags and for activity types, so
   names are unique per user ignoring case; `(userId, systemKey)` is unique for
   activity types.
8. Soft-deleted activities keep their links but are excluded from normal views,
   aggregates; originals of a merged activity are hidden from both.
9. A maintenance cycle has the same owner as its bike or gadget.
10. An Event's end date is not before its start date, and it has at most one of
    `bikeId` and `gadgetId` (check constraint); a maintenance cycle has
    at least one interval.
11. `(userId, scope, name)` is unique for Saved views; a scope holds at most
    100 views of a user, and `data` is a JSON object of at most 32 KB. A
    save or rename through an update changes a view by id and never creates
    another one; a name another view of the page has is refused (`NAME_TAKEN`).
12. An image belongs to exactly one bike, gadget or user avatar, each has at
    most one, and the image has the same owner.

## Delete behavior

| Deleted record | Effect |
|---|---|
| Bike | `bikeId` of its activities (soft-deleted ones included) and of its Events is cleared; its photo, links to gadgets and tags, and maintenance cycles are deleted |
| Gadget | Links to activities (soft-deleted ones included), bikes and tags, its photo and its maintenance cycles are deleted; `gadgetId` of its Events is cleared |
| Tag | Its links are deleted; tagged records remain |
| Activity type | `typeId` of its activities (hidden ones included) is cleared |
| Activity | Soft delete only (`deletedAt`); deleting a merged activity soft-deletes its originals too |
| Merged activity | Split: the merged activity is removed and its originals are shown again |
| Body-Stats entry | Its note is deleted |
| Event | Its tag links are deleted |
| Wahoo connection | Imported activities remain with source `Wahoo` |
| User | All records owned by the user, including bicycle and gadget photos, are deleted |

## Open points

- How TSS is calculated (see [open questions](CONCEPT.md#12-open-questions)).
