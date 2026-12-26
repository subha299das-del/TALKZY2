# TALKZY Server-Controlled Platform — Implementation Plan

Status: foundation plan; not a claim of completed migration.

## Product goal

TALKZY's installed mobile application should become a stable runtime shell. App configuration, feature availability, supported screen composition, content, assets, pricing, game settings, rewards, and permissions should be delivered by authenticated server APIs. The Founder/Admin Control Center publishes versioned changes. Clients fetch changes at launch, on foreground, and through push/realtime invalidation, then apply them without an APK rebuild whenever the installed runtime already supports the requested component or capability.

A new APK remains necessary only for new native capabilities, permission changes, native SDK changes, or runtime capabilities not present in the installed shell. The system must never download or execute arbitrary native code.

## Existing repository and infrastructure facts (2026-12-26)

- Mobile app is Expo / React Native under `mobile/`, not a Godot or HTML-only app.
- Backend code is under `server/`; current server uses Express and PostgreSQL via `server/neon-data-client.js`.
- Appwrite auth integration exists in `mobile/appwrite.js`, but repository migration notes say mobile still has legacy Supabase auth/data/realtime/storage calls and Appwrite-to-TALKZY identity linking is not end-to-end verified.
- `mobile/DynamicAssets.js` already downloads a versioned asset manifest and caches assets locally.
- `mobile/FounderControlCenter.js` already provides a starting point for founder-managed settings/assets.
- Cloudflare Worker `talkzy-api` is deployed and has a D1 binding named `DB`, a Hyperdrive binding named `HYPERDRIVE`, and workers.dev hostname `talkzy-api.talkzy.workers.dev`.
- Existing migration notes identify a large legacy surface: 46 tables, 72 RPCs, 118 routes, 189 SQL migration files, plus direct mobile database/auth/realtime/storage dependencies. These must be migrated and verified by inventory, not assumed complete.
- The Worker identity/profile/settings foundation is documented as implemented but not yet end-to-end tested.
- Do not enable Cloudflare R2.
- The final production system must not depend on Supabase, Neon, Appwrite or Render. Database and authentication will be self-hosted on the rented VPS. Cloudflare can remain optional for DNS/CDN/proxying. Existing Neon/Appwrite/Supabase adapters are transitional and must not be removed until their data and identity mappings have been migrated and verified.
- Preserve existing screen layouts, navigation, artwork, animations, game rules, wallet semantics, room roles, IDs, and all previously approved TALKZY product rules unless the founder explicitly requests a product change.

## Target architecture

1. **Mobile runtime shell (Expo / React Native)**
   - Contains native capabilities, secure session handling, a typed component registry, navigation primitives, supported interaction handlers, local cache, and compatibility/version checks.
   - Renders server-authored screen trees only from an allow-listed schema. No arbitrary JS/eval/downloaded native modules.
   - Keeps a last-known-good configuration and assets for offline/temporary outage behaviour.
2. **VPS API gateway (Node.js / Express)**
   - The VPS becomes the single public API origin behind Nginx and HTTPS. Mobile API origin is environment-configurable so it can be switched when the VPS is rented.
   - Verifies self-hosted access/refresh sessions; enforces account status, roles, rate limits, schema validation, idempotency and audit logging.
   - Exposes versioned bootstrap/config, screen schema, feature flags, asset manifest, and domain API routes.
   - Uses a local PostgreSQL connection pool. Cloudflare may remain optional for DNS/CDN/proxying, not as a required application backend.
3. **Self-hosted PostgreSQL on the VPS**
   - The sole authoritative store for identities, profiles, wallet ledger, gifts, rooms, families, messages, game state/history, moderation, configuration versions and audit events.
   - All coin/gift/game settlement must be transactional, server-calculated, idempotent and auditable.
4. **Self-hosted authentication and media on the VPS**
   - The VPS owns signup/login, Google OAuth, verification, refresh-token rotation, session revocation and account recovery. Media is stored on private VPS storage and served through short-lived signed URLs. Do not require Appwrite or Supabase after cutover.
5. **LiveKit on the user's VPS**
   - Voice-room media plane. The VPS API issues short-lived room-scoped LiveKit tokens after checking TALKZY membership/role/ban/seat rules.
6. **Founder Control Center**
   - Existing in-app founder panel plus a separate owner-only web dashboard.
   - Only the founder's verified identity can publish global UI/config changes. Room owners/admins can only manage their own authorized room settings.
   - Supports draft, preview, validation, publish, rollback, audit history and staged rollout.

## Server-controlled capability contract

Every published release is versioned and includes:
- `configVersion`, `minRuntimeVersion`, `schemaVersion`, `publishedAt`.
- Feature flags and per-platform/rollout targeting.
- Screen definitions composed only from registered components and approved props.
- Navigation/menu visibility and ordering, constrained by the runtime's navigation allow-list.
- Theme tokens, text labels, banners, remote asset references, animation references and content feeds.
- Business settings: prices, thresholds, limits, rewards, schedules, game parameters and feature availability.
- Permission policy identifiers; server endpoints independently enforce the actual permissions.
- Rollback pointer and integrity metadata.

The server may change values and compose supported components. It may not grant itself or a user permissions by UI configuration alone. All sensitive rules are enforced again by the API.

## No-APK-change boundary

Can be changed remotely when supported by the runtime:
- Prices, rewards, limits, game parameters, labels, banners, feature switches.
- Screen composition from the registered component catalogue.
- Menus, card order, themes, icons, images, Lottie/approved animation assets.
- Server-owned content, event feeds and room/family settings.

Requires a new native build:
- New native SDKs, new Android permissions, new platform integrations, new native modules, or component types not shipped in the runtime.
- Security/runtime upgrades that cannot be delivered as data/configuration.
- Breaking protocol changes outside the client's compatibility range.

Do not implement arbitrary remote JavaScript execution or executable plugin downloads.

## Migration phases and acceptance gates

### Phase 0 — Baseline and safety
- Inventory every mobile direct Supabase/legacy API/auth/realtime/storage call and every backend route/table/RPC.
- Record current API contracts, screen behaviour, product rules and feature dependencies.
- Add a migration tracker with states: pending, implemented, tested, cutover, retired.
- Keep production services intact until the replacement passes end-to-end tests and rollback is ready.

### Phase 1 — Server-driven runtime foundation
- Add typed schema validation and a fixed component registry to the mobile shell.
- Add bootstrap/config/screen-schema/feature-flag/asset-manifest endpoints to the Worker.
- Add versioned configuration storage, publish/rollback, ETag caching, compatibility checks and audit log.
- Connect Founder Control Center to draft/preview/publish/rollback.
- Prove remote change of a harmless banner, label, theme token and supported screen composition without rebuilding the APK.

### Phase 2 — VPS identity and account
- Implement self-hosted signup/login, secure password hashing, email verification/OTP, Google OAuth, refresh-token rotation, session restore and revocation.
- Complete unique Talkzy ID allocation and profile/settings APIs in VPS PostgreSQL.
- Verify founder identity using immutable account mapping, not a client-supplied ID or email-only UI flag.
- Migrate existing Appwrite/Supabase identities and sessions safely; remove old auth adapters only after two-device end-to-end tests pass.

### Phase 3 — Core social platform
- Migrate profiles, discovery, rooms, membership, room settings/passwords, admins, visitors, presence, mic seats, chat, messages, Moment, events and media.
- Preserve room owner/admin/member/visitor permissions and all existing room behaviours.
- Replace direct mobile Supabase reads/writes and realtime subscriptions with Worker APIs plus authenticated realtime transport.

### Phase 4 — Wallet and economy
- Migrate wallets, coin/diamond ledgers, gifts, coin seller recharge records, room coins, claims, Lucky Bag and related history.
- Require atomic transactions, idempotency keys, append-only ledger entries, server-side balances and reconciliation.
- Never trust client-calculated balances, payouts, EXP or recharge confirmation.

### Phase 5 — Games
- Migrate all ten active Greedy games and room games to server-authoritative state, rounds, bets, results, settlement and history.
- Preserve the approved game rules, multipliers, timers and visual artwork.
- Verify simultaneous players, duplicate requests, reconnects and server restarts.

### Phase 6 — Live voice and media
- Deploy and secure LiveKit on VPS with TLS/WSS, TURN as needed, token issuance through the VPS API and room authorization.
- Implement private VPS-backed media storage, upload limits, signed access, backups and retention policies.
- Test Android background/foreground, reconnect, mute/seat controls and room capacity.

### Phase 7 — Cutover and retirement
- Run parallel read/verification where safe; do not double-write financial operations.
- Test owner/admin/member/visitor cases, two or more devices, offline cache, network loss, rollback and abuse limits.
- Switch feature groups one at a time. Retire old Supabase/Neon/Appwrite/Render paths only after all inventory items are tested and production data is reconciled.
- Publish an end-to-end audit and keep a documented rollback route.

## Required tests

- Configuration schema rejects unknown components/unsafe props and incompatible runtime versions.
- Only founder can publish global app configuration; every publish and rollback is audited.
- A config publish is visible on an existing install without APK rebuild.
- Invalid config never replaces the last-known-good config.
- Every financial mutation is atomic, idempotent and server-authoritative.
- Room role and access rules are enforced by API regardless of what the UI displays.
- Two-user and multi-device tests cover realtime, room state, wallet and games.
- No production code path depends on Supabase after cutover.

## Immediate next implementation target

Implement Phase 1 first on a dedicated branch: Worker-backed versioned app bootstrap/configuration and a safe mobile runtime adapter. Do not change the production API or migrate financial data as part of this first step. Add automated contract tests and a documented preview/publish/rollback path before connecting every screen.


## Implementation progress — 2026-12-26

- Added `mobile/api-config.js` so the runtime bootstrap API origin is configured independently from the Appwrite authentication module. The origin is selected with `EXPO_PUBLIC_API_BASE_URL` and must be HTTPS.
- Connected `useServerRuntimeConfig()` to the root mobile app so it fetches/caches the published runtime at startup, app foreground and its refresh interval; the Founder Control Center now displays the last received runtime version.
- This is a runtime bootstrap integration only. It does **not** yet make every screen, wallet operation, login flow, game or media upload VPS-controlled.
- The existing backend still contains Appwrite identity validation and a PostgreSQL compatibility layer, and its current database setup is transitional. Do not deploy it as a fully self-hosted VPS product yet. The next required work is self-hosted auth/session implementation, direct VPS PostgreSQL schema compatibility, private media migration, and wiring validated server configuration into supported screen components.
- No production services were changed, no legacy provider was deleted, and no database migration was applied to a live environment.
