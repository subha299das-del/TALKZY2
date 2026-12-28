import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, StatusBar, Dimensions, Image } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Path, Polygon, Circle, Rect, G, Text as SvgText } from 'react-native-svg';
import HtmlCssIcon from './HtmlCssIcon';
import { DynamicAssetImage } from './DynamicAssets';
import HtmlRoomLevelScreen from './HtmlRoomLevelScreen';

const LEVELS = [
  { level: 0, name: 'Room Level 0', color: '#777777', glow: '#D0D0D0', mark: '0' },
  { level: 1, name: 'Bronze Room', color: '#B96818', glow: '#FFD36B', mark: 'Ⅰ' },
  { level: 2, name: 'Silver Room', color: '#176BBE', glow: '#B8E8FF', mark: 'Ⅱ' },
  { level: 3, name: 'Gold Room', color: '#A66A0B', glow: '#FFE08A', mark: 'Ⅲ' },
  { level: 4, name: 'Diamond Room', color: '#2446C7', glow: '#D6E9FF', mark: 'Ⅳ' },
  { level: 5, name: 'Honor Room', color: '#7515B9', glow: '#E8B6FF', mark: 'Ⅴ' },
  { level: 6, name: 'Legend Room', color: '#B71F24', glow: '#FFE49A', mark: 'Ⅵ' }
];

const LEVEL_THRESHOLDS = [0, 1266945, 14766945, 44766945, 299766945, 1199766945, 2999766945];
const BENEFITS = [
  ['🏅', 'Room medal', 1],
  ['🎖️', 'Level tags', 1],
  ['🌟', 'Theme reward at every level-up', 1],
  ['👕', null, 2],
  ['💌', null, 4],
  ['🏆', null, 5]
];

const fmt = value => Number(value || 0).toLocaleString('en-IN');

const CREST_PALETTES = {
  1: { dark: '#6C2C08', mid: '#D77A18', light: '#FFF0A0', gem: '#F2A51A', core: '#9B3E08' },
  2: { dark: '#17416C', mid: '#E7F4FF', light: '#FFFFFF', gem: '#19B9FF', core: '#0875C8' },
  3: { dark: '#4E3607', mid: '#D7A52C', light: '#FFF4B0', gem: '#43D36E', core: '#16843C' },
  4: { dark: '#122B83', mid: '#F2D47A', light: '#FFFFFF', gem: '#2677FF', core: '#164BD5' },
  5: { dark: '#4A087D', mid: '#D9A4FF', light: '#FFF1FF', gem: '#B342FF', core: '#8614C9' },
  6: { dark: '#75120F', mid: '#FFD86C', light: '#FFFFFF', gem: '#F12632', core: '#C82020' }
};

const ROOM_LEVEL_BADGES = {
  1: require('./assets/room-level-1-bronze.png'),
  2: require('./assets/room-level-2-silver.png'),
  3: require('./assets/room-level-3-green.png'),
  4: require('./assets/room-level-4-blue.png'),
  5: require('./assets/room-level-5-purple.png'),
  6: require('./assets/room-level-6-red.png')
};

function RoomLevelCrest({ level }) {
  const badge = ROOM_LEVEL_BADGES[Math.max(1, Math.min(6, Number(level ?? 1) || 1))];
  return (
    <View style={{ width: 116, height: 116 }} accessibilityLabel={`Room Level ${level} badge`} accessible>
      <DynamicAssetImage assetKey={"room.badge.level" + Math.max(1, Math.min(6, Number(level ?? 1) || 1))} fallback={badge} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
    </View>
  );
}


export default function RoomLevelPanel({ visible, room, client, api, onRoomUpdated, onClose }) {
  const [liveRoom, setLiveRoom] = useState(room || {});
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [showRules, setShowRules] = useState(false);
  useEffect(() => { const level = Math.max(1, Math.min(6, Number(room?.room_level ?? room?.level ?? 1) || 1)); setLiveRoom(room || {}); setSelectedLevel(level); }, [room?.id]);
  useEffect(() => {
    if (!visible || !room?.id || !client) return undefined;
    let active = true;
    const load = async () => {
      try {
        let data = null;
        if (typeof api === 'function') data = await api('/api/rooms/' + room.id + '/level');
        if (!data) { const result = await client.from('talkzy_rooms').select('id,room_level,room_exp,room_exp_coin_remainder,room_level_expires_at,room_level_cycle_started_at,room_level_updated_at').eq('id', room.id).maybeSingle(); data = result.data; }
        if (data && active) { setLiveRoom(previous => ({ ...previous, ...data })); setSelectedLevel(Math.max(1, Math.min(6, Number(data.room_level || 1) || 1))); if (typeof onRoomUpdated === 'function') onRoomUpdated(data); }
      } catch (error) { console.log('Room level load:', error.message); }
    };
    load();
    const channel = client.channel('room-level-' + room.id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'talkzy_rooms', filter: 'id=eq.' + room.id }, payload => {
      if (active && payload.new) { setLiveRoom(previous => ({ ...previous, ...payload.new })); setSelectedLevel(Math.max(1, Math.min(6, Number(payload.new.room_level || 1) || 1))); if (typeof onRoomUpdated === 'function') onRoomUpdated(payload.new); }
    }).subscribe();
    return () => { active = false; client.removeChannel(channel); };
  }, [visible, room?.id, client, api]);
  const currentLevel = Math.max(1, Math.min(6, Number(liveRoom?.room_level ?? liveRoom?.level ?? 1) || 1));
  const active = LEVELS[selectedLevel] || LEVELS[0];
  const required = LEVEL_THRESHOLDS[selectedLevel] || 0;
  const roomExp = Math.max(0, Number(liveRoom?.room_exp || 0));
  const progress = required > 0 ? Math.max(0, Math.min(1, roomExp / required)) : 0;
  const { width, height } = Dimensions.get('window');

  const move = delta => setSelectedLevel(value => Math.max(1, Math.min(6, value + delta)));

  const badgeUri = Image.resolveAssetSource(ROOM_LEVEL_BADGES[selectedLevel])?.uri || '';
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <StatusBar barStyle="light-content" backgroundColor="#080609" />
      <HtmlRoomLevelScreen
        level={selectedLevel}
        currentLevel={currentLevel}
        name={active.name}
        color={active.color}
        glow={active.glow}
        roomExp={roomExp}
        required={required}
        progress={progress}
        badgeUri={badgeUri}
        onClose={onClose}
        onMove={move}
      />
    </Modal>
  );
}
