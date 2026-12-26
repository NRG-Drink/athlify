# ADR-032: Telemetry goes through OpenTelemetry; the container logs JSON

**Date**: 2026-12-19
**Status**: Proposed
**Deciders**: Marco Ebneter (pending team review)

## Context

The API wrote a few plain console lines and had no traces or metrics. Issue 364
asks for the events that operations and a security review need, as structured
values, and for telemetry of ASP.NET Core, Hot Chocolate, the database and the
Wahoo `HttpClient`. In development the Aspire AppHost runs a dashboard that
receives OTLP. In production the app runs as one Docker Compose container
without a log collector of its own.

## Options Considered

### Option 1: OpenTelemetry with an OTLP exporter, JSON console in the container

- Pros: The Aspire dashboard shows logs, traces and metrics with no extra
  setup; Hot Chocolate, Npgsql and ASP.NET Core ship OpenTelemetry
  instrumentation; vendor neutral, so a later collector needs only an endpoint.
- Cons: Five OpenTelemetry packages plus `HotChocolate.Diagnostics`.

### Option 2: Serilog with sinks

- Pros: Rich formatting and many sinks.
- Cons: Replaces the `Microsoft.Extensions.Logging` pipeline that the test
  hosts assert on; traces and metrics still need OpenTelemetry.

### Option 3: Console logs only

- Pros: No packages.
- Cons: No traces or metrics, and the dashboard shows only raw console output.

## Decision

**Chosen**: Option 1.

- `Hosting/TelemetryExtensions.AddAthlifyTelemetry()` adds OpenTelemetry
  logging, metrics (ASP.NET Core, `HttpClient`, runtime) and tracing
  (ASP.NET Core without `/health`, `HttpClient`, Hot Chocolate). The Aspire
  Npgsql EF Core component adds the database spans and metrics itself.
- It exports over OTLP only when `OTEL_EXPORTER_OTLP_ENDPOINT` is set, as the
  AppHost does. Tests and the Compose container export nothing.
- Both container images (the Dockerfile and the SDK image that CI publishes)
  set `Logging__Console__FormatterName=json`. It is an environment variable,
  not `appsettings.Production.json`, because environment-specific settings
  files are git-ignored for local secrets.
- Log levels stay in `appsettings.json` per category; application log lines are
  `[LoggerMessage]` methods in one `<Area>Log` class per area.

## Consequences

- `docker compose logs app` prints one JSON object per line, readable by any
  log collector.
- A production collector can be added later by setting
  `OTEL_EXPORTER_OTLP_ENDPOINT`; no code change.
- The Wahoo `HttpClient` keeps `RemoveAllLoggers()`; its calls show up as
  spans, not as log lines.
