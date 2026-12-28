# TALKZY infrastructure migration — working record

Updated: 2026-12-13

## Non-negotiable scope
This is an infrastructure-only migration. Do not change mobile screen layouts, colors, navigation, game assets, animations, game rules, multipliers, betting windows, round clocks, wallet semantics, room roles/permissions, or user-visible behaviour. Existing production Supabase, Render and Appwrite resources remain intact until the replacement passes end-to-end verification. Free tiers only; no billing activation and no paid services. Cloudflare R2 is excluded because enabling it requires billing activation in this account.

## Replacement foundation (created)
- Appwrite project: `talkzy-backup` (Singapore).
- Appwrite TablesDB database: `talkzy_backup_data`.
- Appwrite Storage bucket: `talkzy_backup_media`.
- Cloudflare D1 database: `talkzy-data` (`7ce7e625-b80f-4991-b541-25f75ae77d2f`).
- Cloudflare Worker: `talkzy-api`, bound to D1 as `DB`.
- D1 identity foundation: `talkzy_accounts`, `talkzy_profiles`, `talkzy_user_settings`, `talkzy_schema_migrations`.
- D1 migration inventory table: `talkzy_migration_inventory`.
- Worker currently exposes root status and read-only `/health`, `/ready`, `/migration-status` endpoints. It is NOT yet a production application API and has no login/session or app feature routes.

## Existing backend inventory (source: main branch)
The current `server/server.js` audit found:
- 46 distinct Supabase tables accessed by the server.
- 72 distinct Supabase RPC functions called by the server.
- 118 distinct Express routes.
- 3 distinct Supabase Storage buckets used by server code.
- 189 SQL migration files in `supabase/migrations`.

### Tables referenced by the current server
- `talkzy-room-chat`
- `talkzy-room-music`
- `talkzy-rooms`
- `talkzy_coin_ledger`
- `talkzy_community_activity_subscriptions`
- `talkzy_config`
- `talkzy_crash_rocket_bets`
- `talkzy_crash_rocket_cashouts`
- `talkzy_crash_rocket_rounds`
- `talkzy_crash_rocket_settings`
- `talkzy_founder_wallet`
- `talkzy_greedy_win_announcements`
- `talkzy_official_events`
- `talkzy_profiles`
- `talkzy_room_activities`
- `talkzy_room_activity_contributions`
- `talkzy_room_activity_invites`
- `talkzy_room_admins`
- `talkzy_room_chat_bans`
- `talkzy_room_chat_clears`
- `talkzy_room_coin_accounts`
- `talkzy_room_coin_rules`
- `talkzy_room_follows`
- `talkzy_room_gift_transactions`
- `talkzy_room_kicklist`
- `talkzy_room_members`
- `talkzy_room_messages`
- `talkzy_room_mic_controls`
- `talkzy_room_mic_seats`
- `talkzy_room_music_state`
- `talkzy_room_passwords`
- `talkzy_room_presence`
- `talkzy_room_settings`
- `talkzy_room_support_candidates`
- `talkzy_room_support_reward_rules`
- `talkzy_room_visit_events`
- `talkzy_room_visitors`
- `talkzy_room_youtube_state`
- `talkzy_rooms`
- `talkzy_security_blocks`
- `talkzy_security_devices`
- `talkzy_security_events`
- `talkzy_three_patti_bets`
- `talkzy_three_patti_presence`
- `talkzy_three_patti_rounds`
- `talkzy_wallets`

### RPCs referenced by the current server
- `create_community_activity`
- `talkzy_add_room_admin_atomic`
- `talkzy_billionaire9_get_history`
- `talkzy_billionaire9_get_state`
- `talkzy_billionaire9_spin`
- `talkzy_clear_room_messages_atomic`
- `talkzy_close_room_atomic`
- `talkzy_control_mic_seat_atomic`
- `talkzy_crash_rocket_cashout`
- `talkzy_crash_rocket_get_state`
- `talkzy_crash_rocket_place_bet`
- `talkzy_crash_rocket_record_second`
- `talkzy_crash_rocket_start_round`
- `talkzy_create_room_atomic`
- `talkzy_delete_room_music_atomic`
- `talkzy_divine_jackpot_get_daily_top_winners`
- `talkzy_divine_jackpot_get_history`
- `talkzy_divine_jackpot_get_state_for_user`
- `talkzy_divine_jackpot_spin`
- `talkzy_join_room_atomic`
- `talkzy_jungle_kingdom_advance_round`
- `talkzy_jungle_kingdom_get_daily_top_winners`
- `talkzy_jungle_kingdom_get_history`
- `talkzy_jungle_kingdom_get_state`
- `talkzy_jungle_kingdom_place_bet`
- `talkzy_jungle_kingdom_set_next_special`
- `talkzy_kick_room_member_atomic`
- `talkzy_leave_mic_seat_atomic`
- `talkzy_lucky777_get_history`
- `talkzy_lucky777_get_state`
- `talkzy_lucky777_spin`
- `talkzy_lucky_elephant_advance_round`
- `talkzy_lucky_elephant_get_daily_top_winners`
- `talkzy_lucky_elephant_get_history`
- `talkzy_lucky_elephant_get_state`
- `talkzy_lucky_elephant_place_bet`
- `talkzy_lucky_elephant_set_next_special`
- `talkzy_remove_room_admin_atomic`
- `talkzy_remove_room_member_atomic`
- `talkzy_room_activity_gift_send`
- `talkzy_room_coin_claim`
- `talkzy_room_exit_atomic`
- `talkzy_room_gift_send`
- `talkzy_room_level_process_expiry`
- `talkzy_room_presence_ping_atomic`
- `talkzy_room_treasure_get_state`
- `talkzy_room_visitor_ping_atomic`
- `talkzy_royal77_get_history`
- `talkzy_royal77_get_state`
- `talkzy_royal77_spin`
- `talkzy_royal_fruit_advance_round`
- `talkzy_royal_fruit_get_daily_top_winners`
- `talkzy_royal_fruit_get_history`
- `talkzy_royal_fruit_get_state_for_user`
- `talkzy_royal_fruit_place_bet`
- `talkzy_ruby_jackpot_advance_round`
- `talkzy_ruby_jackpot_get_daily_top_winners`
- `talkzy_ruby_jackpot_get_history`
- `talkzy_ruby_jackpot_get_round_winners`
- `talkzy_ruby_jackpot_get_state`
- `talkzy_ruby_jackpot_place_bet`
- `talkzy_security_check_rate_limit`
- `talkzy_send_room_message_atomic`
- `talkzy_set_mic_mute_atomic`
- `talkzy_set_room_member_role_atomic`
- `talkzy_set_room_mic_count`
- `talkzy_take_mic_seat`
- `talkzy_three_patti_advance`
- `talkzy_three_patti_place_bet`
- `talkzy_update_room_music_atomic`
- `talkzy_update_room_settings_atomic`
- `talkzy_visit_room_atomic`

### Storage buckets referenced by the current server
- `talkzy-room-chat`
- `talkzy-room-music`
- `talkzy-rooms`

### API route patterns referenced by the current server
- `/api/admin/login`
- `/api/admin/security/blocks`
- `/api/admin/security/blocks/:blockId`
- `/api/admin/security/devices`
- `/api/admin/security/events`
- `/api/community-activities`
- `/api/community-activities/:activityId/invites`
- `/api/community-activities/:activityId/subscribe`
- `/api/config`
- `/api/discover/activities`
- `/api/discover/big-wins`
- `/api/events`
- `/api/events/live`
- `/api/events/management-access`
- `/api/games/billionaire9/history`
- `/api/games/billionaire9/spin`
- `/api/games/billionaire9/state`
- `/api/games/billionaire9/top-winners`
- `/api/games/crash-rocket/bet`
- `/api/games/crash-rocket/cashout`
- `/api/games/crash-rocket/history`
- `/api/games/crash-rocket/state`
- `/api/games/crash-rocket/top-winners`
- `/api/games/divine-jackpot/history`
- `/api/games/divine-jackpot/spin`
- `/api/games/divine-jackpot/state`
- `/api/games/divine-jackpot/top-winners`
- `/api/games/jungle-kingdom/bet`
- `/api/games/jungle-kingdom/history`
- `/api/games/jungle-kingdom/special-result`
- `/api/games/jungle-kingdom/state`
- `/api/games/jungle-kingdom/top-winners`
- `/api/games/jungle-kingdom/wallet-summary`
- `/api/games/lucky-777/history`
- `/api/games/lucky-777/spin`
- `/api/games/lucky-777/state`
- `/api/games/lucky-elephant/bet`
- `/api/games/lucky-elephant/history`
- `/api/games/lucky-elephant/special-result`
- `/api/games/lucky-elephant/state`
- `/api/games/lucky-elephant/top-winners`
- `/api/games/lucky-elephant/wallet-summary`
- `/api/games/royal-77/history`
- `/api/games/royal-77/spin`
- `/api/games/royal-77/state`
- `/api/games/royal-fruit/bet`
- `/api/games/royal-fruit/history`
- `/api/games/royal-fruit/state`
- `/api/games/royal-fruit/top-winners`
- `/api/games/ruby-jackpot/bet`
- `/api/games/ruby-jackpot/history`
- `/api/games/ruby-jackpot/round-winners`
- `/api/games/ruby-jackpot/state`
- `/api/games/ruby-jackpot/top-winners`
- `/api/games/ruby-jackpot/wallet-summary`
- `/api/games/three-patti/bet`
- `/api/games/three-patti/history`
- `/api/games/three-patti/state`
- `/api/health`
- `/api/owner/crash-rocket/settings`
- `/api/owner/events`
- `/api/owner/events/:eventId/status`
- `/api/rooms`
- `/api/rooms/:roomId/activities`
- `/api/rooms/:roomId/activities/:activityId`
- `/api/rooms/:roomId/activities/:activityId/complete`
- `/api/rooms/:roomId/activities/:activityId/contribute`
- `/api/rooms/:roomId/activities/:activityId/details`
- `/api/rooms/:roomId/activities/:activityId/end`
- `/api/rooms/:roomId/activities/:activityId/invites`
- `/api/rooms/:roomId/activities/:activityId/publish`
- `/api/rooms/:roomId/admins`
- `/api/rooms/:roomId/admins/:userId`
- `/api/rooms/:roomId/chat-bans/:targetUserId`
- `/api/rooms/:roomId/chat-session/start`
- `/api/rooms/:roomId/close`
- `/api/rooms/:roomId/coins`
- `/api/rooms/:roomId/coins/claim`
- `/api/rooms/:roomId/follow`
- `/api/rooms/:roomId/game-permissions`
- `/api/rooms/:roomId/gifts`
- `/api/rooms/:roomId/join`
- `/api/rooms/:roomId/kicklist`
- `/api/rooms/:roomId/kicklist/:userId`
- `/api/rooms/:roomId/leave`
- `/api/rooms/:roomId/leave-visit`
- `/api/rooms/:roomId/level`
- `/api/rooms/:roomId/members`
- `/api/rooms/:roomId/members/:userId`
- `/api/rooms/:roomId/members/:userId/kick`
- `/api/rooms/:roomId/members/:userId/role`
- `/api/rooms/:roomId/messages`
- `/api/rooms/:roomId/mic-count`
- `/api/rooms/:roomId/mic-seats`
- `/api/rooms/:roomId/mic-seats/:seatNumber`
- `/api/rooms/:roomId/mic-seats/:seatNumber/control`
- `/api/rooms/:roomId/mic-seats/mute`
- `/api/rooms/:roomId/music`
- `/api/rooms/:roomId/music/me`
- `/api/rooms/:roomId/presence`
- `/api/rooms/:roomId/presence/leave`
- `/api/rooms/:roomId/presence/ping`
- `/api/rooms/:roomId/relationship`
- `/api/rooms/:roomId/settings`
- `/api/rooms/:roomId/support`
- `/api/rooms/:roomId/support/candidates/:candidateId`
- `/api/rooms/:roomId/support/quit`
- `/api/rooms/:roomId/support/register`
- `/api/rooms/:roomId/treasure`
- `/api/rooms/:roomId/trophy-leaderboard`
- `/api/rooms/:roomId/type`
- `/api/rooms/:roomId/visit`
- `/api/rooms/:roomId/visit/ping`
- `/api/rooms/:roomId/youtube`
- `/api/rooms/followed`
- `/api/rooms/hourly-top`
- `/api/rooms/joined`
- `/api/rooms/mine`


## Mobile runtime integration (source audit: 2026-12-28)
The current mobile app no longer imports the Supabase JavaScript SDK or calls Supabase Auth directly. `mobile/App.js` imports the Appwrite authentication functions from `mobile/appwrite.js` and uses a TALKZY API compatibility client for data, RPC and realtime operations.

Current identity path:
1. Appwrite Auth creates or restores the user's session.
2. The mobile app creates an Appwrite JWT and calls `GET /api/auth/me`.
3. The Cloudflare Worker forwards `/api/*` requests to the existing Render API origin.
4. The Render API verifies the Appwrite JWT against the regional Appwrite `/account` endpoint, maps the Appwrite identity to the existing Neon-backed TALKZY profile, and returns the TALKZY user ID.
5. The mobile compatibility client uses the Render API routes for application data and server-authoritative operations.

The current codebase search found no `@supabase/supabase-js` package import, `supabase.auth` call, `supabase.from` call or `supabase.channel` call in the mobile runtime. The server retains a Supabase-shaped query-builder compatibility interface over PostgreSQL and an `auth.users` compatibility table in Neon; these are not evidence of a live managed-Supabase client connection. The historical `supabase/migrations/` directory remains as a migration archive and must not be replayed blindly.

Appwrite media upload/storage adapters are present in the mobile and server code. Their permissions, existing-file access and deletion paths still require authenticated end-to-end verification.

## Additional setup completed
- Registered Appwrite Android platform `TALKZY Android` with application ID `com.talkzy.app`.
- Enabled per-file security on the empty Appwrite media bucket; encryption, antivirus and metadata stripping remain enabled. No media has been uploaded.

## Critical migration domains found in SQL migrations
1. Identity, profiles, account restrictions and security/rate limiting.
2. Wallet balances, coin ledger, idempotent financial operations and gift settlement.
3. Room creation, membership, follows, visitors, admins, room settings/passwords, presence and mic seat controls.
4. Room chat, media, YouTube/music shared state, real-time broadcast authorization and cleanup.
5. Room games and per-game host authorization.
6. Greedy engines: Royal Fruit Crown, Divine Jackpot, Lucky Elephant, Jungle Kingdom, Royal 77, Ruby Jackpot, Billionaire 9, Lucky 777, Crash Rocket and Three Patti.
7. Room Treasure progression, room gifts, Room Coins accrual/claim, rewards, room levels and activities.
8. Lucky Bag creation, distribution, claims and room visibility.
9. Message center, events feed and Moment posts/likes/comments/gifts.
10. RLS, grants, security-definer functions, triggers, indexes and scheduled round drivers.

## Migration safety gates
Do not mark a table, RPC, route or migration as migrated merely because it has been catalogued. Each item must pass:
1. Schema/constraint/index equivalent exists in replacement.
2. Authenticated caller identity and role authorization are enforced server-side.
3. Transactional/atomic and idempotent behaviour is preserved for wallet, gifts, room membership and game settlement.
4. Realtime/presence semantics are preserved where the app relies on them.
5. API contract matches the existing mobile client or the client is changed only as part of a controlled, tested cutover.
6. Automated tests and end-to-end tests pass, including two-user and owner/admin/member/visitor cases.
7. Rollback path is documented before production cutover.


## Cloudflare Worker identity preview and current mobile API path
Cloudflare Worker `talkzy-api` now contains these six authenticated endpoints:
- `POST /v1/me/bootstrap`: validates an Appwrite JWT against the Appwrite `/account` endpoint, then allocates a unique 7-digit Talkzy ID and creates the D1 account/profile/settings records.
- `GET /v1/me`: returns the authenticated identity and linked TALKZY account.
- `GET/PATCH /v1/profile`: reads and updates the user's own profile only.
- `GET/PATCH /v1/settings`: reads and updates the user's own settings/privacy/notification JSON only.

The Worker verifies the supplied Appwrite JWT server-side before handling any `/v1/*` request. Account status is checked for protected profile/settings access. The six endpoints are marked `implemented` in the D1 inventory, **not tested**. They are a separate Worker identity preview and are not the current mobile sign-in path. The current mobile app uses `/api/auth/me`, which the Worker proxies to Render; the Render route verifies Appwrite JWTs and links them to Neon-backed TALKZY profiles. A real authenticated Appwrite test user and mobile client are still needed for end-to-end verification.

## Known blockers / not yet done
- Appwrite Auth is connected to the mobile app through the Render API compatibility path. The `/api/auth/me` route is now implemented and deployed; a real authenticated Appwrite sign-in/profile-creation test is still required.
- The six identity/profile/settings endpoints are implemented in the Worker but not end-to-end tested; the remaining app feature endpoints have not been implemented.
- The 46-table / 72-RPC / 118-route / 189-migration inventory remains pending; the D1 tracker records those objects as pending.
- No user accounts or user data have been migrated; fresh IDs are intended, so account creation and mapping must be tested before cutover.
- Appwrite media upload/download adapters exist, but authenticated upload, read, permission and deletion flows still need end-to-end tests.
- No 1,000-account load test has been run. This means capacity for 1,000 logins is not yet certified.
- Existing Render, managed Supabase, Neon and original Appwrite projects must not be deleted until all safety gates pass.

## Next implementation sequence
1. Finish schema/RPC dependency analysis from all SQL migrations and identify triggers, scheduled jobs, realtime and storage policies.
2. Define and implement the replacement identity/session contract using Appwrite Auth.
3. Implement and test the Worker API with secure Appwrite token verification and D1 transactions.
4. Port the app domains in dependency order: identity/profile; wallets/ledger; room core; room realtime/media; Greedy engines; room rewards/Treasure; Moment/message center/events.
5. Add mobile adapter changes behind a controlled config switch without touching presentation or game behaviour.
6. Run regression, security, concurrency and 1,000-account login/load tests.
7. Only after user approval and successful rollback-ready cutover, retire old services.


## 2026-12-13 deployment correction
- Corrected the Worker Appwrite API origin from the generic cloud hostname to the Singapore project regional origin: `https://sgp.cloud.appwrite.io/v1`.
- Redeployed the Worker while preserving its existing D1 binding and compatibility date.
- Post-deployment source/settings inspection confirms the regional origin is present, the generic origin is absent, the D1 binding remains `DB`, and the identity/profile/settings route handlers remain present.
- This is a deployment/source verification only. No authenticated live request could be completed in this pass, so the six endpoints remain **implemented, not tested**. The mobile app remains on Supabase and no production cutover has occurred.
