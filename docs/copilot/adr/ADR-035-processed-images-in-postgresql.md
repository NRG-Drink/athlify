# ADR-035: Images are processed on the server and stored in several sizes in PostgreSQL

**Date**: 2026-12-26
**Status**: Proposed
**Deciders**: Athlify team (pending review)

## Context

Bicycle and gadget photos were stored as uploaded, including EXIF metadata such
as the GPS position, every view downloaded the full file, and large phone photos
were rejected. Avatars will need the same handling
([issue #345](https://github.com/NRG-Drink/athlify/issues/345)). This record
supersedes the storage part of
[ADR-017](ADR-017-bicycle-photo-storage-and-transport.md).

## Options Considered

### Option 1: Store the upload and resize on request

- Pros: Keeps the original; new sizes need no new upload.
- Cons: Needs a cache, keeps metadata and costs CPU on reads.

### Option 2: Process once at upload and store the sizes in the database

- Pros: One backup and ownership boundary; reads are a single lookup.
- Cons: No original is left; a new size cannot be made from anything larger than 2560 px.

### Option 3: Files or object storage

- Pros: Keeps binary data out of the database.
- Cons: A second store to configure, back up and clean up, for about 300 KB per image.

## Decision

**Chosen**: Option 2. The server decodes an upload, applies its EXIF
orientation, converts it to sRGB and stores WebP copies with a long edge of
200, 600, 1200 and 2560 px without upscaling. Metadata and the original are not kept.
The first three follow the widths the UI shows at screen scalings of 100 to 300 %;
the largest serves an enlarged view. A size is named by its long edge, so it does
not depend on where the UI uses it.
An `Image` row belongs to exactly one owner through a nullable foreign key per
kind of owner and a check constraint, so the database cascade still removes it.
An `ImageVariant` row holds the bytes of one size. A new upload creates a new
image.

Uploads are limited to 20 MiB, 10,000 px per side, 64 million pixels for JPEG
and 16 million for PNG and WebP. JPEG and WebP are decoded at reduced size, and
at most two images are decoded at a time.

No storage interface is added while the database is the only store; all image
reads and writes are in `Domain/Images/`. Move to files or object storage when
images dominate the database backup (several GB), more than one backend
instance runs, or larger media such as activity photos are added.

## Consequences

### Positive

- Every view loads only the size it shows.
- Stored images carry no location or camera data.
- Phone photos of 48–50 million pixels are accepted.

### Negative / Trade-offs

- A badly chosen photo can only be replaced, not reprocessed.
- The migration drops the earlier photo tables without converting them. This was
  accepted because no production data existed.
