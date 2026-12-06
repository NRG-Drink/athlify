# Wahoo real-service verification

The Wahoo integration ([ADR-022](../adr/ADR-022-wahoo-integration.md)) is built against
Wahoo's documentation and scripted tests. Marco verified on 2026-12-06 that it works against the real Wahoo API. This page records that verification; the detail of individual steps was not written down. Settings: [`CONFIGURATION.md`](../../CONFIGURATION.md#wahoo).

## Request status

| Item | Value |
| ---- | ----- |
| Where | [developers.wahooligan.com/applications](https://developers.wahooligan.com/applications) |
| Scopes | `user_read`, `workouts_read` |
| Redirect address | `<application address>/settings` |
| Sandbox approval requested on | _not recorded_ |
| Approved on | _not recorded_ |
| Verified against the real API | 2026-12-06, by Marco: the integration works |

## Findings from Wahoo's documentation

| Topic | Finding |
| ----- | ------- |
| Sandbox rate limit | 25 requests per 5 minutes |
| Token limit | 10 tokens per user in the sandbox; connecting again repeatedly can exhaust it |
| Scopes | Only the two requested scopes are used; no write access |

## Individual points

The end-to-end check on 2026-12-06 passed. These points were not recorded one by one; add the result when a step is checked again.

- Whether `localhost` is accepted as a redirect address (the development frontend runs on `https://localhost:7096`).
- Whether Wahoo returns `state` unchanged on the callback (the connection relies on it).
- Whether refreshing a token works with the requested scopes.
- Whether the workout list contains each ride's summary, the page size of 100, the TSS field and the rate limits as assumed.

## Live checklist

Use it to repeat the check or to verify a point in detail. Stay below the rate limit and
reuse one connection instead of reconnecting.

1. Enter the client ID and secret in Settings and start the connection.
2. Confirm the redirect to Wahoo succeeds and the callback returns `code` and `state` on `/settings`.
3. Confirm the connection completes and shows the Wahoo user.
4. Run a synchronization preview and compare the listed rides with the Wahoo account.
5. Import the rides and check distance, duration, elevation and TSS of one ride against Wahoo.
6. Let the access token expire (or wait) and confirm a refresh works.
7. Disconnect and confirm Wahoo no longer lists the permission.

## Observed differences

Fill in while testing. A difference becomes an issue or a fix in `Domain/Wahoo`.

| Date | Step | Expected (documentation) | Observed | Action |
| ---- | ---- | ------------------------ | -------- | ------ |
|      |      |                          |          |        |
