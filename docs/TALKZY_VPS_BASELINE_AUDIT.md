# TALKZY VPS Baseline Audit

Audit date: 2026-12-26
Repository: subha299das-del/TALKZY2
Audited branch: server-controlled-foundation
Audited commit: afecfd4eaf8e635f93aff468c787b2ef2755d6b8
Status: Step 1 baseline code audit completed; runtime and data verification remain open.

## 1. Scope and method

This audit inspected the current branch tree, the mobile and server package manifests, the main mobile entry point, the Express server, the PostgreSQL compatibility adapter, Appwrite integration, runtime configuration adapter, dynamic asset loader, Founder Control Center, and the existing infrastructure migration record.

Counts below are repository/static-source observations, not proof that a feature is operational or migrated. Literal source scans can miss dynamically assembled table names, aliased API calls, generated routes, and runtime behaviour. The existing app must still receive automated and device-level tests before cutover.

## 2. Repository footprint

| Area | Current observation |
|---|---:|
| Tracked files (Git tree blobs) | 437 |
| Mobile JavaScript files | 32 |
| Mobile screen/panel files matched by filename | 19 |
| Mobile assets under mobile/assets | 156 |
| Main mobile entry point | mobile/App.js — 806,491 characters / 15,223 lines |
| Server JavaScript files | 6 |
| Main Express server | server/server.js — 334,856 characters / 6,396 lines |
| Supabase migration SQL files | 197 |

The mobile app is Expo / React Native. It is not a Godot-only or HTML-only application. The main App.js is a large monolithic entry point, so migration must be incremental and regression-tested rather than a blind rewrite.

## 3. Current backend and API inventory

Static scan of server/server.js on the audited branch found:

- 171 unique literal Express route patterns (196 route registration expressions before de-duplication).
- 49 distinct literal table names passed to the compatibility client's .from() method.
- 74 distinct literal RPC names passed to .rpc().
- A PostgreSQL connection pool through the pg package.
- A compatibility client in server/neon-data-client.js that emulates a subset of the Supabase query-builder interface over PostgreSQL.

The older docs/TALKZY_INFRASTRUCTURE_MIGRATION.md recorded 118 routes, 46 tables and 72 RPCs. Those figures are stale for this branch and must not be used as the current migration totals. The current static scan is the baseline; a deeper parser/runtime inventory is still required to detect dynamic references.

## 4. Mobile-side direct-service inventory

Static scan of mobile/App.js found:

- 20 distinct literal table names used with .from().
- 2 direct RPC names: talkzy_lucky_bag_claim and talkzy_moment_send_gift.
- 15 distinct literal Realtime channel name patterns.
- The Appwrite SDK is present in mobile/package.json and imported by mobile/appwrite.js and App.js.
- The Appwrite integration currently creates email/password sessions and Google OAuth sessions, creates Appwrite JWTs, calls the TALKZY API to link the identity, and uploads profile/media files to an Appwrite Storage bucket.
- The previous infrastructure audit recorded additional aliased Supabase Auth methods and 27 mobile-side table references. The current literal scan is narrower and does not prove those dependencies have disappeared; the Auth calls must be traced through their imported client aliases and all dynamic references must be inventoried.

The mobile app also calls a separate dynamic asset manifest endpoint and a server runtime bootstrap endpoint. These are foundations, not proof that every screen or feature is controlled by the VPS.

## 5. Feature and data domains that must be preserved

The source and migration history identify these functional domains:

1. Identity, registration, login, Google OAuth, verification, password recovery, sessions and account security.
2. Profiles, user settings, privacy, notifications, user IDs and discovery.
3. Rooms, room IDs, ownership, admins, members, visitors, passwords, follows, presence, bans and kick lists.
4. Mic seats, mute controls, room voice authorization and room activity state.
5. Room chat, direct messages, message centre and realtime feeds.
6. Moments, likes, comments, follows, notifications and gifts.
7. Events, announcements, activity feeds and room activities.
8. Wallets, Gold, Diamonds, coin ledger, founder wallet, gifts, seller/recharge records, room coins and claims.
9. Wealth/Charm/Activity EXP and related level progression.
10. All active Greedy games: Royal Fruit Crown, Divine Jackpot, Lucky Elephant, Jungle Kingdom, Royal 77, Ruby Jackpot, Billionaire 9, Lucky 777, Crash Rocket and Three Patti.
11. Room games, game lobbies, shared round state and game permissions.
12. Room Treasure, trophies, room rewards, room levels and family progression.
13. Dynamic assets, CP Space, VIP/SVIP, Prop Store and other visual content.
14. Founder global settings, security controls, audit logs and server-controlled configuration.

All existing UI layouts, artwork, animations, navigation, game multipliers/timers, IDs, wallet semantics and role rules are preservation requirements. This infrastructure audit does not authorize product redesign.

## 6. Current architecture findings

### Existing pieces

- Express API and PostgreSQL compatibility layer exist.
- A VPS Docker Compose foundation exists for PostgreSQL, API, LiveKit and Caddy.
- Host preparation, firewall, backup and restore scripts exist.
- Runtime bootstrap/configuration routes and a mobile cache adapter exist.
- Dynamic asset manifest caching exists.
- Founder Control Center exists as a starting point.

### Blocking gaps before self-hosted VPS production

- Authentication is still Appwrite-backed; there is no complete VPS-native account/session system.
- Existing account identity mapping and migration are not end-to-end verified.
- The server compatibility layer still has legacy Supabase-shaped data access and expects a compatible schema/RPC set.
- Historical Supabase SQL must not be blindly applied to a clean VPS PostgreSQL database; extensions, auth/storage assumptions, policies, functions and triggers require a reviewed migration plan.
- Mobile code still contains Appwrite and direct legacy service integration. Changing only the API base URL is insufficient.
- Private VPS media upload, validation, signed access, quotas and retention are not complete.
- LiveKit is present in the deployment foundation, but production token issuance, room authorization and mobile connection are not complete.
- Runtime config is not yet the renderer for every supported screen; Founder preview/publish/rollback must be connected and tested end-to-end.
- Wallet, gifts, seller recharge, family progress and game settlement need explicit transaction/idempotency/reconciliation tests against the final VPS database.
- Production data migration, backup restoration rehearsal, load tests and cutover/rollback have not been performed.

## 7. Migration boundaries and safety rules

- Keep production services and data intact until the replacement passes acceptance tests.
- Do not merge the foundation PR or deploy/cut over without explicit approval.
- Do not remove Appwrite/Supabase/Neon/Render code until each dependency has a verified replacement and data reconciliation.
- Do not change wallet balances, IDs, game rules, UI, artwork or permissions as part of infrastructure work.
- Do not run the historical SQL migration directory wholesale on an empty VPS database.
- Do not store production secrets in Git or ask the user to post them in chat.
- Keep PostgreSQL private; expose only the required HTTPS and voice ports.
- Use off-site encrypted backups and test restores before production cutover.

## 8. Acceptance status

| Audit area | Status |
|---|---|
| Repository structure and application technology | Inventoried |
| Mobile/server package dependencies | Inspected; aliased and dynamic calls need deeper tracing |
| Express route/table/RPC literal inventory | Current static baseline recorded |
| Direct mobile table/RPC/realtime literal inventory | Current static baseline recorded; legacy auth aliases need deeper tracing |
| Feature/data-domain preservation list | Recorded |
| VPS deployment foundation | Present, validation workflow previously passed |
| Authentication migration | Not implemented/verified |
| Database schema and data migration | Not implemented/verified |
| Media migration | Not implemented/verified |
| LiveKit end-to-end integration | Not implemented/verified |
| Financial/game transaction parity | Not accepted; requires dedicated tests |
| Full device/end-to-end regression | Not completed |
| Production cutover | Not started |

## 9. Next implementation sequence

1. Build a machine-readable migration tracker for routes, tables, RPCs, storage buckets, realtime channels, auth methods and mobile call sites, with owner/status/test evidence for each item.
2. Trace all mobile Supabase/Appwrite calls including imported aliases and dynamic names; reconcile the inventory with the 197 SQL migration files.
3. Define the target PostgreSQL schema and compatibility requirements; classify each historical migration as reusable, rewrite-required or obsolete.
4. Implement VPS-native authentication and identity mapping without switching existing users until tested.
5. Port social features, media, wallet/economy, games and LiveKit in isolated, testable stages.
6. Run full regression, restore and reconciliation tests before production cutover.

This audit completes the initial code-baseline step only. It does not claim that the full VPS migration or production readiness is complete.
