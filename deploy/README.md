# TALKZY VPS deployment kit

This prepares the VPS runtime. It does not complete the production migration by itself.

## Target layout

- Caddy provides HTTPS certificates and reverse proxy.
- Node 22 runs the current TALKZY Express API.
- PostgreSQL 17 is the local persistent database.
- LiveKit provides the voice media server.
- Docker volumes hold database, media mount and TLS state.

## Before renting the VPS

Choose Ubuntu 24.04 LTS (x86_64), a static public IPv4, and provider console/rescue access. For the planned app, voice and media workloads, prefer at least 4 vCPU, 8 GB RAM and 100 GB NVMe; size storage and bandwidth for media retention and concurrent voice. A smaller VPS is suitable for staging, not assumed sufficient for production. Register a domain/subdomain and point its A record to the VPS IPv4. Open TCP 22 restricted to your IP, TCP 80/443, UDP 50000-50100 and TCP 7881. Never expose PostgreSQL 5432 publicly.

## First deployment

1. Install Docker Engine and the Compose plugin on Ubuntu. Run the prepared host script with SSH_ALLOWED_CIDR set to your trusted IP/CIDR, for example: SSH_ALLOWED_CIDR=203.0.113.10/32 sudo -E bash prepare-ubuntu.sh.
2. Clone the TALKZY repository and check out the approved deployment branch.
3. In deploy/, copy .env.example to .env. Set strong unique secrets and your real domain. Keep .env private.
4. Replace the placeholder LiveKit key and secret in livekit.yaml with a unique generated key/secret pair. Keep the LiveKit secret out of Git and do not expose it to mobile clients.
5. Verify DNS points to the VPS, then run docker compose config.
6. Do not start production with an empty database. First restore a verified PostgreSQL backup containing the TALKZY schema and data, or apply the reviewed schema migration bundle. Historical SQL includes provider-specific auth/storage policies and must not be blindly executed as a complete self-hosted bootstrap.
7. Start with docker compose up -d --build; verify docker compose ps and https://YOUR_DOMAIN/api/health.
8. Configure off-site encrypted backups. Run bash backup-postgres.sh and copy the dump to a separate location. A backup only on the same VPS is not disaster recovery.
9. Test login, profiles, rooms, family, chat, wallet ledger, gifts, all games, founder controls, reconnect, media and LiveKit from a staging build before user cutover.

## Current compatibility warning

The existing backend is not yet provider-independent. server/neon-data-client.js still calls Appwrite for user session validation and media signing, and maps Appwrite users to legacy auth.users. The mobile app still contains Appwrite/Supabase client paths. This Compose stack is a deployment foundation, not proof those dependencies have been removed. Keep legacy providers available during staged migration; do not delete accounts, buckets or databases before reconciliation and rollback tests.

The PostgreSQL compatibility layer expects the existing TALKZY schema, RPCs, extensions and tables. Obtain and validate a consistent database dump before VPS cutover. The checked-in SQL history has 197 migrations and includes provider-specific objects; it needs migration audit and controlled import.

## LiveKit note

LiveKit is included as a service but is not yet the authoritative production voice path. Before exposing it, implement API-side token minting after validating TALKZY identity, room membership, bans, role, seat and mic permissions. Use TLS/WSS externally and test UDP reachability. Never give clients the LiveKit API secret.

## Operational commands

- Status: docker compose ps
- Logs: docker compose logs -f api
- Restart API: docker compose restart api
- Backup: ./backup-postgres.sh
- Stop without deleting data: docker compose down
- Never use docker compose down -v on production; it deletes volumes.

## Still required before production

- VPS-native registration/login, verification, Google OAuth, password reset, rotating refresh sessions and revocation.
- Stable mapping of existing TALKZY IDs and legacy account records.
- Replacement of Appwrite/Supabase auth, realtime and media calls.
- Audited schema import, RPC parity and data reconciliation.
- Transactional wallet/gift/game ledger and idempotency verification.
- LiveKit token service and production network tests.
- Private media API, quotas, retention, validation and backups.
- Runtime schema renderer across approved app screens and founder preview/publish/rollback.
- Full Android build and end-to-end regression suite.

No production secrets belong in Git. Do not delete provider data until migration acceptance checks pass.

## VPS schema migration framework (staging only)

A separate provider-neutral migration folder now exists at server/vps-migrations/. It is deliberately separate from the historical supabase/migrations/ directory and the existing compatibility migrations.

The runner:
- takes a PostgreSQL advisory lock so two deploys cannot apply the same schema changes concurrently;
- applies timestamped SQL files in filename order, one transaction per file;
- records SHA-256 checksums and refuses to silently accept edits to an already-applied migration;
- does not run during API startup.

After source-schema reconciliation, configure DATABASE_URL for a disposable staging database and run from server/:

```sh
npm ci
npm run migrate:vps
npm test
```

The initial migration only creates empty domain namespaces. It does not create or import application tables and is not a production bootstrap. Do not run it against a production database until a verified backup exists and the target schema plan has been approved.
