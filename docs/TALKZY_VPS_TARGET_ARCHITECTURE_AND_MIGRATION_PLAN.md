# TALKZY Step 2 — VPS-native architecture and migration design

Date: 2026-12-26
Repository: subha299das-del/TALKZY2
Branch: server-controlled-foundation
Status: Architecture design prepared; implementation and source-data verification pending.

## 1. Target outcome

The rented VPS is the sole runtime authority for TALKZY application services:
- PostgreSQL on the private Docker network is the canonical database.
- The Node/Express API is the only application write path for accounts, profiles, rooms, roles, wallet, gifts, games, families, CP, events, Moments, notifications and founder controls.
- Authentication, session issuance, account status, role checks and authorization are owned by the VPS API.
- LiveKit runs on the VPS; the API issues short-lived room/participant tokens after checking TALKZY permissions.
- Private media is stored on a VPS volume and served through authenticated API routes or short-lived signed URLs.
- Realtime room/application events are published by the API through authenticated WebSocket connections. Redis may be used internally for pub/sub and rate-limit coordination, not as source of truth.
- Cloudflare is optional DNS/proxy/TLS edge only. No Cloudflare Worker/D1 dependency is required in the target runtime.
- No Cloudflare R2. No Appwrite runtime dependency. No Supabase runtime dependency. No Render/Neon runtime dependency after cutover.

The current branch contains transitional provider integrations. This document defines the target; it does not claim those integrations have already been removed.

## 2. Target service topology

```text
TALKZY Android app
  | HTTPS (api.<domain>)
  v
Cloudflare DNS/proxy (optional edge; no app data or auth authority)
  |
  v
Caddy reverse proxy / automatic TLS
  |--------------------------|
  v                          v
Node/Express API             LiveKit server
  |                          ^
  | private service calls    | short-lived JWT minted by API
  v                          |
PostgreSQL  <--- Redis ------+
  |
  +-- canonical app data, financial ledger, sessions, jobs, audit

Private media volume ---> authenticated API / expiring signed media URLs
Backup volume/offsite copy <--- encrypted PostgreSQL + media backups
```

Docker Compose services:
- db: PostgreSQL, private network only; no public port.
- api: Node API, non-root, health check, bounded DB pool.
- livekit: LiveKit SFU, only required voice ports exposed.
- caddy: public HTTPS reverse proxy for API and voice WebSocket/TLS endpoints.
- redis (planned optional): internal cache/pub-sub/rate-limit coordination only. PostgreSQL remains canonical.
- backup (planned scheduled job): encrypted, verified database and media backup workflow.

## 3. Ownership and authority rules

| Concern | Authority | Client responsibility |
|---|---|---|
| User identity and account state | VPS API + PostgreSQL | Submit credentials/OAuth result; store revocable session securely |
| Password verification | VPS API (Argon2id password hashes) | Never store plaintext password |
| Google sign-in | VPS OAuth/OIDC callback and state/PKCE validation | Launch browser and complete callback |
| Access/refresh sessions | VPS API; hashed refresh-token records in PostgreSQL | Send access token; rotate refresh token |
| IDs and sequential allocation | PostgreSQL transaction/sequence | Display server-issued ID only |
| Room roles, locks, bans, mic permissions | VPS API + PostgreSQL | Render returned permissions; never self-authorize |
| Wallet, gifts, coin seller transfers | VPS API + immutable ledger in PostgreSQL | Request operation with idempotency key; never calculate trusted balances |
| Games and payouts | VPS API + transactional game state | Render server-authoritative round/result |
| Family/room progression | VPS API + PostgreSQL | Display server-calculated progress |
| Voice access | VPS API authorizes; LiveKit enforces token grants | Join using short-lived token |
| Media | VPS media service and private volume | Upload/download via authorized API |
| Runtime UI configuration | Founder-only API and versioned config tables | Fetch, validate and cache approved config |
| Realtime | VPS-authenticated WebSocket service | Subscribe only to authorized topics |

## 4. Authentication and identity design

### 4.1 Local email/password
- Normalize email consistently and enforce unique case-insensitive identity.
- Hash passwords using Argon2id with versioned parameters.
- Return generic login errors to avoid account enumeration.
- Add rate limits, login attempt tracking, device/session records and account lock/recovery controls.
- Email verification and password reset use one-time, hashed, expiring tokens. Mail provider is a deployment setting and must be selected before production auth can be tested.

### 4.2 Google sign-in
- Use Google OpenID Connect Authorization Code flow with PKCE, state and nonce.
- VPS owns the callback URI and validates issuer, audience, signature, expiry, nonce and state.
- Link Google subject to the existing TALKZY account only after a verified and conflict-safe linking flow.
- Do not put Google client secrets in the mobile app or Git.
- Appwrite's current OAuth callback is transitional and must not be reused as the final VPS callback.

### 4.3 Sessions
- Short-lived signed access JWT containing stable TALKZY user ID, session ID and token version.
- Long-lived opaque refresh token stored only as a cryptographic hash in PostgreSQL; rotate on use and revoke on logout, password reset, account block or suspicious activity.
- Track devices and last activity; support revoke-one-session and revoke-all-sessions.
- Enforce account status and role permissions on every protected request. A valid JWT alone does not grant room/admin/founder privileges.

### 4.4 Existing account continuity
- Preserve existing Talkzy IDs; never silently allocate replacement IDs to existing users.
- Build a source identity map for each existing provider identity (Supabase Auth UID, Appwrite user ID, current TALKZY profile ID and any existing D1 identity) to one canonical VPS user.
- Resolve duplicates and orphaned identities before import. Do not merge accounts based on email alone without a verified ownership rule.
- New users receive the next sequential Talkzy ID atomically in PostgreSQL. Existing IDs are imported and uniqueness-checked before new registration is enabled.
- Do not activate VPS login for production users until password/OAuth recovery and account linking have been tested.

## 5. PostgreSQL data architecture

Use PostgreSQL schemas to separate application domains, while retaining stable names where they simplify a safe compatibility migration:

| Schema | Domain |
|---|---|
| identity | users, emails, credentials, OAuth identities, sessions, devices, verification/reset tokens |
| profile | public/private profiles, settings, privacy, preferences |
| social | friends, follows, Moments, comments, likes, notifications |
| rooms | rooms, members, admins, visitors, passwords, presence, mic seats, bans, chat, activities, music/YouTube state |
| wallet | Gold/Diamond accounts, immutable ledger, gift catalog, gift transactions, seller transfers, founder allocations |
| games | game rounds, bets, results, payouts, user history, clocks, locks, room game lobbies |
| progression | Wealth, Charm, Activity EXP, room levels, trophies, room coins, families and family progress |
| catalog | gifts, props, VIP/SVIP, CP rings and purchasable items |
| media | media metadata, ownership, visibility, checksum, quota and retention metadata |
| platform | runtime config/releases, asset manifest, feature flags, event feed, audit log, schema migration ledger |

Use UUID/internal primary keys where appropriate, but preserve user-visible Talkzy IDs and room/family ID rules. Existing table names and fields must be mapped from actual SQL and source data before deciding whether to rename or normalize them.

### Financial invariants
- Every balance-changing action is a single PostgreSQL transaction.
- Append-only ledger rows are authoritative; cached balance columns are updated in the same transaction.
- Use unique idempotency keys for client retries, seller transfers, gift sends, bets and settlement.
- Never accept client-provided balance, payout, multiplier, winner, sender identity or recipient entitlement as trusted.
- Reconcile ledger totals against imported balances before enabling writes.
- Preserve the agreed Gold/Diamond conversion, gift split, EXP ratios, history retention and seller-only recharge behaviour exactly.

### Game invariants
- All 10 Greedy games remain server-authoritative.
- Round clocks, bets, result selection and payout settlement execute server-side.
- Use row locks/serializable or carefully scoped transactional locking for bet close and settlement.
- Add unique constraints for one bet/action per idempotency key and one settlement per round.
- Do not change multipliers, timing, payout rules, game artwork or UI while migrating infrastructure.

## 6. API and mobile adapter strategy

- Keep the current API contract initially so the mobile app can move to the VPS origin without a screen rewrite.
- Introduce explicit versioned API modules by domain; do not add new business logic to a single giant server file.
- Route all mobile direct database/Auth/Storage calls through the API adapter before disabling old providers.
- Keep response shapes and error semantics compatible with existing UI.
- Use a feature/config switch for staged endpoint migration and rollback.
- Remove old SDK dependencies only after a repository-wide scan proves no active imports/calls remain.
- Remote config is for allowlisted configuration and asset references, not arbitrary remote JavaScript. Native app changes still require an APK release.

### Realtime
- Replace each Supabase Realtime channel with an explicitly named VPS topic and event schema.
- Authenticate WebSocket upgrade using a current access token; re-check room membership and role for every subscription and sensitive event.
- Support heartbeat, reconnect, sequence IDs and bounded replay where required.
- Do not use LiveKit data channels as a blanket replacement for application messaging. LiveKit is for voice/media session traffic; application events use the API realtime service.

## 7. LiveKit design

- LiveKit server runs in Docker on the VPS.
- Keep API key/secret only in VPS environment secrets.
- Add an API endpoint to request a room token; it checks room exists, user membership/visitor status, bans, password approval and current mic permissions before minting grants.
- Use short expiry, exact room name, participant identity derived from the canonical Talkzy ID and minimum grants.
- Revoke/expire grants when access is removed; use server-side participant removal for kick/ban and room closure.
- Test Android foreground/background, network switching, reconnect, mute, mic seat rules and two-user audio before production use.
- TURN/NAT and UDP reachability must be validated on the actual rented VPS/network. Do not assume a successful container start proves voice works.

## 8. Private media design (no R2)

- Store media outside the application container in a dedicated persistent volume, with a separate backup path.
- Generate opaque object IDs; never use user-supplied paths.
- Validate file type from content, size, image dimensions and ownership; strip metadata where appropriate.
- Keep private media non-public by default. Serve via authenticated API or short-lived HMAC-signed URLs.
- Add per-user quotas, retention and orphan cleanup. Preserve required profile, room, chat, Moment, CP and gift assets.
- Back up media and PostgreSQL consistently; test restore on a clean staging instance.
- Do not expose the media volume or database directly to the internet.

## 9. Migration sequence and gates

### Phase A — source and data truth (before schema build)
1. Identify authoritative live source for every domain: managed Supabase/Postgres, Neon, Appwrite, D1 and existing Render runtime.
2. Obtain schema-only and data-only exports through the user's own provider consoles/authorized integrations. No secrets are requested in chat.
3. Inspect actual database catalogs: tables, columns, types, constraints, indexes, sequences, views, triggers, functions, extensions, grants and policies.
4. Compare actual live objects with all 197 SQL migration files and classify each migration as required, superseded, rewrite-required or obsolete.
5. Generate a field-level mapping and row-count/checksum reconciliation plan.

**Gate A:** no target production schema/data import until sources and object ownership are verified.

### Phase B — VPS-native foundation
1. Pin supported Ubuntu LTS, Docker Engine/Compose, Node runtime and PostgreSQL major version.
2. Harden SSH/firewall, non-root containers, private network, TLS, secrets and monitoring.
3. Create canonical schema migration runner with checksums, lock protection and rollback/forward-fix policy.
4. Create health/readiness, structured logs, metrics, backups and restore tests.
5. Deploy staging only; keep production providers untouched.

**Gate B:** restore a clean staging database and prove API/backup/restore.

### Phase C — identity and media
1. Implement VPS local auth, Google OIDC, session rotation/revocation, recovery and account linking.
2. Import identity mapping and existing IDs.
3. Implement private media upload/download and migrate media with checksum verification.
4. Test new and existing user login, duplicate email/identity handling, profile/media ownership and account recovery.

**Gate C:** identity and media pass end-to-end tests before client auth switch.

### Phase D — data and domain APIs
Recommended dependency order:
1. Profiles/settings/security.
2. Wallet ledger, gifts and coin sellers.
3. Room core, memberships, roles, locks, presence and chat.
4. Realtime and private media.
5. Family/progression/room coins/Treasure.
6. All 10 Greedy engines and room games.
7. CP, props, VIP/SVIP, Moments, events, messages and notifications.
8. Founder controls, runtime config and asset manifest.

Each domain requires schema parity, permissions, transactional semantics, idempotency, contract tests and data reconciliation.

### Phase E — voice and client switch
1. Complete LiveKit token endpoint and participant enforcement.
2. Run two-user and multi-user voice tests.
3. Move mobile API origin and adapters behind a staged switch.
4. Run regression tests against all existing screens and game flows.
5. Gradually enable users while monitoring errors, latency and ledger consistency.

**Gate E:** user approval required before production cutover. Maintain rollback until reconciliation and soak period complete.

### Phase F — provider retirement
Only after explicit user approval and proven rollback:
- Disable writes on old source systems and perform final delta sync.
- Compare account counts, IDs, balances, ledgers, room membership, game history and media checksums.
- Retain encrypted archival backups.
- Remove Appwrite/Supabase/Neon/Render/D1 dependencies only after no production traffic or required data depends on them.
- Never delete old provider projects as part of an automated deployment.

## 10. Required tests before production

- Auth: signup, login, Google OAuth, verification, reset, refresh rotation, logout, revoke, blocked account, duplicate identity and session theft cases.
- Authorization: owner/admin/member/visitor, room password, ban, founder-only routes and cross-user object access.
- Wallet: concurrent gift sends, retries, duplicate seller transfer, insufficient funds, conversion and ledger/balance reconciliation.
- Rooms: one room per owner, create/join/leave/kick/admin role, visitor lifecycle, mic seat and presence race cases.
- Games: concurrent bet close, repeated requests, server clock drift, crash/restart recovery and exactly-once settlement.
- Realtime: unauthorized topic, revoked membership, reconnect, duplicate/out-of-order event and replay.
- Media: oversize/mime spoof/path traversal/private object access and restore.
- Voice: token scope, expired/revoked token, kicked participant, Android background/reconnect and real network NAT.
- Capacity: staged 1,000 registered-account login/session test, plus concurrent room/voice scenarios sized to the rented VPS. Account count is not equal to simultaneous voice capacity.

## 11. Current readiness and next implementation task

| Work item | Status |
|---|---|
| Static source inventory | Complete (Step 1) |
| VPS target architecture and authority model | Designed in this document |
| Live source database catalog inspection | Blocked pending authorized source access/export |
| Historical SQL semantic classification | Pending |
| Canonical VPS schema | Not started; must follow source reconciliation |
| VPS-native authentication | Not started |
| VPS media service | Not started |
| LiveKit token/participant enforcement | Not started |
| Mobile direct Supabase/Appwrite removal | Not started |
| Staging deployment | Foundation exists; full validation pending |
| Production cutover | Not started; requires explicit approval |

**Next safe implementation task:** build the target schema/migration framework and staging-only health/security foundation after Phase A confirms the authoritative source schema. Do not generate a speculative replacement schema or import the historical Supabase migrations wholesale.