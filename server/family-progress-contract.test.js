'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const migrationDir = path.join(__dirname, 'migrations');
const roomGiftMigration = fs.readFileSync(
  path.join(migrationDir, '20261228170000_room_gift_presence_and_family_eligibility.sql'),
  'utf8'
);
const familyRoomOnlyMigration = fs.readFileSync(
  path.join(migrationDir, '20261227100000_family_room_only_progress.sql'),
  'utf8'
);
const identityClient = fs.readFileSync(path.join(__dirname, 'neon-data-client.js'), 'utf8');

test('family progress excludes room tourists but counts present room owners, admins and members', () => {
  assert.match(roomGiftMigration, /presence_role\s+IN\s*\(\s*'owner'\s*,\s*'admin'\s*,\s*'member'\s*\)/);
  assert.match(roomGiftMigration, /presence\.room_id\s*=\s*NEW\.room_id/);
  assert.match(roomGiftMigration, /presence\.user_id\s*=\s*NEW\.sender_id/);
});

test('room gift RPC requires both sender and recipient to be present', () => {
  assert.match(roomGiftMigration, /user_id=p_user_id\) then raise exception 'SENDER_NOT_PRESENT'/);
  assert.match(roomGiftMigration, /user_id=p_recipient_id\) then raise exception 'RECIPIENT_NOT_PRESENT'/);
});

test('family progression remains room-gift-only', () => {
  assert.match(familyRoomOnlyMigration, /DROP TRIGGER IF EXISTS talkzy_family_progress_moment_gift/);
  assert.match(familyRoomOnlyMigration, /source_type = 'talkzy_moment_gifts'/);
});

test('first-time Appwrite identity mapping is serialized per Appwrite user', () => {
  assert.match(identityClient, /pg_advisory_xact_lock\(hashtextextended\(\$1, 0\)\)/);
});
