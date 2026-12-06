# Athlify – User Stories

Derived from the functional software concept (`CONCEPT.md`). Prioritized using
MoSCoW (Must/Should/Could Have); acceptance criteria are the product target
even when an individual story is not fully implemented yet.

These stories describe planned and active product behavior. See the frontend
and backend SADs for the implementation status.

| ID | Module | User story | Acceptance criteria | Priority |
|---|---|---|---|:---:|
| US-01 | Auth | As a user, I want to log in so that my data is assigned to me. | Login is possible (accounts are created by an Administrator; self-registration is out of scope); after successful login the personal dashboard opens; incorrect input is reported clearly. | Must Have |
| US-01a | Auth | As the operator of a new installation, I want to create the first Administrator once so that I can sign in without a preconfigured secret. | A fresh installation shows the setup page instead of a login that cannot succeed; the setup needs the token from the server log; it works exactly once, also under concurrent requests; an initialized installation never shows it. | Must Have |
| US-02 | Activities | As a user, I want to synchronize my Wahoo rides so that my training data is imported without typing it. | Users connect with their own Wahoo app credentials, entered in Settings; new cycling rides are imported once and never changed by a later synchronization; internal and external IDs remain distinct; likely duplicates are reviewed before import; imported rides have no bicycle; soft-deleted activities are not reactivated; disconnecting keeps imported rides; synchronization errors are displayed. | Must Have |
| US-03 | Activities | As a user, I want to create, edit and delete activities manually so that I can manage data without Wahoo. | Activities are displayed in a table with direct cell editing and, on a separate page reachable through a Table | Calendar toggle, in a calendar view with day buckets and a weekly summary that use the same filters; add immediately creates a valid minimum row with a localized default description, pinned for inline completion; the list supports description search, date-range and column filters, multi-column server sorting, URL-backed query state, saved views stored per user and separate filter/table resets; cursor pages load while scrolling; all non-calculated fields are editable, including an optional elapsed time (stops included) that is never shorter than the duration, is shown in a table column hidden by default, the calendar edit dialog and the merge preview, and spans a merge from the first start to the last end; system and calculated data are marked with `*`; deletion is a soft delete; activities are merged by ticking at least two rows in the table, which creates one editable merged activity that replaces its hidden originals everywhere, the merge column is filterable and can be hidden, and a dialog with a table of the originals extends, reduces, resets and splits the merge (a ticked merged activity is merged flat); an activity belongs to at most one merge, deleting a merged activity asks for a confirmation and deletes its originals too, and every activity counts once in every total. | Must Have |
| US-04 | Activities | As a user, I want to start Wahoo synchronization directly on the Activities page so that my activity list stays current. | A visible Wahoo sync button opens a preview and starts synchronization after confirmation (without a connection it leads to Settings); the last synchronization time and error status are displayed; soft-deleted activities are not reactivated. | Must Have |
| US-05 | Dashboard | As a user, I want to see a visually appealing dashboard with Track, Fitness and Body Metrics so that I can analyze my cycling data, training load and physical development. | Track Metrics, Fitness Metrics and Body Metrics are displayed with the defined metrics; trends over time and relevant events are visible; data can be filtered by period, tags, Indoor/Outdoor and bicycle; a clear empty state appears when data is missing. | Must Have |
| US-06 | Garage | As a user, I want to manage bicycles, their primary photos and maintenance in my Garage so that I can identify each bicycle and track its use and service needs. | The responsive Garage shows due maintenance first, then Bicycles and Gadgets; a service can be logged for a maintenance cycle without editing it; bicycles can be created, viewed, edited and deleted, with one optional replaceable photo per bicycle; metadata remains saved if a photo upload fails and the photo can be retried alone; current maintenance status and last service date are visible without creating service-history records, and an unknown status says why; the navigation shows how many maintenance cycles are due, on small screens also on the menu button, and nothing when none is; each bicycle names its mounted gadgets; activities can be assigned to a bicycle. | Must Have |
| US-07 | Garage | As a user, I want to manage gadgets in my Garage so that my cycling equipment is fully documented. | Gadgets can be recorded, viewed, edited and deleted with nickname, brand, model, purchase and deactivation date, price, description and tags (tags group them; there is no separate category); a gadget can be linked to none, one or several bicycles; each gadget shows its ridden distance and most urgent maintenance state. | Must Have |
| US-08 | Body-Stats | As a user, I want to record and edit Body-Stats so that I can track personal development. | Multiple dated measurements can be stored, edited and deleted; the data remains private. | Should Have |
| US-09 | Events | As a user, I want to record events such as accidents or repairs so that they appear in the timeline of my activities. | Events contain date, type, title and description; they appear on the Events page and Dashboard. | Should Have |
| US-10 | Settings | As a user, I want to switch between German and English so that I can use the application in my preferred language. | Navigation, messages and central domain views are available in both languages. The chosen language is stored in the account and applied at the next sign-in. | Should Have |
| US-11 | Administration | As an administrator, I want to manage users while retaining the complete personal-user experience so that the local application can be administered without losing access to my own Dashboard and data. | An initial administrator account is provisioned; user administration (list, create and edit users with name, language and role, set a new password, and delete a user with all their data) is available only to administrators and enforced server-side; administrators can use the same personal Dashboard and domain functions as regular users; other users' personal data remains protected. | Must Have |

## Out-of-scope requirements

- Public project/documentation website.
- Public demo mode without a user account.
- Paid subscription.
- Group, club and social features.
- Support for sports other than cycling.

## Reference

The functional big picture, use cases and overarching requirements are in
[`CONCEPT.md`](CONCEPT.md). The other documents under `docs/concept/` contain
detailed functional specifications and technical implementation details.
