# Setup guide

Run Athlify from the official container image on your own computer or server.
The image comes from the
[GitHub package feed](https://github.com/NRG-Drink/athlify/pkgs/container/athlify)
(`ghcr.io/nrg-drink/athlify`). You need only Docker with Compose and the
[example compose file](examples/docker-compose.yaml): save it as
`docker-compose.yaml` in an empty folder. If the package is private, run
`docker login ghcr.io -u <your GitHub user>` once with a token that has the
`read:packages` scope.
For a bare-bones test, [`docker-compose.minimal.yaml`](examples/docker-compose.minimal.yaml)
needs only the two secrets: no healthchecks, version tag or options. It has no
HTTPS and no `127.0.0.1` binding, so use it on a trusted network only.
To build from source or to develop, see the [README](../README.md#getting-started--installation).

## Table of Contents

- [Setup guide](#setup-guide)
  - [Table of Contents](#table-of-contents)
  - [1. Set the secrets](#1-set-the-secrets)
  - [2. Start](#2-start)
  - [3. Create the Administrator](#3-create-the-administrator)
  - [4. HTTPS for a server](#4-https-for-a-server)
  - [Options](#options)
  - [Update, stop and back up](#update-stop-and-back-up)
  - [Troubleshooting](#troubleshooting)

## 1. Set the secrets

Create a `.env` file next to `docker-compose.yaml` (`docs/examples/`). These two values are required:

```env
POSTGRES_PASSWORD=choose-a-password
JWT_SIGNING_KEY=<random text of at least 32 bytes>
```

Create the key with `openssl rand -base64 48`. Keep `.env` private. Optional:
`ATHLIFY_VERSION=1.2.3` pins a version (default `latest`, `nightly` for the
newest development build).

## 2. Start

```bash
docker compose up -d
curl http://localhost:8080/health/ready
```

The second command answers `{"status":"ready"}` when the application is up. The
port is bound to `127.0.0.1`; see [HTTPS](#4-https-for-a-server) to reach it
from other devices.

## 3. Create the Administrator

A new installation has no user. Read the one-time setup token from the log; it
changes with every start until the setup is done:

```bash
docker compose logs app | grep -i "setup token"
```

Open `http://localhost:8080`, enter the token and the data of the first
Administrator, then sign in. Add other users in the user administration.

## 4. HTTPS for a server

The sign-in cookie is `Secure`, so any address except `http://localhost` needs
HTTPS in front of the application, or the sign-in is lost on reload. Run one
reverse proxy on the same host. Example Caddyfile, which also gets the
certificate:

```text
athlify.example.com {
    reverse_proxy 127.0.0.1:8080
}
```

Then uncomment `ASPNETCORE_FORWARDEDHEADERS_ENABLED: "true"` in the compose
file and run `docker compose up -d` again. Use it only
with exactly one proxy and the port bound to `127.0.0.1`; see
[Reverse proxy](CONFIGURATION.md#reverse-proxy).

## Options

The compose file lists the most used options as comments, each with its
default: Wahoo key, sign-in protection, password length, photo size, session
length and page sizes. Uncomment a line, then run `up -d` again. All options,
with valid ranges, are in
[Operational settings](CONFIGURATION.md#operational-settings). An invalid value
stops the application at start and the log names the setting. The frontend
build values (`VITE_*`) are fixed in the official image.

## Update, stop and back up

```bash
docker compose pull
docker compose up -d
docker compose down
```

`down` keeps the data in the `postgres-data` volume; never add `-v`, which
deletes the database. Back up the database before an update: the first start
of a new version applies its database changes automatically, so there is no
step in between. The commands are in
[Configuration](CONFIGURATION.md#first-start).

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `Set POSTGRES_PASSWORD in .env` or `Set JWT_SIGNING_KEY in .env` | The value is missing or `.env` is not next to the compose file |
| `pull access denied` | The package is private: `docker login ghcr.io` |
| The application stops at start and the log names a setting | An invalid option; correct it or comment it out |
| Signed out on every reload | Plain HTTP on an address other than `localhost`; see [HTTPS](#4-https-for-a-server) |
| Everyone is blocked after wrong passwords | Behind a proxy without `ASPNETCORE_FORWARDEDHEADERS_ENABLED`; see [Reverse proxy](CONFIGURATION.md#reverse-proxy) |
| No setup token in the log | An Administrator exists already, or the log is from an older start |
