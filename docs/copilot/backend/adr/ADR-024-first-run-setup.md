# ADR-024: First-run setup derives its state from the data and is protected by an in-memory setup token

**Date**: 2026-12-06
**Status**: Proposed
**Deciders**: Marco Ebneter (pending team review)

## Context

A fresh installation outside the `Development` environment has no user, so nobody
can sign in (issue 101). The first Administrator has to be created without putting
a secret into a settings file or `.env`. A fresh instance can be reachable from the
network before its operator opens it, so a stranger must not be able to claim it.
The endpoint paths and the way "initialized" is decided are hard to change once
installations exist.

## Options Considered

### Option 1: Anonymous setup endpoint, state from the data, one-time token in memory

- Pros: No stored flag to drift from the data; no secret in configuration; the token
  needs no storage and cannot go stale across restarts; works with the existing
  PostgreSQL database and the Docker Compose stack.
- Cons: The operator has to read one log line; the token belongs to one process.

### Option 2: Initial Administrator from environment variables

- Pros: Simple and non-interactive.
- Cons: Puts a password into `.env` or a settings file, which this issue wants to avoid.

### Option 3: CLI command that creates the Administrator

- Pros: No public endpoint.
- Cons: Inconvenient in the Compose setup; needs a second entry point into the application.

## Decision

**Chosen**: Option 1.

- An instance is *initialized* once a user with the Administrator role exists. The
  answer is cached in memory because it only ever changes from false to true; the
  API already prevents removing the last Administrator.
- `SetupState` generates a 256-bit token at every start and logs it at `Warning`
  while no Administrator exists. The setup compares it in constant time and drops it
  when the setup completes.
- `GET /auth/setup/status` and `POST /auth/setup` live in the existing `/auth` group;
  the page `/setup` belongs to the web app. A repeated setup answers `409`, checked
  before the token.
- `FirstAdminCreator` saves the user and the initial saved views in the same
  transaction as the check: a process-wide gate plus a PostgreSQL advisory lock
  (`pg_advisory_xact_lock`) serialize concurrent requests, and the Administrator
  check is repeated after the lock is taken.
- After setup the user signs in on the login page; there is no direct session.

## Consequences

- No migration, no setting, no stored secret.
- The first start assumes one application process, because the token is per process;
  if the application is ever run with several replicas on a fresh database, the token
  has to move to shared storage.
- If every Administrator is removed directly in the database, the application has to
  be restarted before the setup opens again.
- The token is only as private as the log; the operator has to treat the log of an
  uninitialized instance as sensitive until the setup is complete.
- Setup does not need rate limiting; login still has none.
- The setup endpoint's existing SQLite test covers simultaneous requests within
  one process. The PostgreSQL advisory-lock integration test was removed, so the
  routine suite does not verify coordination across application processes.

## Related

- [ADR-013](ADR-013-admin-user-management.md) — Administrator rules (`LAST_ADMIN`)
- [ADR-023](ADR-023-password-hashing.md) — how the password is stored
- [`../../../CONFIGURATION.md`](../../../CONFIGURATION.md#first-start) — the operator's steps
