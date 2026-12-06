# ADR-022: Each user connects Wahoo with their own app credentials

**Date**: 2026-12-05
**Status**: Proposed
**Deciders**: Athlify team (pending review)

## Context

[ADR-021](ADR-021-wahoo-as-sync-provider.md) chose the Wahoo Cloud API. Wahoo uses OAuth2: calls are made in the name of
a registered application with a client ID and secret. The team decided that the connection is set up by each user and can
be changed while the application runs, from the Settings page, without a server restart.

## Options Considered

### Option 1: One application per installation, configured by the operator

- Pros: Users only click "connect"; one secret to protect.
- Cons: A change needs a restart; the operator has to obtain Wahoo's approval before anybody can connect.

### Option 2: Each user enters their own application credentials

- Pros: Configurable at runtime; no operator setup besides an encryption key; rate limits apply per user's app.
- Cons: Every user needs a Wahoo developer application; the database holds one more secret per user.

## Decision

**Chosen**: Option 2.

- A user stores a client ID and secret in Settings. The secret is encrypted and never sent back to the browser.
  Credentials cannot be changed or deleted while the account is connected.
- The only server setting is the encryption key (`Wahoo:EncryptionKey`). Secrets and tokens are encrypted with AES-GCM.
- The frontend owns the OAuth callback: Wahoo returns to `/settings?code&state`, and the signed-in app completes the
  connection with a GraphQL mutation. No plain HTTP callback endpoint is added.
- The browser supplies the redirect address (its own `/settings`). It travels inside `state`, which is signed by the
  server, bound to the user and valid for ten minutes.
- One backend module (`Domain/Wahoo`) sees secrets and tokens. It talks to Wahoo through `IWahooApi`; tests replace it with a
  scripted client.
- For the synchronization: the preview stores nothing, the import reads Wahoo again and takes every value from that
  answer (the browser only sends decisions), and a ride is imported once.

## Consequences

### Positive

- No restart and no shared application secret; the callback stays inside the authenticated app.

### Negative / Trade-offs

- Setting up a connection is much harder for a rider than a single button.
- Losing or changing the encryption key makes stored secrets and tokens unreadable; users enter their credentials and
  connect again.
- Verified end to end against Wahoo on 2026-12-06 ([Wahoo verification](../backend/WAHOO-VERIFICATION.md)); these points were assumed before and are not recorded individually: that the callback returns `state`, that `localhost` is accepted as redirect address, and
  that refreshing works with the requested scopes. For the synchronization also: that the ride list contains each
  ride's summary, the page size of 100, the TSS field and the rate limits.

## Implementation Notes

- GraphQL: [API design](../../concept/api-design.md#wahoo-connection).
- Settings: [configuration](../../CONFIGURATION.md#wahoo).
- Real-service verification: [Wahoo verification](../backend/WAHOO-VERIFICATION.md).
- The migration `AddWahooConnection` replaces the unused Strava placeholders; `AddWahooSkippedWorkouts` adds the rides
  never to import.
