'use strict';

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const GLOBAL_READ_CHANNELS = new Set([
  'talkzy-world-lucky-bag-notifications',
  'talkzy-world-rocket-launches',
  'talkzy-global-greedy-big-wins',
  'talkzy-public-game-lobbies'
]);

const ROOM_CHANNELS = [
  ['room-mic-reactions-', 'mic-reactions', ['mic_reaction']],
  ['room-mic-sync-', 'read-only', []],
  ['room-approval-sync-', 'read-only', []],
  ['room-chat-sync-', 'read-only', []],
  ['room-gift-feed-', 'gift-feed', ['room_gift']],
  ['room-level-header-', 'read-only', []],
  ['room-level-', 'read-only', []],
  ['room-trophy-header-', 'read-only', []],
  ['room-treasure-', 'read-only', []],
  ['room-games-', 'games', ['game_event']],
  ['lucky-bag-room-feed-', 'read-only', []]
];

function resolveRealtimeChannel(channel) {
  const value = String(channel || '');
  if (GLOBAL_READ_CHANNELS.has(value)) {
    return { scope: 'global', name: value, writableEvents: value === 'talkzy-world-lucky-bag-notifications' ? ['world_lucky_bag'] : [] };
  }

  const privateGame = new RegExp('^room-games-private-(' + UUID + ')-(\\d+-' + UUID + ')-(' + UUID + ')-(' + UUID + ')$','i').exec(value);
  if (privateGame) {
    return {
      scope: 'room', kind: 'private-game', roomId: privateGame[1],
      lobbyId: privateGame[2], hostId: privateGame[3], recipientId: privateGame[4],
      writableEvents: ['private_game_state']
    };
  }

  const privateUser = new RegExp('^talkzy-(gift-banner-feed|shared-message-center)-(' + UUID + ')$','i').exec(value);
  if (privateUser) return { scope: 'user', kind: privateUser[1], userId: privateUser[2], writableEvents: [] };

  for (const [prefix, kind, writableEvents] of ROOM_CHANNELS) {
    if (!value.startsWith(prefix)) continue;
    const roomId = value.slice(prefix.length);
    if (!new RegExp('^' + UUID + '$','i').test(roomId)) return null;
    return { scope: 'room', kind, roomId, writableEvents };
  }

  return null;
}

module.exports = { resolveRealtimeChannel };
