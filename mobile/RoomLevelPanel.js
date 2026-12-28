import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, StatusBar, Dimensions, Image } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Path, Polygon, Circle, Rect, G, Text as SvgText } from 'react-native-svg';
import HtmlCssIcon from './HtmlCssIcon';
import { DynamicAssetImage } from './DynamicAssets';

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

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <StatusBar barStyle="light-content" backgroundColor="#080609" />
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.62)' }}>
        <View style={{ height: Math.min(height * 0.80, 820), backgroundColor: '#090D18', borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden', borderWidth: 1, borderColor: '#5945A4' }}>
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '65%', backgroundColor: '#11152A' }}>
            <View style={{ position: 'absolute', top: 0, left: -80, width: width * 0.65, height: 190, borderRadius: 150, backgroundColor: 'rgba(124,92,252,0.25)' }} />
            <View style={{ position: 'absolute', top: 0, right: -90, width: width * 0.7, height: 190, borderRadius: 150, backgroundColor: 'rgba(40,157,190,0.16)' }} />
            <View style={{ position: 'absolute', top: 80, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.54)' }} />
          </View>

          <View style={{ height: 62, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, backgroundColor: 'rgba(20,27,43,0.96)', borderBottomWidth: 1, borderBottomColor: '#30285A' }}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close Room Level" onPress={onClose} style={{ width: 42, height: 42, justifyContent: 'center' }}><HtmlCssIcon name="back" size={27} color="#FFFFFF" /></TouchableOpacity>
            <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '900', letterSpacing: 0.6 }}>ROOM LEVEL</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Room level description" onPress={() => setShowRules(true)} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFFFFF', fontSize: 22, borderWidth: 1.5, borderColor: '#FFFFFF', borderRadius: 15, width: 27, height: 27, textAlign: 'center', fontWeight: '800' }}>?</Text></TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
            <View style={{ alignItems: 'center', paddingTop: 8 }}>
              <Text style={{ color: active.glow, fontSize: 22, fontWeight: '900', letterSpacing: 2, textShadowColor: active.color, textShadowRadius: 12 }}>LV.{selectedLevel}</Text>
            </View>
            <View style={{ height: 54, marginTop: 1, position: 'relative' }}>
              <View style={{ position: 'absolute', left: 25, right: 25, top: 11, height: 40, borderTopWidth: 2, borderTopColor: '#B9A17A', borderTopLeftRadius: 150, borderTopRightRadius: 150, opacity: 0.85 }} />
              <TouchableOpacity onPress={() => move(-1)} disabled={selectedLevel === 1} style={{ position: 'absolute', left: 10, top: 22, alignItems: 'center' }}>
                <Text style={{ color: '#C6B89E', fontSize: 14 }}>{selectedLevel > 1 ? 'Lv.' + (selectedLevel - 1) : ''}</Text>
                <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: '#7C5CFC', marginTop: 2 }} />
              </TouchableOpacity>
              <View style={{ position: 'absolute', top: 4, alignSelf: 'center', width: 17, height: 17, borderRadius: 10, backgroundColor: '#FFFFFF', borderWidth: 3, borderColor: '#7C5CFC', shadowColor: '#8B73FF', shadowOpacity: 1, shadowRadius: 9, elevation: 8 }} />
              <TouchableOpacity onPress={() => move(1)} disabled={selectedLevel === 6} style={{ position: 'absolute', right: 10, top: 22, alignItems: 'center' }}>
                <Text style={{ color: '#C6B89E', fontSize: 14 }}>{selectedLevel < 6 ? 'Lv.' + (selectedLevel + 1) : ''}</Text>
                <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: '#BFA36C', marginTop: 2 }} />
              </TouchableOpacity>
            </View>

            <View style={{ alignItems: 'center', paddingTop: 2 }}>
              <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                <RoomLevelCrest level={selectedLevel} />
              </View>
              <View style={{ marginTop: 12, minWidth: 204, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 18, borderWidth: 1.5, borderColor: active.glow, backgroundColor: '#171D32', alignItems: 'center', shadowColor: active.glow, shadowOpacity: 0.6, shadowRadius: 8, elevation: 8 }}>
                <Text style={{ color: '#FFF8E5', fontSize: 16, fontWeight: '900' }}>{active.name}</Text>
              </View>
            </View>

            <View style={{ marginHorizontal: 16, marginTop: 22, padding: 16, borderRadius: 20, borderWidth: 1, borderColor: '#51448C', backgroundColor: '#141B2B' }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <View>
                  <Text style={{ color: '#AFA8D5', fontSize: 11, fontWeight: '800', letterSpacing: 1.2 }}>ROOM EXPERIENCE</Text>
                  <Text style={{ color: '#FFFFFF', fontSize: 21, fontWeight: '900', marginTop: 3 }}>{fmt(roomExp)} <Text style={{ color: '#A995FF', fontSize: 12 }}>EXP</Text></Text>
                </View>
                <View style={{ paddingHorizontal: 11, paddingVertical: 7, borderRadius: 12, backgroundColor: '#272044', borderWidth: 1, borderColor: '#6553B2' }}>
                  <Text style={{ color: '#D8CEFF', fontSize: 11, fontWeight: '900' }}>LV.{currentLevel} CURRENT</Text>
                </View>
              </View>
              <View style={{ height: 10, borderRadius: 8, backgroundColor: '#292D42', overflow: 'hidden' }}>
                <View style={{ width: (progress * 100) + '%', height: 10, borderRadius: 8, backgroundColor: '#8B73FF' }} />
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 9 }}>
                <Text style={{ color: '#AAA6C4', fontSize: 11 }}>{Math.round(progress * 100)}% progress</Text>
                <Text style={{ color: '#E8DFFF', fontSize: 11, fontWeight: '800' }}>{fmt(required)} EXP target</Text>
              </View>
            </View>

            <View style={{ marginHorizontal: 16, marginTop: 18, borderWidth: 1.3, borderColor: '#51448C', borderRadius: 22, backgroundColor: '#141B2B', paddingHorizontal: 13, paddingTop: 15, paddingBottom: 20 }}>
              <View style={{ alignSelf: 'center', paddingHorizontal: 28, paddingVertical: 7, borderBottomLeftRadius: 18, borderBottomRightRadius: 18, backgroundColor: '#272044', borderWidth: 1, borderColor: '#6553B2', marginTop: -15, marginBottom: 22 }}>
                <Text style={{ color: '#D8CEFF', fontSize: 18, fontWeight: '800' }}>Level Benefits</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around' }}>
                {BENEFITS.map(([icon, label, unlockLevel], benefitIndex) => {
                  const unlocked = selectedLevel >= unlockLevel;
                  return <View key={icon} style={{ width: '31%', minHeight: 102, alignItems: 'center', paddingTop: 10, opacity: unlocked ? 1 : 0.42 }}>
                    <View style={{ width: 62, height: 62, borderRadius: 15, borderWidth: 1, borderColor: unlocked ? '#8B73FF' : '#41445A', backgroundColor: unlocked ? '#272044' : '#1C2232', alignItems: 'center', justifyContent: 'center' }}>
                      <HtmlCssIcon name={['medal','members','theme','props','message','medal'][benefitIndex]} size={34} />
                    </View>
                    {label ? <Text style={{ color: '#E6E3F5', fontSize: 13, textAlign: 'center', marginTop: 9 }}>{label}</Text> : null}
                  </View>;
                })}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
      <Modal visible={showRules} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setShowRules(false)}>
        <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
          <View style={{ height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#E8E8E8' }}>
            <TouchableOpacity onPress={() => setShowRules(false)} style={{ width: 42, height: 42, justifyContent: 'center' }}><HtmlCssIcon name="back" size={26} color="#111111" /></TouchableOpacity>
            <Text numberOfLines={1} style={{ color: '#111111', fontSize: 17, fontWeight: '800' }}>Room level description</Text>
            <View style={{ width: 42 }} />
          </View>
          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: 36 }}>
            <Text style={{ color: '#111111', fontSize: 20, fontWeight: '900', marginBottom: 16 }}>1. Room Level</Text>
            <Text style={{ color: '#252525', fontSize: 16, lineHeight: 27, marginBottom: 30 }}>The room level is divided into 6 levels. The room level is determined by the room level EXP within 30 days of validity. 1 EXP will be obtained for every 10 coins given in the room. Less than 10 coins will not be counted.</Text>
            <Text style={{ color: '#111111', fontSize: 20, fontWeight: '900', marginBottom: 16 }}>2. Level Validity</Text>
            <Text style={{ color: '#252525', fontSize: 16, lineHeight: 27, marginBottom: 18 }}>Each level is valid for 30 days. Within 30 days, if your room level EXP meets higher level requirements, the room level will be upgraded immediately and the new level will be valid for 30 days. The room EXP will be reset to 0.</Text>
            <Text style={{ color: '#252525', fontSize: 16, lineHeight: 27, marginBottom: 30 }}>During the valid period, if the EXP meets the required conditions to retain the level, the room level will be retained in the next cycle; otherwise, it will be reduced to Level 1.</Text>
            <Text style={{ color: '#111111', fontSize: 20, fontWeight: '900', marginBottom: 16 }}>3. Room Level EXP</Text>
            <Text style={{ color: '#252525', fontSize: 16, lineHeight: 27 }}>All gift-giving activity in the room is counted. 1 EXP is obtained for every 10 coins given in the room. Any amount below 10 coins is not counted. Gifts sent by the room owner, admins, members and visitors all contribute to the same room total.</Text>
          </ScrollView>
        </View>
      </Modal>
    </Modal>
  );
}
