# ADR-017: Bicycle photos use owner-scoped PostgreSQL storage and authenticated HTTP

**Date**: 2026-11-30
**Status**: Proposed
**Deciders**: Athlify team (pending review)
**Superseded in part**: storage and reads by [ADR-035](ADR-035-processed-images-in-postgresql.md) and [ADR-036](ADR-036-image-reads-use-an-image-cookie.md)

## Context

The Garage needs one optional, replaceable primary photo per bicycle. Photos
must remain private to the bicycle owner, be included in the existing database
backup path and work with the current same-origin production deployment.
Equipment metadata is managed through GraphQL, but photos are binary data and
should not be selected with ordinary Garage queries.

## Options Considered

### Option 1: Store photo bytes in GraphQL fields

- Pros: Uses the existing client and mutation contract.
- Cons: Base64 or scalar payloads inflate binary data, mix image transfer with
  equipment mutations and make partial upload failure harder to recover from.

### Option 2: Store files outside PostgreSQL

- Pros: Keeps binary storage out of the relational database.
- Cons: Adds filesystem or object-storage configuration, deployment and backup
  concerns; ownership and cleanup must be coordinated across two stores.

### Option 3: Store one photo row in PostgreSQL and transfer bytes over HTTP

- Pros: Uses the existing database ownership and backup boundary, keeps photo
  bytes out of GraphQL and supports an independent upload/retry lifecycle.
- Cons: Photo bytes increase database size and backups; a future gallery or
  large media workload may need a different storage adapter.

## Decision

**Chosen**: Option 3. Persist one optional `BikePhoto` row per bike,
including its owner, validated content type and bytes. Provide authenticated
`GET`, `PUT` and `DELETE /api/bikes/{uid}/photo` routes using the stable
bike UID. GraphQL exposes only the batched `Bike.hasPhoto` flag.

The server accepts JPEG, PNG and WebP up to 5 MiB, checks the encoded format,
and enforces decoded dimension and pixel limits before storing the image.
Reads are owner-scoped and return `private, no-store` with
`X-Content-Type-Options: nosniff`. Unknown and foreign-owned bike UIDs use
the same not-found response.

The frontend saves bike metadata first. Photo upload or removal is a
separate operation; if it fails, the saved bike remains and the client
retries only the photo request. Each bicycle has at most one photo;
service-history records do not gain photos.

Amendment (2026-12-17, issue #317, still Proposed): gadgets get the same
treatment. A `GadgetPhoto` row per gadget, `Gadget.hasPhoto` and
`GET`, `PUT` and `DELETE /api/gadgets/{uid}/photo` follow every rule above and
share one validator (`ImageUploadReader`) with the bicycle routes. The storage
decision is unchanged; images are still stored as uploaded, without resizing,
variants or metadata stripping.

## Consequences

### Positive

- Photo access follows the existing authenticated user context and ownership
  model.
- Existing PostgreSQL backup and restore includes photo bytes.
- Garage list queries transfer only `hasPhoto`; image downloads happen only
  when a bicycle card needs its photo.
- A failed photo write does not lose a successful equipment mutation.

### Negative / Trade-offs

- Database size and backup duration grow with stored images.
- Image validation and HTTP routes add a small binary-data interface beside
  the GraphQL contract.
- Replacing PostgreSQL storage or adding galleries would require a new
  decision and a data migration.
