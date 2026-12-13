# Mobile Supabase migration inventory

Source audited: `mobile/App.js` on `main` (704,531 characters).

The mobile client still directly depends on Supabase. Do not remove the Render Supabase environment variables or deploy the partial compatibility backend until every item below has been migrated and tested.

## Direct table/storage references found

```
talkzy-community-activities (storage bucket)
talkzy-room-chat (storage bucket)
talkzy-rooms
talkzy_coin_ledger
talkzy_diamond_wallets
talkzy_direct_messages
talkzy_friend_requests
talkzy_friendships
talkzy_greedy_win_announcements
talkzy_lucky_bag_claims
talkzy_lucky_bags
talkzy_moment_comments
talkzy_moment_follows
talkzy_moment_likes
talkzy_moment_notifications
talkzy_moment_topic_members
talkzy_moments
talkzy_official_announcements
talkzy_profile_private
talkzy_profiles
talkzy_room_game_lobbies
talkzy_room_settings
talkzy_rooms
talkzy_user_effect_preferences
talkzy_user_notifications
talkzy_wallets
talkzy_world_rocket_launches
```

## Auth methods requiring Appwrite equivalents

- exchangeCodeForSession
- getSession
- onAuthStateChange
- refreshSession
- setSession
- signInWithOAuth
- signInWithPassword
- signOut
- signUp

## RPCs requiring Neon-backed transactional implementations

- talkzy_lucky_bag_claim
- talkzy_moment_send_gift

## Realtime

18 Supabase channel subscriptions are present, covering room headers, mic/approval/reactions/chat/gifts, world notifications/rocket launches, greedy wins, wallets, lucky bags, treasure, shared message center, and public game lobbies. Replace with authenticated Cloudflare-to-mobile realtime delivery (or a verified polling strategy) without losing event coverage.

## Release gate

1. Migrate all auth/session flows to Appwrite.
2. Route all database reads/writes through the Cloudflare API backed by Neon.
3. Implement both RPCs as atomic Neon transactions with idempotency and authorization.
4. Migrate both storage buckets to Appwrite Storage and update upload/download/delete paths.
5. Replace all 18 realtime subscriptions and verify room/game/wallet event behavior.
6. Run end-to-end tests against Appwrite + Neon + Worker + Android build.
7. Only then deploy the replacement backend and remove Supabase environment variables.

This is an inventory, not a claim that the migration is complete.
