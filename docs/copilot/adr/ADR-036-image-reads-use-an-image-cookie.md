# ADR-036: Image reads are authenticated by an image-only cookie

**Date**: 2026-12-26
**Status**: Proposed
**Deciders**: Athlify team (pending review)

## Context

The access token lives in JavaScript memory, so an `<img>` element cannot send
it. Photos were fetched by script and shown as blob URLs, which rules out native
lazy loading, `srcSet` and the HTTP cache.

## Options Considered

### Option 1: Keep fetching with the bearer token

- Pros: No new credential.
- Cons: Lazy loading, size selection and caching have to be rebuilt in script.

### Option 2: Signed image URLs

- Pros: No cookie.
- Cons: A link that works for anyone who has it, and a changing URL defeats caching.

### Option 3: A cookie that only reads images

- Pros: Plain `<img>` elements with all browser features.
- Cons: A second credential to set and clear.

## Decision

**Chosen**: Option 3. Sign-in and refresh set an `HttpOnly`, `Secure`,
`SameSite=Strict` cookie with `Path=/api/images`, named after the refresh cookie
with `.image` added. It holds a token with its own audience that lives as long
as the access token. Only `GET /api/images/{imageId}` accepts it, and that
route accepts nothing else; sign-out deletes it.

Because a new upload creates a new image id, responses are
`private, max-age=31536000, immutable`. When an image fails to load, the client
refreshes the session once and loads it again.

## Consequences

### Positive

- Cross-site requests cannot use the cookie, and it cannot change anything.
- Replaced photos show at once, and unchanged ones are not downloaded again.

### Negative / Trade-offs

- Images already loaded stay in the browser cache after sign-out. Reading them
  needs access to the same browser profile and the random image id.
- Like the access token, the cookie stays valid until it expires if the session
  is revoked.
