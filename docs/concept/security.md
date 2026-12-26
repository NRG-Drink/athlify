# Athlify – Security Requirements

Technical detail documentation for the functional concept in [`CONCEPT.md`](CONCEPT.md).

These are target security requirements.

## Authentication and authorization

- The first Administrator is created by a one-time first-run setup, which is
  possible only while no Administrator exists. A setup token, generated in
  memory at every start and written to the server log, protects it against a
  stranger who reaches a fresh installation first. The comparison is
  constant-time; the token stops working when setup completes.
  See [ADR-024](../copilot/backend/adr/ADR-024-first-run-setup.md).
- Login with username and password.
- Repeated failed sign-ins are rejected for a limited time: per account and
  client address, and per client address across accounts, never per account
  alone, so that nobody can lock out another user from elsewhere. Unknown
  accounts are treated like existing ones. Wrong setup tokens count towards the
  address limit.
- Short-lived access token and revocable refresh token.
- Role-based permissions for user administration. Administrators retain all
  permissions available to regular users and gain additional user-management
  permissions.
- Check user ownership for every personal resource
  ([ADR-009](../copilot/adr/ADR-009-ownership-query-filters.md)).
- A signed-in user changes their own name, language and password only through
  the self-service `updateMe` mutation. It takes no user id and cannot change
  role or username. A password change requires the current password and
  revokes all of the user's refresh tokens, so every device signs in again.
- Administrators list, create and edit users (name, language, role) and set a
  new password for a user. The administrator who sets a password knows it, so
  the user should change it in the settings afterwards. The role is checked in
  the database on every administration request, an administrator cannot change
  their own role, and the last administrator cannot be demoted. A role change
  or password reset revokes the user's refresh tokens. User management shows
  accounts only and never grants access to another user's personal records.
- Administrators can delete a user. This permanently removes the account and
  all of its data (activities including deleted ones, bicycles, gadgets, tags,
  bicycle and gadget photos, maintenance cycles, Events, Body-Stats, Wahoo credentials
  and connection, and sessions) and cannot be undone.
  Nobody can delete their own account.

## Search engines and crawlers

- The application is private and must not be indexed or archived by search
  engines or AI crawlers.
- `robots.txt` disallows every path for every crawler.
- Every response carries `X-Robots-Tag: noindex, nofollow, noarchive`,
  including errors, 401 answers, API, GraphQL, health, static files and photos.
- The application shell carries `<meta name="robots" content="noindex, nofollow, noarchive">`.
- The shell is served only for extension-less paths outside `/api` and
  `/graphql`; other unknown paths answer 404, so `/sitemap.xml` or
  `/llms.txt` never return the shell.
- Per-crawler rules, a sitemap and structured data are not provided.

## Protection of personal data

- New and changed passwords are stored only as salted, deliberately slow hashes.
  A password stored in the earlier unsalted format keeps that form until the
  user's next successful login rewrites it
  ([ADR-023](../copilot/backend/adr/ADR-023-password-hashing.md)).
- Wahoo client secrets and tokens are encrypted with AES-GCM using a key that
  only the server configuration holds. They are never returned to the browser
  or written to logs.
- The OAuth `state` is signed, bound to the signed-in user and expires after
  ten minutes. A Wahoo account can be linked to only one Athlify user.
- Deleting a user also tries to revoke the access at Wahoo; a failure there
  does not block the deletion.
- Wahoo's API agreement requires deleting a user's data on revocation; keeping
  imported rides after disconnecting is an accepted deviation
  ([ADR-021](../copilot/adr/ADR-021-wahoo-as-sync-provider.md)).
- Wahoo's agreement also does not allow changing its data. Imported rides stay
  fully editable; the team accepts this deviation for the school project, and it
  must be reconsidered before any other use
  ([ADR-021](../copilot/adr/ADR-021-wahoo-as-sync-provider.md)).
- Communication is encrypted.
- Inputs are validated server-side.
- Bicycle and gadget photo reads, uploads and removal require authentication and enforce
  the owner's context. Unknown and foreign-owned records both return `404`;
  uploads accept only decoded JPEG, PNG or WebP content within the documented
  byte and pixel limits, and all metadata is removed.
- Photos are read with an `HttpOnly`, `SameSite=Strict` cookie that no other route
  accepts ([ADR-036](../copilot/adr/ADR-036-image-reads-use-an-image-cookie.md)).
  They are served with `Cache-Control: private, max-age=31536000, immutable` and
  `X-Content-Type-Options: nosniff`.
- An avatar is readable by its user and by Administrators; no other photo of
  another user is readable by anyone.
- Rate limiting protects login and synchronization from abuse. For login, see
  the limit under [Authentication and authorization](#authentication-and-authorization).
- CORS, XSS, CSRF and SQL injection protection must be addressed as
  appropriate to the selected implementation.
- UI filters are not an authorization boundary; every personal query,
  mutation and synchronization must enforce the authenticated owner context
  server-side.
