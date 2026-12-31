# TALKZY backend migrations

The additive migrations in this directory are tracked by `migrate.js`. The runner uses a PostgreSQL advisory lock, stores SHA-256 checksums, refuses edits to already-applied migrations, and never runs automatically during API startup.

## Existing Neon database

The current Neon database may already contain these changes but may not yet have a migration ledger. Do **not** run `npm run migrate` against that database until its schema has been checked against every SQL file in this directory.

After verifying that all listed migrations are already present, create a baseline ledger (this records them; it does not execute their SQL):

```sh
TALKZY_CONFIRM_EXISTING_SCHEMA=1 npm run migrate:baseline
```

**Production baseline recorded on 2026-12-28:** the live Neon schema was checked against the initial 14 timestamped migrations, including the family tables/triggers/indexes, sequential ID sequence, Crash Rocket clock function, Billionaire 9 free-spin/jackpot/chest functions and constraints, and profile schema alignment. The 14 SHA-256 checksums were recorded in `public.talkzy_schema_migrations`; no historical migration SQL was replayed. The later `20261228170000_room_gift_presence_and_family_eligibility.sql` migration was applied and checksum-recorded on the same date. It requires the gift sender to be present in the room and excludes room tourists from family gift progress while preserving their ability to send gifts.

Then inspect the ledger:

```sh
npm run migrate:status
```

## Applying new migrations

1. Add a new timestamped SQL file. Never edit a migration that has already been applied.
2. Review the SQL and back up the database.
3. Run:

```sh
npm run migrate
```

The runner applies pending files in filename order. It is an operator-invoked command; deploying the API does not automatically change the database.

## Scope limitation

This runner tracks only the additive SQL files in `server/migrations/`. It does not replay the historical `supabase/migrations/` archive and is not a complete empty-database bootstrap. The initial TALKZY schema still needs a separately verified baseline/snapshot before a brand-new Neon database can be recreated from this repository alone.


## Special ID catalogue and review

The migration `20261229120000_special_id_catalogue_and_review.sql` creates the Neon-backed Special ID catalogue, application state, and review queue. It is tracked by the same `server/migrate.js` runner. After reviewing the SQL and checking the target database, run `npm run migrate:status` first, then apply pending migrations with `npm run migrate`. The Founder APIs are `PUT /api/owner/unique-id/catalog`, `GET /api/owner/unique-id/applications`, and `PATCH /api/owner/unique-id/applications/:id`; user catalogue reads use `GET /api/unique-id/catalog`.


## Royal Fruit Crown payout and global clock

The migration `20261229140000_royal_fruit_crown_payout_and_clock.sql` adds the current player's settled round payout to the live state response as `my_winning_amount`, then installs and schedules the existing unified game-clock dispatcher through Neon `pg_cron` at one-second intervals. Applied to the Neon `TALKZY-Backend` production branch on 2026-12-28. The production compute was configured with `cron.database_name=talkzy` and restarted; the `talkzy-unified-game-clock` job is active at a one-second interval. Live verification confirmed successful cron executions and continuously advancing 52-second Fruit Crown rounds. The migration is additive and does not modify fruit rules, multipliers, bets, wallets, or historical records.


## Lucky Elephant Founder wallet settlement

The migration `20261229160000_lucky_elephant_founder_wallet_settlement.sql` routes each accepted Lucky Elephant stake from the player wallet into the Founder wallet (TALKZY ID `1357935`). Winning payouts are debited from the Founder wallet and credited to winners in the same database transaction, with ledger entries for both sides. If the Founder wallet cannot cover a round's aggregate payout, settlement fails safely rather than creating a negative wallet balance. The migration was applied and checksum-recorded on 2026-12-29. The mobile Founder Control Center queues Fruit Basket / Chicken Biryani special results through the authenticated Founder identity.


## Three Patti suit tie-break

The migration `20261229210000_three_patti_suit_tiebreak.sql` updates the server-authoritative hand scorer to apply the published suit order when hand ranks and card values are equal: Spade > Heart > Club > Diamond. It preserves the existing hand-category and rank ordering, and includes migration-time checks for high-card and trail tie-breaks. Apply it with the normal reviewed `npm run migrate` workflow after verifying the target Neon branch.


## Lucky 777 orphan-slot cleanup

The migration `20261229160000_lucky777_slot_cleanup.sql` removes only Lucky 777 result slots older than ten minutes that are not referenced by any spin. Its scheduled cleanup uses the valid Neon pg_cron expression `*/10 * * * *`. It does not delete spin records or the per-user game-history ledger; Lucky 777 history display remains capped at 10,000 while the per-user/per-game history retention cap remains 20,000.


## Shared Greedy result-slot retention

The migration `20261229220000_greedy_slot_retention.sql` schedules ten-minute cleanup for Royal 77, Divine Jackpot, and Billionaire 9 per-second result slots. Royal 77 and Billionaire 9 retain every slot referenced by a recorded spin; Divine Jackpot persists its result in the spin/history record and prunes only old shared slot-cache rows. The migration does not alter spin rows or the per-user/per-game history retention cap.


## Three Patti independent clock

The migration `20261229230000_three_patti_clock_cron.sql` schedules the existing server-authoritative Three Patti tick in Neon every second. This keeps betting, reveal, highlight, result, and payout phases moving even when the Render web service sleeps or restarts. The tick uses the existing advisory lock and does not change the 30s/2.5s/0.9s/5s phase timings or the 2.9x payout rule.


## Three Patti phase-transition guard

The migration `20261229240000_three_patti_phase_guard.sql` advances each round by at most one phase per clock tick. This prevents the 0.9-second highlight stage from being skipped when a one-second clock tick crosses both the reveal and highlight thresholds. Existing phase thresholds, winning-hand rules, and 2.9x payouts are preserved.


## Lucky Elephant pending Founder-funded payouts

The migration `20261230100000_lucky_elephant_pending_payouts.sql` prevents a low Founder wallet balance from rolling back the Lucky Elephant round transition. Any winning payouts that cannot be funded immediately are recorded in `talkzy_lucky_elephant_pending_payouts` and retried by the server-authoritative round function on subsequent ticks. Each queued payout is credited exactly once in the same transaction as its Founder debit and paired ledger entries. Apply only after checking the target Neon schema and migration status; this repository change does not apply the migration to production.


## Family progress follows the gift sender

The migration `20270101010000_family_progress_follows_gift_sender.sql` changes room-gift family progression so the sender's own family receives the family points, regardless of which room the gift is sent in or the sender's role inside that room. The room still receives its normal room-level EXP for every gift. A sender with no family contributes no family points. The gift API still requires the sender to be present in the room. This migration must be reviewed and applied to the intended Neon database with `npm run migrate`; deploying the API alone does not apply it.
