'use strict';

const ROOM_GAME_NAMES = new Set([
  '29', 'Ludo', 'Carrom', 'Playcards – Breez', 'UNO', 'Monster Crush',
  'Snakes and Ladders', 'Jackaroo'
]);

function canJoinRoomGameRecord(room, userId, lobby, now = Date.now()) {
  if (!room || room.status !== 'active' || !lobby) return false;
  if (lobby.room_id !== room.id || lobby.host_user_id === userId) return false;
  if (!ROOM_GAME_NAMES.has(String(lobby.game_name || ''))) return false;
  if (typeof lobby.lobby_id !== 'string' ||
      !lobby.lobby_id.endsWith('-' + String(lobby.host_user_id || ''))) return false;
  const expiresAt = Date.parse(lobby.expires_at);
  const count = Number(lobby.player_count);
  const maximum = Number(lobby.max_players);
  return Number.isFinite(expiresAt) && expiresAt > now &&
    Number.isInteger(count) && Number.isInteger(maximum) &&
    count >= 1 && maximum >= 1 && count < maximum;
}

module.exports = { canJoinRoomGameRecord };
