'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../..');
const mobile = fs.readFileSync(path.join(root, 'mobile/App.js'), 'utf8');
const server = fs.readFileSync(path.join(root, 'server/server.js'), 'utf8');
const migration = fs.readFileSync(path.join(root, 'supabase/migrations/20261226050000_complete_moment_actions_and_catalog_pricing.sql'), 'utf8');

test('Moment feed supports pagination, retries and excludes soft-deleted posts', () => {
  assert.match(mobile, /async function loadMoreMomentFeed\(/);
  assert.match(mobile, /const start = momentFeedOffset/);
  assert.match(mobile, /setMomentFeedOffset\(start \+ page\.length\)/);
  assert.match(mobile, /Load more Moments/);
  assert.match(mobile, /Load more topic posts/);
  assert.match(mobile, /momentFeedError/);
  assert.match(mobile, /publicProfileMoments\.map\(renderMomentPost\)/);
  assert.match(mobile, /pagingEnabled/);
  assert.match(mobile, /deleted_at', null/);
});

test('Moment owner actions support editing and reversible-safe soft deletion', () => {
  assert.match(mobile, /Edit text\/topic/);
  assert.match(mobile, /deleted_at: new Date\(\)\.toISOString\(\)/);
  assert.match(server, /writeFields: \['body','topic','deleted_at'\]/);
});

test('Moment repost and report actions are backed by database records', () => {
  assert.match(mobile, /from\('talkzy_moment_reposts'\)/);
  assert.match(mobile, /from\('talkzy_moment_reports'\)/);
  assert.match(migration, /create table if not exists public\.talkzy_moment_reposts/i);
  assert.match(migration, /create table if not exists public\.talkzy_moment_reports/i);
  assert.match(server, /talkzy_moment_reposts: \{ read: 'public'/);
  assert.match(server, /talkzy_moment_reports: \{ read: 'owner'/);
});

test('Moment gift charges use the active founder-managed catalogue price', () => {
  assert.match(migration, /select moment_price into v_unit_price[\s\S]*?gift_name=p_gift_name and active=true/i);
  assert.match(migration, /p_quantity::bigint \* v_unit_price/i);
  assert.match(migration, /p_sender_id uuid/i);
  assert.match(migration, /v_sender uuid := p_sender_id/i);
  assert.match(server, /p_sender_id: req\.talkzyUser\.id/);
  assert.match(mobile, /momentGiftCatalog\.find\(gift => gift\.gift_name === momentGiftName\)/);
  assert.doesNotMatch(mobile, /momentGiftCatalog\.find\(gift => gift\.gift_name === momentGiftName\)\?\.moment_price \|\| 60000/);
  assert.match(mobile, /Gift catalogue unavailable/);
  assert.match(server, /quantity > 7777/);
  assert.match(server, /momentGiftLimiter/);
});

test('Founder can review and resolve Moment reports', () => {
  assert.match(server, /get\('\/api\/admin\/moment-reports', ownerAuth/);
  assert.match(server, /patch\('\/api\/admin\/moment-reports\/:reportId', ownerAuth/);
});
