# ADR-023: Passwords are hashed with the ASP.NET Core PBKDF2 hasher and upgraded at login

**Date**: 2026-12-05
**Status**: Proposed
**Deciders**: Marco Ebneter (pending team review)

## Context

Passwords were stored as one unsalted SHA-256 each, so a leaked database would
make offline cracking cheap (issue 77). The new format is hard to reverse: once a
hash is rewritten, the previous release cannot verify it. Existing accounts have
to keep their passwords. The password policy allows up to 200 characters.

## Options Considered

### Option 1: ASP.NET Core `PasswordHasher` (PBKDF2-HMAC-SHA512)

- Pros: Part of the shared framework, no new package; salt, work factor and
  format version are stored in the hash; it reports when a rehash is needed.
- Cons: PBKDF2 is cheaper to attack with GPUs than a memory-hard function.

### Option 2: Argon2id

- Pros: First choice of the OWASP password storage cheat sheet; memory-hard.
- Cons: Third-party package; the project would own the hash string format and
  the rehash check.

### Option 3: BCrypt

- Pros: Well known.
- Cons: Third-party package; ignores everything after 72 bytes.

## Decision

**Chosen**: Option 1 with 220,000 iterations, the OWASP value for
PBKDF2-HMAC-SHA512 on 2026-12-05. The work factor is fixed in code
(`HashService.PasswordIterationCount`) and not bound to configuration, so no
deployment can weaken it by accident.

Legacy SHA-256 hashes still verify. A successful login rewrites a legacy or
weaker hash, only if the stored value is still the one that was verified. There
is no forced reset and no bulk conversion. An unknown username, a missing,
legacy or non-Base64 value and a wrong password each cost one key derivation, so
response times do not show which usernames exist. A damaged value that is still
valid Base64 can fail faster; the application never writes one. Refresh tokens
keep their SHA-256 hash, because they are long random values.

## Consequences

### Positive

- A leaked database no longer yields passwords cheaply for upgraded accounts.
- No schema migration, new setting or action by users.

### Negative / Trade-offs

- Rolling back to an earlier release rejects every upgraded password. Back up
  the database before deploying.
- Accounts that never sign in again, and older backups, keep SHA-256 hashes. An
  administrator can reset such a password.
- Each login attempt costs noticeably more CPU, and login is not rate limited
  yet.
- Verifying takes long enough for a password to change meanwhile. A login
  therefore stores its session only while the verified hash is still the stored
  one, under a lock on the user row, and a password change or reset writes that
  row before it revokes sessions (`PasswordChangeCommit`). Token refresh takes the
  same lock before it rotates.
- A user's own password change saves in a serializable transaction and only while
  the verified hash is still stored, so it cannot overwrite an administrator's
  reset; it fails as `CURRENT_PASSWORD_INCORRECT`. A login that upgrades the hash
  in that moment causes the same error, and trying again succeeds.
- Logout and reuse detection revoke a token family under the same user row lock,
  so a refresh running at that moment cannot leave its new token active. A role
  change and an account deletion write the user row before the tokens, which keeps
  one lock order.
- The legacy path stays until no 44-character hash is left:
  `SELECT count(*) FROM "Users" WHERE length("PasswordHash") = 44;`
