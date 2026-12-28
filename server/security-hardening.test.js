'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { resolveRealtimeChannel } = require('./realtime-channel-policy');
const { databaseSslConfig } = require('./database-ssl');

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
  const topic = 'room-games-private-' + roomId + '-' + lobbyId + '-' + userId + '-' + roomId;
  const policy = resolveRealtimeChannel(topic);
  assert.equal(policy?.kind, 'private-game');
  assert.equal(policy?.roomId, roomId);
  assert.equal(policy?.lobbyId, lobbyId);
  assert.equal(policy?.hostId, userId);
  assert.equal(policy?.recipientId, roomId);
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
