-- Empty, provider-neutral PostgreSQL namespace foundation for the VPS.
-- Domain tables are intentionally added only after source-schema reconciliation.
CREATE SCHEMA IF NOT EXISTS identity;
CREATE SCHEMA IF NOT EXISTS profile;
CREATE SCHEMA IF NOT EXISTS social;
CREATE SCHEMA IF NOT EXISTS rooms;
CREATE SCHEMA IF NOT EXISTS wallet;
CREATE SCHEMA IF NOT EXISTS games;
CREATE SCHEMA IF NOT EXISTS progression;
CREATE SCHEMA IF NOT EXISTS catalog;
CREATE SCHEMA IF NOT EXISTS media;
CREATE SCHEMA IF NOT EXISTS platform;

COMMENT ON SCHEMA identity IS 'TALKZY VPS-owned accounts, credentials, OAuth identities and sessions.';
COMMENT ON SCHEMA profile IS 'TALKZY VPS-owned profile and user settings data.';
COMMENT ON SCHEMA social IS 'TALKZY VPS-owned social graph, Moments and notifications.';
COMMENT ON SCHEMA rooms IS 'TALKZY VPS-owned rooms, membership, presence, chat and room state.';
COMMENT ON SCHEMA wallet IS 'TALKZY VPS-owned financial accounts, immutable ledger and transfers.';
COMMENT ON SCHEMA games IS 'TALKZY VPS-owned game rounds, bets and settlement state.';
COMMENT ON SCHEMA progression IS 'TALKZY VPS-owned levels, EXP, families, trophies and rewards.';
COMMENT ON SCHEMA catalog IS 'TALKZY VPS-owned gifts, props, VIP and CP catalogues.';
COMMENT ON SCHEMA media IS 'TALKZY VPS-owned private media metadata and access control.';
COMMENT ON SCHEMA platform IS 'TALKZY VPS-owned runtime config, audit and platform operations.';
