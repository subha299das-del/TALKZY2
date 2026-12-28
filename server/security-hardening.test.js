'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveRealtimeChannel } = require('./realtime-channel-policy');
const { databaseSslConfig } = require('./database-ssl');
const { canJoinRoomGameRecord } = require('./room-game-policy');

const roomId = '6a5c7eb3-80f5-4da5-b50c-04a49253ac0e';
const userId = '13579350-80f5-4da5-b50c-04a49253ac0e';

test('room channels are classified with their exact room identifier', () => {
  for (const prefix of [
    'room-mic-reactions-', 'room-mic-sync-', 'room-approval-sync-',
    'room-chat-sync-', 'room-gift-feed-', 'room-level-header-',
    'room-level-', 'room-trophy-header-', 'room-treasure-',
    'room-games-', 'lucky-bag-room-feed-'
  ]) {
    const policy = resolveRealtimeChannel(prefix + roomId);
    assert.equal(policy?.scope, 'room', prefix);
    assert.equal(policy?.roomId, roomId, prefix);
  }
});

test('private game topics bind room, lobby, host and recipient', () => {
  const lobbyId = '1760000000000-' + userId;
  const recipientId = '24579350-80f5-4da5-b50c-04a49253ac0e';
  const topic = 'room-games-private-' + roomId + '-' + lobbyId + '-' + userId + '-' + recipientId;
  const policy = resolveRealtimeChannel(topic);
  assert.equal(policy?.kind, 'private-game');
  assert.equal(policy?.roomId, roomId);
  assert.equal(policy?.lobbyId, lobbyId);
  assert.equal(policy?.hostId, userId);
  assert.equal(policy?.recipientId, recipientId);
});

test('private user topics are identified and unrelated topics are denied', () => {
  assert.equal(resolveRealtimeChannel('talkzy-gift-banner-feed-' + userId)?.userId, userId);
  assert.equal(resolveRealtimeChannel('talkzy-shared-message-center-' + userId)?.userId, userId);
  assert.equal(resolveRealtimeChannel('room-mic-reactions-not-a-room-id'), null);
  assert.equal(resolveRealtimeChannel('room-unknown-' + roomId), null);
  assert.equal(resolveRealtimeChannel('arbitrary-private-topic'), null);
});

test('only the explicit public read channels are public', () => {
  assert.equal(resolveRealtimeChannel('talkzy-public-game-lobbies')?.scope, 'global');
  assert.equal(resolveRealtimeChannel('talkzy-global-greedy-big-wins')?.scope, 'global');
  assert.equal(resolveRealtimeChannel('talkzy-private-notifications'), null);
});

test('database TLS verifies certificates unless explicitly disabled', () => {
  assert.deepEqual(databaseSslConfig({}), { rejectUnauthorized: true });
  assert.deepEqual(databaseSslConfig({ DATABASE_SSL_CA: 'test-ca' }), { rejectUnauthorized: true, ca: 'test-ca' });
  assert.equal(databaseSslConfig({ DATABASE_SSL: 'disable' }), false);
});

test('room game joins require a live, matching, non-full lobby and a different host', () => {
  const now = Date.parse('2026-12-28T08:00:00.000Z');
  const room = { id: roomId, status: 'active' };
  const lobby = {
    lobby_id: '1760000000000-' + userId,
    room_id: roomId,
    host_user_id: userId,
    game_name: 'Ludo',
    expires_at: '2026-12-28T08:10:00.000Z',
    player_count: 2,
    max_players: 4
  };
  const guestId = '24579350-80f5-4da5-b50c-04a49253ac0e';
  assert.equal(canJoinRoomGameRecord(room, guestId, lobby, now), true);
  assert.equal(canJoinRoomGameRecord(room, userId, lobby, now), false);
  assert.equal(canJoinRoomGameRecord({ ...room, status: 'closed' }, guestId, lobby, now), false);
  assert.equal(canJoinRoomGameRecord(room, guestId, { ...lobby, room_id: guestId }, now), false);
  assert.equal(canJoinRoomGameRecord(room, guestId, { ...lobby, expires_at: '2026-12-28T07:59:59.000Z' }, now), false);
  assert.equal(canJoinRoomGameRecord(room, guestId, { ...lobby, player_count: 4 }, now), false);
  assert.equal(canJoinRoomGameRecord(room, guestId, { ...lobby, game_name: 'Unlisted Game' }, now), false);
});
