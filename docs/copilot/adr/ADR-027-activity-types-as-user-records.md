# ADR-027: Activity and Event types are per-user records and optional

**Date**: 2026-12-07
**Status**: Proposed; supersedes the activity type enum and the Event type part of [ADR-010](ADR-010-activity-and-event-value-domains.md)
**Deciders**: Beat Zimmermann, Marco Ebneter (pending team review)

## Context

Activity types were a fixed enum (road, mountain, gravel, indoor). Users want
to create, rename and delete their own types, like their tags. The Dashboard
filtered Indoor/Outdoor on the enum, and the Wahoo import chooses a type.
Event types (crash, injury, illness, repair, break, goal, other) were a fixed
enum too, which also decided the colour of an Event's chart marker.

## Options Considered

### Option 1: Keep the enum and let users rename its labels

- Pros: Small change; Indoor/Outdoor and the Wahoo mapping stay as they are.
- Cons: No new types and no delete.

### Option 2: Per-user records, a type required on every activity

- Pros: Every activity keeps a type.
- Cons: Deleting a used type needs a replacement type chosen by the user, and
  the last type can never be deleted.

### Option 3: Per-user records, the type optional

- Pros: Delete works like for tags; no replacement dialog and no special rule
  for the last type.
- Cons: Every view has to show activities without a type.

## Decision

**Chosen**: Option 3.

- `ActivityType` is an owner-scoped record with a name (unique per user,
  ignoring case) and an optional internal `systemKey`
  (`road`, `mountain`, `gravel`, `indoor`) for the entries of the initial set.
- `Activity.typeId` is optional. Deleting a type clears it on the activities
  that use it, hidden ones included.
- Types carry no properties. The Dashboard replaces its Indoor/Outdoor toggle
  by a selection of any number of types; "Indoor" is an ordinary type. An
  `isIndoor` flag on every type was rejected: it asked the user to classify
  each type only to feed that toggle.
- Types and tags are listed alphabetically; the user does not order them.
- The Wahoo import maps a ride to a system key and takes the user's type with
  that key, or none. It never creates types.
- New accounts get an initial set of types and tags in their language, as with
  the Initial presets
  ([ADR-019](ADR-019-initial-presets-seeded-per-user.md)). The user can restore
  missing entries; existing ones are never changed.

Event types follow the same model:

- `EventType` is an owner-scoped record with a name, an optional `systemKey`
  and a colour from the palette of the tags (`TagColor`). A type without a
  chosen colour is gray; free colour codes are not accepted, because the
  palettes stay readable in light and dark mode.
- `Event.typeId` is optional. Deleting a type clears it on its Events, and an
  Event without a type has a neutral marker.
- The initial set holds the seven former values with their former marker
  colours. A new Event starts without a type.

## Consequences

### Positive

- Both kinds of types are managed like tags, on one page.
- Renaming a type keeps filters and the Wahoo mapping, which use ids and keys.

### Negative / Trade-offs

- "All outdoor rides" means selecting several types.
- The type filter holds record ids, so a filter, URL or Saved view can name a
  deleted type; the client drops such values.
- A renamed or translated type is not renamed back by a language change.
- No data is converted: nothing ran in production when the enums were removed.

## Implementation Notes

- `Domain/Activities/ActivityType.cs`, `Domain/Tags/InitialTagsAndTypes.cs`.
- Names and the unique rule are shared with tags in
  `Domain/Common/UserListEntry.cs` and `Domain/Common/UserLists.cs`.
- `Domain/Events/EventType.cs`; the Events type filter holds record ids too.
