# TALKZY Step 1 — Detailed dependency and feature inventory

Audit date: 2026-12-26
Repository: `subha299das-del/TALKZY2`
Branch: `server-controlled-foundation`
Baseline commit before this inventory: `92d489dda0eded0e6c4b80e4d626ee6136fef030`
Purpose: complete the detailed source-level inventory for Step 1 before implementation work continues.

> **Audit boundary:** This is a static source inventory. It identifies literal references and files present in Git. It does not prove every call executes, that every historical SQL migration is required, or that any feature is already migrated to VPS PostgreSQL. Dynamic SQL/table names, indirect imports, generated routes and runtime-only behavior require later tests. All historical migrations remain unapproved for direct execution on a clean VPS.

## 1. Current measured inventory

| Inventory | Count | Source |
|---|---:|---|
| Tracked repository files | 438 | Git tree |
| Supabase historical SQL migration files | 197 | `supabase/migrations/` |
| Express route registrations (unique literal method/path) | 196 | `server/server.js` |
| Backend literal table references | 49 | `server/server.js` |
| Backend literal RPC references | 74 | `server/server.js` |
| Mobile literal table references | 20 | `mobile/App.js` |
| Mobile literal RPC references | 2 | `mobile/App.js` |
| Mobile Realtime channel name patterns | 15 | `mobile/App.js` |
| Appwrite account/storage method calls | 9 | `mobile/appwrite.js` |

The baseline audit's earlier 171 unique route-path count used a different normalization. This detailed tracker counts unique method + path combinations and reports 196. Use this explicit metric for route-by-route tracking.

## 2. Mobile Appwrite integration inventory

The app still has a direct Appwrite SDK dependency. The following SDK calls were found in `mobile/appwrite.js`:

- `appwriteAccount.create`
- `appwriteAccount.createEmailPasswordSession`
- `appwriteAccount.createJWT`
- `appwriteAccount.createOAuth2Token`
- `appwriteAccount.createSession`
- `appwriteAccount.deleteSession`
- `appwriteAccount.get`
- `appwriteStorage.createFile`
- `appwriteStorage.deleteFile`



The integration file also contains project/endpoint configuration, OAuth redirect handling, session/token handling, identity linking to the API and media upload/storage logic. These must be replaced as a coherent migration; simply changing the API URL is not sufficient.

## 3. Backend API route register

Each route below is a migration tracking item. Status for all routes is **Legacy behavior to be mapped and tested** until the replacement endpoint is verified against the existing app.

### admin (6)

- [ ] `DELETE /api/admin/security/blocks/:blockId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/admin/security/blocks` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/admin/security/devices` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/admin/security/events` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/admin/login` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/admin/security/blocks` — map request/response, auth, authorization, validation, side effects and regression test

### assets (1)

- [ ] `GET /api/assets/manifest` — map request/response, auth, authorization, validation, side effects and regression test

### auth (1)

- [ ] `GET /api/auth/me` — map request/response, auth, authorization, validation, side effects and regression test

### coin-seller (2)

- [ ] `GET /api/coin-seller/status` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/coin-seller/transfers` — map request/response, auth, authorization, validation, side effects and regression test

### community-activities (5)

- [ ] `DELETE /api/community-activities/:activityId/subscribe` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/community-activities` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/community-activities` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/community-activities/:activityId/subscribe` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/community-activities/:activityId/invites` — map request/response, auth, authorization, validation, side effects and regression test

### config (2)

- [ ] `GET /api/config` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/config` — map request/response, auth, authorization, validation, side effects and regression test

### cp (10)

- [ ] `GET /api/cp/contacts` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/cp/owned-rings` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/cp/public/:userId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/cp/relationship` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/cp/rings` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/cp/requests` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/cp/requests/:requestId/cancel` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/cp/requests/:requestId/respond` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/cp/rings/:ringId/purchase` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/cp/unbind` — map request/response, auth, authorization, validation, side effects and regression test

### data (1)

- [ ] `POST /api/data/query` — map request/response, auth, authorization, validation, side effects and regression test

### discover (2)

- [ ] `GET /api/discover/activities` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/discover/big-wins` — map request/response, auth, authorization, validation, side effects and regression test

### events (3)

- [ ] `GET /api/events/live` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/events/management-access` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/events` — map request/response, auth, authorization, validation, side effects and regression test

### families (13)

- [ ] `DELETE /api/families/:id/members/:userId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/families` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/families/:id/members` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/families/:id/progress` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/families/:id/rich-rank` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/families/:id/rooms` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/families/:id/star-rank` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PATCH /api/families/:id/members/:userId/role` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/families` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/families/:id/join` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/families/:id/leave` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/families/permission-request` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/families/:id` — map request/response, auth, authorization, validation, side effects and regression test

### founder (2)

- [ ] `GET /api/founder/control` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/founder/control` — map request/response, auth, authorization, validation, side effects and regression test

### games (44)

- [ ] `GET /api/games/billionaire9/history` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/billionaire9/state` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/billionaire9/top-winners` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/crash-rocket/history` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/crash-rocket/state` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/crash-rocket/top-winners` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/divine-jackpot/history` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/divine-jackpot/state` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/divine-jackpot/top-winners` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/jungle-kingdom/history` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/jungle-kingdom/state` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/jungle-kingdom/top-winners` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/jungle-kingdom/wallet-summary` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/lucky-777/history` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/lucky-777/state` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/lucky-elephant/history` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/lucky-elephant/state` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/lucky-elephant/top-winners` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/lucky-elephant/wallet-summary` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/royal-77/history` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/royal-77/state` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/royal-fruit/history` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/royal-fruit/state` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/royal-fruit/top-winners` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/ruby-jackpot/history` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/ruby-jackpot/round-winners` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/ruby-jackpot/state` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/ruby-jackpot/top-winners` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/ruby-jackpot/wallet-summary` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/three-patti/history` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/games/three-patti/state` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/games/billionaire9/spin` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/games/crash-rocket/bet` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/games/crash-rocket/cashout` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/games/divine-jackpot/spin` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/games/jungle-kingdom/bet` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/games/lucky-777/spin` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/games/lucky-elephant/bet` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/games/royal-77/spin` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/games/royal-fruit/bet` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/games/ruby-jackpot/bet` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/games/three-patti/bet` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/games/jungle-kingdom/special-result` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/games/lucky-elephant/special-result` — map request/response, auth, authorization, validation, side effects and regression test

### gifts (1)

- [ ] `GET /api/gifts/catalog` — map request/response, auth, authorization, validation, side effects and regression test

### health (1)

- [ ] `GET /api/health` — map request/response, auth, authorization, validation, side effects and regression test

### owner (12)

- [ ] `GET /api/owner/crash-rocket/settings` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/owner/events` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/owner/gifts/catalog` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/owner/props/catalog` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PATCH /api/owner/events/:eventId/status` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PATCH /api/owner/families/permissions/:id` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/owner/events` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/owner/coin-sellers/:userId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/owner/crash-rocket/settings` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/owner/events/:eventId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/owner/gifts/catalog` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/owner/props/catalog` — map request/response, auth, authorization, validation, side effects and regression test

### profile (2)

- [ ] `GET /api/profile` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/profile` — map request/response, auth, authorization, validation, side effects and regression test

### props (4)

- [ ] `GET /api/props/catalog` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/props/inventory` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/props/equip` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/props/purchase` — map request/response, auth, authorization, validation, side effects and regression test

### public-profile (1)

- [ ] `GET /api/public-profile/:talkzyId` — map request/response, auth, authorization, validation, side effects and regression test

### realtime (2)

- [ ] `GET /api/realtime/broadcast` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/realtime/broadcast` — map request/response, auth, authorization, validation, side effects and regression test

### rooms (69)

- [ ] `DELETE /api/rooms/:roomId/activities/:activityId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `DELETE /api/rooms/:roomId/admins/:userId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `DELETE /api/rooms/:roomId/chat-bans/:targetUserId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `DELETE /api/rooms/:roomId/follow` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `DELETE /api/rooms/:roomId/kicklist/:userId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `DELETE /api/rooms/:roomId/members/:userId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `DELETE /api/rooms/:roomId/messages` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `DELETE /api/rooms/:roomId/mic-seats` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `DELETE /api/rooms/:roomId/music/me` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `DELETE /api/rooms/:roomId/support/candidates/:candidateId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/activities` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/activities/:activityId/details` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/admins` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/coins` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/game-permissions` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/kicklist` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/level` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/members` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/messages` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/mic-seats` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/music` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/presence` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/relationship` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/settings` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/support` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/treasure` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/trophy-leaderboard` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/:roomId/youtube` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/followed` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/hourly-top` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/joined` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/rooms/mine` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PATCH /api/rooms/:roomId/activities/:activityId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PATCH /api/rooms/:roomId/members/:userId/role` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PATCH /api/rooms/:roomId/mic-count` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PATCH /api/rooms/:roomId/mic-seats/:seatNumber/control` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PATCH /api/rooms/:roomId/mic-seats/mute` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PATCH /api/rooms/:roomId/settings` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PATCH /api/rooms/:roomId/type` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/activities` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/activities/:activityId/complete` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/activities/:activityId/contribute` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/activities/:activityId/end` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/activities/:activityId/publish` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/admins` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/chat-bans/:targetUserId` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/chat-session/start` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/close` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/coins/claim` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/follow` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/gifts` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/join` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/leave` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/leave-visit` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/members/:userId/kick` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/messages` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/mic-seats/:seatNumber` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/presence/leave` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/presence/ping` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/support/quit` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/support/register` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/visit` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rooms/:roomId/visit/ping` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/rooms/:roomId/activities/:activityId/invites` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/rooms/:roomId/game-permissions` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/rooms/:roomId/music/me` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `PUT /api/rooms/:roomId/youtube` — map request/response, auth, authorization, validation, side effects and regression test

### rpc (3)

- [ ] `POST /api/rpc/talkzy_lucky_bag_claim` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rpc/talkzy_lucky_bag_send` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/rpc/talkzy_moment_send_gift` — map request/response, auth, authorization, validation, side effects and regression test

### unique-id (2)

- [ ] `GET /api/unique-id/historical-recharge` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/unique-id/applications` — map request/response, auth, authorization, validation, side effects and regression test

### vip (2)

- [ ] `GET /api/vip/state` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/vip/purchase` — map request/response, auth, authorization, validation, side effects and regression test

### wallet (5)

- [ ] `GET /api/wallet/balances` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/wallet/history` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/wallet/recharge-history` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `GET /api/wallet/task-progress` — map request/response, auth, authorization, validation, side effects and regression test
- [ ] `POST /api/wallet/convert-diamonds` — map request/response, auth, authorization, validation, side effects and regression test

## 4. Backend database table references

These are the literal table names used by the server compatibility client. Each requires schema, indexes, constraints, triggers, row-level security assumptions, ownership, retention and migration mapping.

- `talkzy-room-chat`
- `talkzy-room-music`
- `talkzy-rooms`
- `talkzy_coin_ledger`
- `talkzy_community_activity_subscriptions`
- `talkzy_config`
- `talkzy_crash_rocket_cashouts`
- `talkzy_crash_rocket_rounds`
- `talkzy_crash_rocket_settings`
- `talkzy_founder_wallet`
- `talkzy_gift_catalog`
- `talkzy_greedy_history`
- `talkzy_greedy_win_announcements`
- `talkzy_official_events`
- `talkzy_profile_private`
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
- `talkzy_user_experience`
- `talkzy_wallets`

## 5. Backend RPC register

These are the literal RPC calls found in the server source. Each requires a PostgreSQL function/procedure replacement or an explicitly reviewed removal, with transaction and concurrency semantics preserved.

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
- `talkzy_lucky_bag_claim`
- `talkzy_lucky_bag_send`
- `talkzy_lucky_elephant_advance_round`
- `talkzy_lucky_elephant_get_daily_top_winners`
- `talkzy_lucky_elephant_get_history`
- `talkzy_lucky_elephant_get_state`
- `talkzy_lucky_elephant_place_bet`
- `talkzy_lucky_elephant_set_next_special`
- `talkzy_moment_send_gift`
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

## 6. Mobile direct database access

These literal table references are used directly by the mobile app and must be moved behind authenticated server endpoints or explicitly justified as safe public reads. Client-supplied identity must never be trusted for privileged operations.

- `talkzy_direct_messages`
- `talkzy_friend_requests`
- `talkzy_friendships`
- `talkzy_greedy_win_announcements`
- `talkzy_lucky_bag_claims`
- `talkzy_lucky_bags`
- `talkzy_moment_comments`
- `talkzy_moment_follows`
- `talkzy_moment_likes`
- `talkzy_moment_notifications`
- `talkzy_moment_topic_members`
- `talkzy_moments`
- `talkzy_official_announcements`
- `talkzy_profiles`
- `talkzy_room_game_lobbies`
- `talkzy_room_settings`
- `talkzy_rooms`
- `talkzy_user_effect_preferences`
- `talkzy_user_notifications`
- `talkzy_world_rocket_launches`

### Mobile direct RPC calls

- `talkzy_lucky_bag_claim`
- `talkzy_moment_send_gift`

## 7. Mobile Realtime channel patterns

Each channel must be mapped to a VPS-compatible delivery mechanism (for example authenticated WebSocket/SSE or LiveKit data channels only where appropriate). Preserve private-room authorization and room membership rules.

- `lucky-bag-room-feed-`
- `room-approval-sync-${roomId}`
- `room-chat-sync-${roomId}`
- `room-gift-feed-${roomId}`
- `room-level-header-`
- `room-mic-reactions-${selectedRoom.id}`
- `room-mic-sync-${roomId}`
- `room-treasure-`
- `room-trophy-header-`
- `talkzy-gift-banner-feed-`
- `talkzy-global-greedy-big-wins`
- `talkzy-public-game-lobbies`
- `talkzy-shared-message-center-`
- `talkzy-world-lucky-bag-notifications`
- `talkzy-world-rocket-launches`

## 8. Historical SQL migration register

All 197 files below are recorded. They are **not yet classified as reusable, rewrite-required, superseded or obsolete**. That classification requires reading each migration's SQL and comparing the resulting schema/function/policy state with the current application and server adapter. Do not run this folder wholesale on VPS PostgreSQL.

1. [ ] `supabase/migrations/20261120164833_room_mic_layout.sql` — SQL review and target-schema mapping pending
2. [ ] `supabase/migrations/20261120164922_lock_mic_layout_rpc.sql` — SQL review and target-schema mapping pending
3. [ ] `supabase/migrations/20261120165013_enable_room_mic_realtime.sql` — SQL review and target-schema mapping pending
4. [ ] `supabase/migrations/20261120173829_room_settings_kicklist_activities.sql` — SQL review and target-schema mapping pending
5. [ ] `supabase/migrations/20261120174603_allow_profile_and_room_image_uploads.sql` — SQL review and target-schema mapping pending
6. [ ] `supabase/migrations/20261120174632_realtime_room_approval_settings.sql` — SQL review and target-schema mapping pending
7. [ ] `supabase/migrations/20261120175354_room_tourist_visitors_and_chat.sql` — SQL review and target-schema mapping pending
8. [ ] `supabase/migrations/20261120175619_room_tourist_message_access_and_realtime.sql` — SQL review and target-schema mapping pending
9. [ ] `supabase/migrations/20261120175717_allow_room_media_uploads_in_owner_folders.sql` — SQL review and target-schema mapping pending
10. [ ] `supabase/migrations/20261120180208_secure_own_room_visitor_session_reads.sql` — SQL review and target-schema mapping pending
11. [ ] `supabase/migrations/20261120180306_allow_profile_storage_upserts_in_own_folder.sql` — SQL review and target-schema mapping pending
12. [ ] `supabase/migrations/20261120181939_room_live_presence.sql` — SQL review and target-schema mapping pending
13. [ ] `supabase/migrations/20261120190433_room_youtube_shared_state.sql` — SQL review and target-schema mapping pending
14. [ ] `supabase/migrations/20261120190949_room_individual_music_streams.sql` — SQL review and target-schema mapping pending
15. [ ] `supabase/migrations/20261120191018_room_music_playback_modes.sql` — SQL review and target-schema mapping pending
16. [ ] `supabase/migrations/20261120203739_room_creator_identity_sync.sql` — SQL review and target-schema mapping pending
17. [ ] `supabase/migrations/20261121000000_lucky_bag_wallet.sql` — SQL review and target-schema mapping pending
18. [ ] `supabase/migrations/20261121085102_room_mic_seat_controls.sql` — SQL review and target-schema mapping pending
19. [ ] `supabase/migrations/20261121090445_room_chat_clear_on_leave.sql` — SQL review and target-schema mapping pending
20. [ ] `supabase/migrations/20261121195711_fix_room_mic_layout_choices.sql` — SQL review and target-schema mapping pending
21. [ ] `supabase/migrations/20261121195751_revoke_direct_exec_trigger_functions.sql` — SQL review and target-schema mapping pending
22. [ ] `supabase/migrations/20261121200723_profile_dob_private_and_chat_cutoff_rls.sql` — SQL review and target-schema mapping pending
23. [ ] `supabase/migrations/20261121201018_room_lucky_bag_visibility_and_live_presence.sql` — SQL review and target-schema mapping pending
24. [ ] `supabase/migrations/20261121201127_room_password_hash_private_table.sql` — SQL review and target-schema mapping pending
25. [ ] `supabase/migrations/20261121201431_consolidate_rls_and_index_foreign_keys.sql` — SQL review and target-schema mapping pending
26. [ ] `supabase/migrations/20261121201512_limit_image_storage_and_remove_duplicate_policies.sql` — SQL review and target-schema mapping pending
27. [ ] `supabase/migrations/20261121201718_increase_youtube_queue_limit_to_20.sql` — SQL review and target-schema mapping pending
28. [ ] `supabase/migrations/20261121201744_lucky_bag_send_requires_live_presence.sql` — SQL review and target-schema mapping pending
29. [ ] `supabase/migrations/20261122083803_talkzy_realtime_broadcast_authorization.sql` — SQL review and target-schema mapping pending
30. [ ] `supabase/migrations/20261122084208_talkzy_private_room_chat_images.sql` — SQL review and target-schema mapping pending
31. [ ] `supabase/migrations/20261122084459_fix_locked_room_visitor_realtime_rls.sql` — SQL review and target-schema mapping pending
32. [ ] `supabase/migrations/20261122084605_restrict_room_music_uploads_to_room_participants.sql` — SQL review and target-schema mapping pending
33. [ ] `supabase/migrations/20261122084632_enforce_one_room_per_owner.sql` — SQL review and target-schema mapping pending
34. [ ] `supabase/migrations/20261122084828_dedupe_room_owner_unique_index_and_rls.sql` — SQL review and target-schema mapping pending
35. [ ] `supabase/migrations/20261122122834_atomic_room_settings_update.sql` — SQL review and target-schema mapping pending
36. [ ] `supabase/migrations/20261122122921_atomic_room_member_removal.sql` — SQL review and target-schema mapping pending
37. [ ] `supabase/migrations/20261122123303_atomic_room_exit_cleanup.sql` — SQL review and target-schema mapping pending
38. [ ] `supabase/migrations/20261122123431_atomic_room_closure.sql` — SQL review and target-schema mapping pending
39. [ ] `supabase/migrations/20261122123819_atomic_room_member_kick.sql` — SQL review and target-schema mapping pending
40. [ ] `supabase/migrations/20261122124121_atomic_room_creation.sql` — SQL review and target-schema mapping pending
41. [ ] `supabase/migrations/20261122124305_atomic_room_join.sql` — SQL review and target-schema mapping pending
42. [ ] `supabase/migrations/20261122124434_include_room_admins_in_chat_realtime_rls.sql` — SQL review and target-schema mapping pending
43. [ ] `supabase/migrations/20261122124556_harden_lucky_bag_function_search_path.sql` — SQL review and target-schema mapping pending
44. [ ] `supabase/migrations/20261122124728_harden_remaining_definer_search_paths.sql` — SQL review and target-schema mapping pending
45. [ ] `supabase/migrations/20261122124837_restrict_talkzy_config_to_server_role.sql` — SQL review and target-schema mapping pending
46. [ ] `supabase/migrations/20261122125713_atomic_mic_seat_controls_and_mute_state.sql` — SQL review and target-schema mapping pending
47. [ ] `supabase/migrations/20261122125742_make_mic_mute_state_atomic_and_null_safe.sql` — SQL review and target-schema mapping pending
48. [ ] `supabase/migrations/20261122125919_atomic_room_presence_ping.sql` — SQL review and target-schema mapping pending
49. [ ] `supabase/migrations/20261122130206_require_room_participant_for_exit_cleanup.sql` — SQL review and target-schema mapping pending
50. [ ] `supabase/migrations/20261122130525_atomic_mic_seat_release.sql` — SQL review and target-schema mapping pending
51. [ ] `supabase/migrations/20261122131022_enforce_mic_participation_inside_atomic_rpcs.sql` — SQL review and target-schema mapping pending
52. [ ] `supabase/migrations/20261122131200_atomic_room_message_send_permissions.sql` — SQL review and target-schema mapping pending
53. [ ] `supabase/migrations/20261122134739_atomic_room_admin_appointment.sql` — SQL review and target-schema mapping pending
54. [ ] `supabase/migrations/20261122135113_atomic_tourist_room_visit.sql` — SQL review and target-schema mapping pending
55. [ ] `supabase/migrations/20261122141203_atomic_tourist_visit_ping.sql` — SQL review and target-schema mapping pending
56. [ ] `supabase/migrations/20261122141414_atomic_room_music_update.sql` — SQL review and target-schema mapping pending
57. [ ] `supabase/migrations/20261122141622_atomic_room_admin_removal.sql` — SQL review and target-schema mapping pending
58. [ ] `supabase/migrations/20261122141821_atomic_room_music_delete.sql` — SQL review and target-schema mapping pending
59. [ ] `supabase/migrations/20261122142407_atomic_room_member_role_update.sql` — SQL review and target-schema mapping pending
60. [ ] `supabase/migrations/20261122142942_allow_room_admins_to_kick_regular_members.sql` — SQL review and target-schema mapping pending
61. [ ] `supabase/migrations/20261122152758_restrict_direct_wallet_and_lucky_bag_writes.sql` — SQL review and target-schema mapping pending
62. [ ] `supabase/migrations/20261122154611_prevent_future_profile_birth_dates.sql` — SQL review and target-schema mapping pending
63. [ ] `supabase/migrations/20261122154845_restrict_direct_room_table_privileges.sql` — SQL review and target-schema mapping pending
64. [ ] `supabase/migrations/20261122155007_limit_profile_update_columns.sql` — SQL review and target-schema mapping pending
65. [ ] `supabase/migrations/20261122155144_restrict_room_broadcasts_to_active_rooms.sql` — SQL review and target-schema mapping pending
66. [ ] `supabase/migrations/20261123133621_harden_private_room_media_uploads.sql` — SQL review and target-schema mapping pending
67. [ ] `supabase/migrations/20261123134635_restrict_mic_seat_rpc_execution.sql` — SQL review and target-schema mapping pending
68. [ ] `supabase/migrations/20261123135516_validate_room_music_storage_objects.sql` — SQL review and target-schema mapping pending
69. [ ] `supabase/migrations/20261123135628_validate_room_chat_image_objects.sql` — SQL review and target-schema mapping pending
70. [ ] `supabase/migrations/20261123140629_atomic_room_chat_clear_and_image_cleanup.sql` — SQL review and target-schema mapping pending
71. [ ] `supabase/migrations/20261123140709_allow_own_room_music_upload_cleanup.sql` — SQL review and target-schema mapping pending
72. [ ] `supabase/migrations/20261123140725_allow_own_room_chat_image_cleanup.sql` — SQL review and target-schema mapping pending
73. [ ] `supabase/migrations/20261123140745_allow_own_room_media_select_for_cleanup.sql` — SQL review and target-schema mapping pending
74. [ ] `supabase/migrations/20261123142145_require_live_room_presence_for_music_updates.sql` — SQL review and target-schema mapping pending
75. [ ] `supabase/migrations/20261123142248_require_live_room_presence_for_chat_and_mic.sql` — SQL review and target-schema mapping pending
76. [ ] `supabase/migrations/20261124083418_room_games_realtime_access.sql` — SQL review and target-schema mapping pending
77. [ ] `supabase/migrations/20261124083946_secure_room_game_start_authorization.sql` — SQL review and target-schema mapping pending
78. [ ] `supabase/migrations/20261124090933_room_game_join_seat_policy_only.sql` — SQL review and target-schema mapping pending
79. [ ] `supabase/migrations/20261124095027_secure_room_game_host_broadcasts.sql` — SQL review and target-schema mapping pending
80. [ ] `supabase/migrations/20261124095257_restrict_room_game_broadcasts_to_active_rooms.sql` — SQL review and target-schema mapping pending
81. [ ] `supabase/migrations/20261124114658_private_room_game_hand_channels.sql` — SQL review and target-schema mapping pending
82. [ ] `supabase/migrations/20261125090215_lucky_bag_creator_claims_and_room_results.sql` — SQL review and target-schema mapping pending
83. [ ] `supabase/migrations/20261125090300_lucky_bag_chat_message_normal_style.sql` — SQL review and target-schema mapping pending
84. [ ] `supabase/migrations/20261126113139_royal_fruit_crown_game_engine.sql` — SQL review and target-schema mapping pending
85. [ ] `supabase/migrations/20261126113201_royal_fruit_crown_service_api.sql` — SQL review and target-schema mapping pending
86. [ ] `supabase/migrations/20261126130059_royal_fruit_crown_canva_fruit_rules.sql` — SQL review and target-schema mapping pending
87. [ ] `supabase/migrations/20261126160554_remove_legacy_fruit_crown.sql` — SQL review and target-schema mapping pending
88. [ ] `supabase/migrations/20261126164304_new_royal_fruit_crown_engine.sql` — SQL review and target-schema mapping pending
89. [ ] `supabase/migrations/20261126222500_royal_fruit_crown_tap_idempotency.sql` — SQL review and target-schema mapping pending
90. [ ] `supabase/migrations/20261128060318_royal_fruit_crown_shared_wallet.sql` — SQL review and target-schema mapping pending
91. [ ] `supabase/migrations/20261128103000_royal_fruit_daily_ist_counters.sql` — SQL review and target-schema mapping pending
92. [ ] `supabase/migrations/20261128105000_royal_fruit_multiple_bet_ledger_refs.sql` — SQL review and target-schema mapping pending
93. [ ] `supabase/migrations/20261128111500_royal_fruit_recent_winners_nine.sql` — SQL review and target-schema mapping pending
94. [ ] `supabase/migrations/20261128120000_royal_fruit_history_daily_leaderboard.sql` — SQL review and target-schema mapping pending
95. [ ] `supabase/migrations/20261128124000_royal_fruit_history_daily_round_numbers.sql` — SQL review and target-schema mapping pending
96. [ ] `supabase/migrations/20261128131000_royal_fruit_daily_round_counter_starts_at_one.sql` — SQL review and target-schema mapping pending
97. [ ] `supabase/migrations/20261128143000_royal_fruit_recent_winners_eight.sql` — SQL review and target-schema mapping pending
98. [ ] `supabase/migrations/20261128235928_royal_fruit_universal_autonomous_rounds.sql` — SQL review and target-schema mapping pending
99. [ ] `supabase/migrations/20261129000557_royal_fruit_fixed_global_clock.sql` — SQL review and target-schema mapping pending
100. [ ] `supabase/migrations/20261129000836_royal_fruit_payout_timestamps.sql` — SQL review and target-schema mapping pending
101. [ ] `supabase/migrations/20261129120000_divine_jackpot_shared_wallet.sql` — SQL review and target-schema mapping pending
102. [ ] `supabase/migrations/20261130073622_lucky_elephant_shared_wallet.sql` — SQL review and target-schema mapping pending
103. [ ] `supabase/migrations/20261130073658_lucky_elephant_round_catchup_settlement.sql` — SQL review and target-schema mapping pending
104. [ ] `supabase/migrations/20261130110354_lucky_elephant_user_history.sql` — SQL review and target-schema mapping pending
105. [ ] `supabase/migrations/20261130130005_lucky_elephant_special_category_results.sql` — SQL review and target-schema mapping pending
106. [ ] `supabase/migrations/20261130130950_lucky_elephant_fruit_crown_shared_rules.sql` — SQL review and target-schema mapping pending
107. [ ] `supabase/migrations/20261201090000_jungle_kingdom_game_engine.sql` — SQL review and target-schema mapping pending
108. [ ] `supabase/migrations/20261202222553_talkzy_strict_security_foundation.sql` — SQL review and target-schema mapping pending
109. [ ] `supabase/migrations/20261203120000_royal77_shared_slots_real_wallet.sql` — SQL review and target-schema mapping pending
110. [ ] `supabase/migrations/20261203123000_divine_jackpot_shared_spin_slots.sql` — SQL review and target-schema mapping pending
111. [ ] `supabase/migrations/20261204100000_royal77_one_second_shared_spin_slots.sql` — SQL review and target-schema mapping pending
112. [ ] `supabase/migrations/20261204120000_royal77_continuous_one_second_generator.sql` — SQL review and target-schema mapping pending
113. [ ] `supabase/migrations/20261204130000_royal77_database_second_clock.sql` — SQL review and target-schema mapping pending
114. [ ] `supabase/migrations/20261204140000_divine_jackpot_global_second_clock.sql` — SQL review and target-schema mapping pending
115. [ ] `supabase/migrations/20261204150000_royal_fruit_crown_continuous_round_scheduler.sql` — SQL review and target-schema mapping pending
116. [ ] `supabase/migrations/20261204150000_ruby_jackpot_server_authoritative_rounds.sql` — SQL review and target-schema mapping pending
117. [ ] `supabase/migrations/20261204160000_greedy_automatic_round_clocks.sql` — SQL review and target-schema mapping pending
118. [ ] `supabase/migrations/20261204160000_ruby_jackpot_settlement_catchup_and_spin_result.sql` — SQL review and target-schema mapping pending
119. [ ] `supabase/migrations/20261204170000_ruby_jackpot_daily_top_winners.sql` — SQL review and target-schema mapping pending
120. [ ] `supabase/migrations/20261204180000_ruby_jackpot_missed_result_popup_recovery.sql` — SQL review and target-schema mapping pending
121. [ ] `supabase/migrations/20261204190000_ruby_jackpot_history_only_current_user_bets.sql` — SQL review and target-schema mapping pending
122. [ ] `supabase/migrations/20261204200000_ruby_jackpot_round_winner_popup_data.sql` — SQL review and target-schema mapping pending
123. [ ] `supabase/migrations/20261204210000_ruby_jackpot_history_bet_details.sql` — SQL review and target-schema mapping pending
124. [ ] `supabase/migrations/20261205120000_billionaire9_server_authoritative_spins.sql` — SQL review and target-schema mapping pending
125. [ ] `supabase/migrations/20261205121000_billionaire9_global_second_clock.sql` — SQL review and target-schema mapping pending
126. [ ] `supabase/migrations/20261205123000_billionaire9_slot_retention.sql` — SQL review and target-schema mapping pending
127. [ ] `supabase/migrations/20261206120000_lucky777_server_authoritative_multi_payline.sql` — SQL review and target-schema mapping pending
128. [ ] `supabase/migrations/20261206121000_lucky777_winning_cells_array_fix.sql` — SQL review and target-schema mapping pending
129. [ ] `supabase/migrations/20261206130000_lucky777_continuous_one_second_generator.sql` — SQL review and target-schema mapping pending
130. [ ] `supabase/migrations/20261206190000_crash_rocket_founder_account_ledger.sql` — SQL review and target-schema mapping pending
131. [ ] `supabase/migrations/20261206200000_crash_rocket_universal_round_audit.sql` — SQL review and target-schema mapping pending
132. [ ] `supabase/migrations/20261206225000_crash_rocket_test_mode_reserve_bypass.sql` — SQL review and target-schema mapping pending
133. [ ] `supabase/migrations/20261207072000_crash_rocket_autonomous_round_driver.sql` — SQL review and target-schema mapping pending
134. [ ] `supabase/migrations/20261207100000_greedy_provisional_results_and_spin_lock.sql` — SQL review and target-schema mapping pending
135. [ ] `supabase/migrations/20261207101000_crash_rocket_provisional_result_lock.sql` — SQL review and target-schema mapping pending
136. [ ] `supabase/migrations/20261207102000_greedy_lock_provisional_on_phase_catchup.sql` — SQL review and target-schema mapping pending
137. [ ] `supabase/migrations/20261207183000_three_patti_server_round_engine.sql` — SQL review and target-schema mapping pending
138. [ ] `supabase/migrations/20261207190000_three_patti_precommitted_results.sql` — SQL review and target-schema mapping pending
139. [ ] `supabase/migrations/20261207191500_three_patti_candidate_pool_select_at_bet_close.sql` — SQL review and target-schema mapping pending
140. [ ] `supabase/migrations/20261207193000_three_patti_select_one_seat_at_bet_close.sql` — SQL review and target-schema mapping pending
141. [ ] `supabase/migrations/20261207200000_three_patti_official_sequence_order.sql` — SQL review and target-schema mapping pending
142. [ ] `supabase/migrations/20261207223000_three_patti_round_recovery_and_driver.sql` — SQL review and target-schema mapping pending
143. [ ] `supabase/migrations/20261208063459_room_treasure_shared_rocket_progress.sql` — SQL review and target-schema mapping pending
144. [ ] `supabase/migrations/20261208120000_room_admin_force_unseat_mic.sql` — SQL review and target-schema mapping pending
145. [ ] `supabase/migrations/20261208124157_room_game_start_permissions.sql` — SQL review and target-schema mapping pending
146. [ ] `supabase/migrations/20261208124421_per_game_room_game_start_authorization.sql` — SQL review and target-schema mapping pending
147. [ ] `supabase/migrations/20261208130000_room_activity_details_invites_contributions.sql` — SQL review and target-schema mapping pending
148. [ ] `supabase/migrations/20261208131500_allow_prestart_activity_edits.sql` — SQL review and target-schema mapping pending
149. [ ] `supabase/migrations/20261208143000_enforce_activity_started_lock.sql` — SQL review and target-schema mapping pending
150. [ ] `supabase/migrations/20261208152559_room_level_final_reference_rules.sql` — SQL review and target-schema mapping pending
151. [ ] `supabase/migrations/20261208160000_room_scoped_chat_bans.sql` — SQL review and target-schema mapping pending
152. [ ] `supabase/migrations/20261208170000_secure_room_game_host_permissions_and_mic_seats.sql` — SQL review and target-schema mapping pending
153. [ ] `supabase/migrations/20261208190000_room_coins_and_support_rewards.sql` — SQL review and target-schema mapping pending
154. [ ] `supabase/migrations/20261208195000_room_level_exp_progression.sql` — SQL review and target-schema mapping pending
155. [ ] `supabase/migrations/20261208200000_room_level_rules_validity_and_rewards.sql` — SQL review and target-schema mapping pending
156. [ ] `supabase/migrations/20261208201000_room_level_rules_validity_and_rewards_v2.sql` — SQL review and target-schema mapping pending
157. [ ] `supabase/migrations/20261208202000_room_level_expiry_cycle_restart.sql` — SQL review and target-schema mapping pending
158. [ ] `supabase/migrations/20261208203000_room_level_count_room_gifts_and_lucky_bags.sql` — SQL review and target-schema mapping pending
159. [ ] `supabase/migrations/20261208204000_remove_public_room_level_expiry_rpc.sql` — SQL review and target-schema mapping pending
160. [ ] `supabase/migrations/20261208205000_room_level_expiry_service_rpc.sql` — SQL review and target-schema mapping pending
161. [ ] `supabase/migrations/20261208210000_room_level_exact_exp_and_demotion.sql` — SQL review and target-schema mapping pending
162. [ ] `supabase/migrations/20261208211000_fix_room_level_expiry_rpc_ambiguity.sql` — SQL review and target-schema mapping pending
163. [ ] `supabase/migrations/20261208212000_room_level_cycle_coin_remainder.sql` — SQL review and target-schema mapping pending
164. [ ] `supabase/migrations/20261208213000_room_level_expiry_reset_to_level_one.sql` — SQL review and target-schema mapping pending
165. [ ] `supabase/migrations/20261208214000_room_level_exp_per_gift_floor.sql` — SQL review and target-schema mapping pending
166. [ ] `supabase/migrations/20261209110000_lucky_bag_total_amount_random_distribution.sql` — SQL review and target-schema mapping pending
167. [ ] `supabase/migrations/20261209113132_room_coin_separate_room_wallet_and_gift_accrual.sql` — SQL review and target-schema mapping pending
168. [ ] `supabase/migrations/20261209113702_room_gift_trophies_four_times.sql` — SQL review and target-schema mapping pending
169. [ ] `supabase/migrations/20261209113703_room_rewards_thresholds_four_times.sql` — SQL review and target-schema mapping pending
170. [ ] `supabase/migrations/20261209120500_correct_room_trophy_thresholds_and_1to1_conversion.sql` — SQL review and target-schema mapping pending
171. [ ] `supabase/migrations/20261209172106_unify_per_second_game_clocks.sql` — SQL review and target-schema mapping pending
172. [ ] `supabase/migrations/20261210020000_room_coin_weekly_limits_four_times.sql` — SQL review and target-schema mapping pending
173. [ ] `supabase/migrations/20261210030000_correct_room_coin_middle_tier_limits.sql` — SQL review and target-schema mapping pending
174. [ ] `supabase/migrations/20261210050000_triple_room_support_reward_amounts.sql` — SQL review and target-schema mapping pending
175. [ ] `supabase/migrations/20261210080000_room_coin_percentage_uses_lifetime_room_trophy.sql` — SQL review and target-schema mapping pending
176. [ ] `supabase/migrations/20261210125229_world_rocket_launch_banner.sql` — SQL review and target-schema mapping pending
177. [ ] `supabase/migrations/20261210130000_room_coin_claim_system_notifications.sql` — SQL review and target-schema mapping pending
178. [ ] `supabase/migrations/20261210131943_room_rocket_unique_reward_recipient_selection.sql` — SQL review and target-schema mapping pending
179. [ ] `supabase/migrations/20261210143612_greedy_big_win_announcements.sql` — SQL review and target-schema mapping pending
180. [ ] `supabase/migrations/20261210150000_shared_message_center_data.sql` — SQL review and target-schema mapping pending
181. [ ] `supabase/migrations/20261211005000_fix_room_rocket_pending_contributions.sql` — SQL review and target-schema mapping pending
182. [ ] `supabase/migrations/20261211100000_fix_room_gift_unit_price_constraint.sql` — SQL review and target-schema mapping pending
183. [ ] `supabase/migrations/20261211110000_room_hourly_visit_ranking.sql` — SQL review and target-schema mapping pending
184. [ ] `supabase/migrations/20261211113000_official_events_feed.sql` — SQL review and target-schema mapping pending
185. [ ] `supabase/migrations/20261212115335_harden_user_wallet_privileges.sql` — SQL review and target-schema mapping pending
186. [ ] `supabase/migrations/20261212115756_restrict_trigger_function_execution.sql` — SQL review and target-schema mapping pending
187. [ ] `supabase/migrations/20261212120005_create_gold_wallet_for_each_profile.sql` — SQL review and target-schema mapping pending
188. [ ] `supabase/migrations/20261212182654_moment_feed.sql` — SQL review and target-schema mapping pending
189. [ ] `supabase/migrations/20261213100000_moment_gift_wallet.sql` — SQL review and target-schema mapping pending
190. [ ] `supabase/migrations/20261213150000_greedy_per_user_game_history_cap.sql` — SQL review and target-schema mapping pending
191. [ ] `supabase/migrations/20261213170000_activate_all_greedy_game_clocks.sql` — SQL review and target-schema mapping pending
192. [ ] `supabase/migrations/20261215010000_profile_background_and_account_level.sql` — SQL review and target-schema mapping pending
193. [ ] `supabase/migrations/20261215190000_wallet_history_retention.sql` — SQL review and target-schema mapping pending
194. [ ] `supabase/migrations/20261215193000_wealth_charm_experience_gift_rules.sql` — SQL review and target-schema mapping pending
195. [ ] `supabase/migrations/20261215200000_founder_managed_gift_catalog.sql` — SQL review and target-schema mapping pending
196. [ ] `supabase/migrations/20261215210000_coin_seller_manual_transfers.sql` — SQL review and target-schema mapping pending
197. [ ] `supabase/migrations/20261216120000_special_id_applications.sql` — SQL review and target-schema mapping pending

## 9. Feature preservation and migration ownership matrix

| Feature domain | Key source/API areas | Required migration checks |
|---|---|---|
| Authentication and identity | `mobile/appwrite.js`, `/api/auth/*` | Signup/login, Google OAuth, verification, reset, refresh, revocation, account linking, stable user IDs |
| Profiles and privacy | `/api/profile`, `/api/public-profile/*` | Private fields, profile assets, privacy and ownership |
| Rooms and roles | `/api/rooms/*` | Owner/admin/member/visitor permissions, one room per creator, room ID and password behavior |
| Voice and mic | room mic/presence routes, LiveKit config | Server-issued tokens, participant authorization, mute/seat rules, reconnects |
| Chat and messaging | room messages, direct messages, message center | Persistence, realtime auth, no stale messages beyond intended retention |
| Families | `/api/families/*` | Sequential family IDs, roles, membership, progression and eligible gift accounting |
| Wallet and gifts | `/api/wallet/*`, room gift routes, coin ledger | Atomic ledger, idempotency, balances, 50/50 gift distribution, Diamond conversion, seller transfers |
| Greedy games | `/api/games/*` and game RPCs | All 10 games, server clock, bet deduction, result/payout integrity, history and caps |
| Room treasure/coins | room treasure, coins, trophy, activity routes | Shared progress, eligibility, reward recipient uniqueness, daily reset, owner claim |
| CP Space | `/api/cp/*`, CP assets | Relationship state, requests, rings, level-specific artwork and DP overlays |
| Events/Moments/social | events, discover, Moments tables and channels | Likes, comments, gifts, notifications, permissions and feed behavior |
| Props/VIP/SVIP | `/api/props/*`, `/api/vip/*` | Catalog, purchase, inventory, equip, entitlements |
| Assets and media | `/api/assets/manifest`, Appwrite storage calls | Private upload, validation, signed access, quotas, asset versioning |
| Founder controls | `/api/founder/*`, `/api/config`, runtime config | Founder-only authority, audit, preview, publish, rollback and cache invalidation |
| Security | `/api/admin/security/*` | Device/session tracking, blocks, security events, rate limits and audit |

All existing UI, navigation, artwork, animations, IDs, role rules, game rules and wallet semantics remain preservation constraints.

## 10. Runtime/deployment dependency status

| Component | Current repository evidence | Step 1 assessment |
|---|---|---|
| PostgreSQL | `pg` dependency and compatibility client | Existing backend already speaks PostgreSQL through an adapter; final schema compatibility not proven |
| Express API | `server/server.js` | Exists; route behavior must be preserved and tested |
| Appwrite | Mobile SDK and `mobile/appwrite.js` | Still active dependency; not yet replaced |
| Supabase legacy | 197 SQL migrations, client direct table/RPC/realtime references | Significant historical and client coupling remains; complete call-site tracing still required |
| Neon | Legacy naming in adapter/docs/config | Provider-specific naming/config needs neutralization and validation |
| Render | Old hosting/deployment references in prior config/history | Confirm all production runtime assumptions before retirement |
| LiveKit | Docker Compose service/config | Server container foundation exists; app tokens, auth and mobile join flow still required |
| Caddy/HTTPS | Deployment Caddy config | Deployment foundation exists; real domain/cert test pending |
| Private media | Appwrite Storage upload integration | VPS replacement not complete |
| Runtime UI config | Bootstrap endpoint/cache/registry | Foundation only; not every screen remotely rendered |
| CI/CD | GitHub Actions workflows | Build and validation workflows exist; production deploy remains gated |

## 11. Step 1 completion checklist

- [x] Repository tree and technology stack inventoried.
- [x] Backend route method/path register generated.
- [x] Backend table and RPC literal references generated.
- [x] Mobile table/RPC and Realtime channel references generated.
- [x] Appwrite account/storage call inventory generated.
- [x] All historical SQL migration filenames registered.
- [x] Feature preservation matrix created.
- [x] Runtime/deployment dependency status recorded.
- [x] Cross-check Appwrite SDK call sites and mobile direct data/realtime references.
- [x] Register every tracked historical SQL migration filename for follow-on schema review.

**Step 1 result:** The source-level baseline and dependency inventory is complete and committed. This means the repository, mobile/server dependencies, API surface, literal data/RPC references, realtime channels, historical SQL file set, feature domains and known provider couplings have been recorded. It does **not** mean the SQL files have been semantically converted, the live database has been inspected, or the VPS migration is ready. Those are Step 2 design/migration tasks and remain gated by tests and data reconciliation.
