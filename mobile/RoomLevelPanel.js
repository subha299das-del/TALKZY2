import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, StatusBar, Dimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Path, Polygon, Circle, Rect, G, Text as SvgText } from 'react-native-svg';

const LEVELS = [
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
  ['🌟', 'Room theme', 1],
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

function RoomLevelCrest({ level }) {
  const p = CREST_PALETTES[level] || CREST_PALETTES[1];
  const numeral = ['','I','II','III','IV','V','VI'][level] || 'I';
  return (
    <Svg width={204} height={204} viewBox="0 0 220 220">
      <Defs>
        <LinearGradient id="crestGold" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFF4B4" />
          <Stop offset="0.28" stopColor="#D99024" />
          <Stop offset="0.55" stopColor="#FFF0A0" />
          <Stop offset="0.78" stopColor="#9B4C0B" />
          <Stop offset="1" stopColor="#FFE69A" />
        </LinearGradient>
        <LinearGradient id="crestCore" x1="0" y1="0" x2="0.9" y2="1">
          <Stop offset="0" stopColor={p.light} />
          <Stop offset="0.12" stopColor={p.gem} />
          <Stop offset="0.45" stopColor={p.core} />
          <Stop offset="1" stopColor={p.dark} />
        </LinearGradient>
        <LinearGradient id="crestShield" x1="0" y1="0" x2="0.8" y2="1">
          <Stop offset="0" stopColor={p.light} />
          <Stop offset="0.22" stopColor={p.core} />
          <Stop offset="1" stopColor={p.dark} />
        </LinearGradient>
      </Defs>
      <G>
        <Path d="M39 145 C9 126 9 86 29 57 C30 83 43 91 56 92 C35 67 48 39 70 29 C65 59 79 68 91 74 L110 51 L129 74 C141 68 155 59 150 29 C172 39 185 67 164 92 C177 91 190 83 191 57 C211 86 211 126 181 145 L166 177 L54 177 Z" fill="url(#crestGold)" stroke="#6C360A" strokeWidth="3"/>
        <Path d="M45 139 C28 119 31 93 47 75 C47 102 65 111 78 111 M175 139 C192 119 189 93 173 75 C173 102 155 111 142 111" fill="none" stroke={p.light} strokeWidth="5" strokeLinecap="round"/>
        <Path d="M47 152 C26 147 17 129 18 111 C34 123 45 123 59 122 M173 152 C194 147 203 129 202 111 C186 123 175 123 161 122" fill="none" stroke="#FFF0A4" strokeWidth="7" strokeLinecap="round"/>
        <Path d="M52 164 L37 181 L57 178 L69 195 L81 173 M168 164 L183 181 L163 178 L151 195 L139 173" fill="url(#crestGold)" stroke="#6A350B" strokeWidth="2"/>
        <Path d="M69 86 L110 48 L151 86 L145 153 L110 183 L75 153 Z" fill="url(#crestGold)" stroke="#6A350B" strokeWidth="4"/>
        <Path d="M78 91 L110 62 L142 91 L137 147 L110 173 L83 147 Z" fill="url(#crestShield)" stroke={p.light} strokeWidth="3"/>
        <Path d="M88 99 L110 78 L132 99" fill="none" stroke="#FFF8D4" strokeWidth="3" opacity="0.9"/>
        <Path d="M89 106 L110 88 L131 106 L128 143 L110 158 L92 143 Z" fill={p.core} stroke="#FFF0A4" strokeWidth="2"/>
        <Path d="M91 112 L110 95 L129 112" fill="none" stroke={p.light} strokeWidth="2.5"/>
        <SvgText x="110" y="139" fontSize="27" fontWeight="900" fill="#FFF9D9" stroke={p.dark} strokeWidth="0.7" textAnchor="middle">{numeral}</SvgText>
        <Path d="M80 60 L91 42 L110 25 L129 42 L140 60 L129 68 L110 51 L91 68 Z" fill="url(#crestGold)" stroke="#71370B" strokeWidth="2"/>
        <Polygon points="110,12 121,29 110,43 99,29" fill={p.gem} stroke="#FFF5C5" strokeWidth="3"/>
        <Polygon points="51,93 63,105 51,119 39,105" fill={p.gem} stroke="#FFF1B0" strokeWidth="2.5"/>
        <Polygon points="169,93 181,105 169,119 157,105" fill={p.gem} stroke="#FFF1B0" strokeWidth="2.5"/>
        <Polygon points="110,164 124,181 110,199 96,181" fill={p.gem} stroke="#FFF2B6" strokeWidth="3"/>
        <Polygon points="110,5 115,13 110,21 105,13" fill="#FFF8D7" stroke="#B26A17" strokeWidth="1.5"/>
        <Circle cx="82" cy="49" r="5" fill="#FFF8D0" stroke="#A75D12" strokeWidth="2"/>
        <Circle cx="138" cy="49" r="5" fill="#FFF8D0" stroke="#A75D12" strokeWidth="2"/>
        <Path d="M67 177 Q110 202 153 177" fill="none" stroke="#FFF2B0" strokeWidth="5" strokeLinecap="round"/>
        <Path d="M30 151 L20 162 L37 160 M190 151 L200 162 L183 160" fill="none" stroke="#FCE6A0" strokeWidth="4" strokeLinecap="round"/>
      </G>
    </Svg>
  );
}


export default function RoomLevelPanel({ visible, room, client, api, onRoomUpdated, onClose }) {
  const [liveRoom, setLiveRoom] = useState(room || {});
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [showRules, setShowRules] = useState(false);
  useEffect(() => { const level = Math.max(0, Math.min(6, Number(room?.room_level ?? room?.level ?? 0) || 0)); setLiveRoom(room || {}); setSelectedLevel(level || 1); }, [room?.id]);
  useEffect(() => {
    if (!visible || !room?.id || !client) return undefined;
    let active = true;
    const load = async () => {
      try {
        let data = null;
        if (typeof api === 'function') data = await api('/api/rooms/' + room.id + '/level');
        if (!data) { const result = await client.from('talkzy_rooms').select('id,room_level,room_exp,room_exp_coin_remainder,room_level_expires_at,room_level_cycle_started_at,room_level_updated_at').eq('id', room.id).maybeSingle(); data = result.data; }
        if (data && active) { setLiveRoom(previous => ({ ...previous, ...data })); setSelectedLevel(Math.max(1, Math.min(6, Number(data.room_level || 0) || 1))); if (typeof onRoomUpdated === 'function') onRoomUpdated(data); }
      } catch (error) { console.log('Room level load:', error.message); }
    };
    load();
    const channel = client.channel('room-level-' + room.id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'talkzy_rooms', filter: 'id=eq.' + room.id }, payload => {
      if (active && payload.new) { setLiveRoom(previous => ({ ...previous, ...payload.new })); setSelectedLevel(Math.max(1, Math.min(6, Number(payload.new.room_level || 0) || 1))); if (typeof onRoomUpdated === 'function') onRoomUpdated(payload.new); }
    }).subscribe();
    return () => { active = false; client.removeChannel(channel); };
  }, [visible, room?.id, client, api]);
  const currentLevel = Math.max(0, Math.min(6, Number(liveRoom?.room_level ?? liveRoom?.level ?? 0) || 0));
  const active = LEVELS[selectedLevel - 1] || LEVELS[0];
  const required = LEVEL_THRESHOLDS[selectedLevel] || 0;
  const { width, height } = Dimensions.get('window');

  const move = delta => setSelectedLevel(value => Math.max(1, Math.min(6, value + delta)));

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <StatusBar barStyle="light-content" backgroundColor="#080609" />
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.62)' }}>
        <View style={{ height: Math.min(height * 0.80, 820), backgroundColor: '#090708', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: '#72502A' }}>
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '65%', backgroundColor: '#100C0B' }}>
            <View style={{ position: 'absolute', top: 0, left: -80, width: width * 0.65, height: 190, borderRadius: 150, backgroundColor: 'rgba(151,75,18,0.22)' }} />
            <View style={{ position: 'absolute', top: 0, right: -90, width: width * 0.7, height: 190, borderRadius: 150, backgroundColor: 'rgba(42,104,37,0.20)' }} />
            <View style={{ position: 'absolute', top: 80, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.54)' }} />
          </View>

          <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, backgroundColor: 'rgba(28,23,18,0.78)' }}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close Room Level" onPress={onClose} style={{ width: 42, height: 42, justifyContent: 'center' }}><Text style={{ color: '#FFFFFF', fontSize: 31 }}>‹</Text></TouchableOpacity>
            <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '900' }}>Room Level</Text>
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
                <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: '#BFA36C', marginTop: 2 }} />
              </TouchableOpacity>
              <View style={{ position: 'absolute', top: 4, alignSelf: 'center', width: 17, height: 17, borderRadius: 10, backgroundColor: '#FFF0B6', borderWidth: 3, borderColor: '#C89B4E', shadowColor: '#FFD77D', shadowOpacity: 1, shadowRadius: 9, elevation: 8 }} />
              <TouchableOpacity onPress={() => move(1)} disabled={selectedLevel === 6} style={{ position: 'absolute', right: 10, top: 22, alignItems: 'center' }}>
                <Text style={{ color: '#C6B89E', fontSize: 14 }}>{selectedLevel < 6 ? 'Lv.' + (selectedLevel + 1) : ''}</Text>
                <View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: '#BFA36C', marginTop: 2 }} />
              </TouchableOpacity>
            </View>

            <View style={{ alignItems: 'center', paddingTop: 2 }}>
              <View style={{ width: 204, height: 204, alignItems: 'center', justifyContent: 'center', shadowColor: active.glow, shadowOpacity: 0.95, shadowRadius: 22, elevation: 18 }}>
                <RoomLevelCrest level={selectedLevel} />
              </View>
              <View style={{ marginTop: 14, minWidth: 190, paddingHorizontal: 24, paddingVertical: 8, borderRadius: 12, borderWidth: 2, borderColor: active.glow, backgroundColor: active.color, alignItems: 'center', shadowColor: active.glow, shadowOpacity: 0.6, shadowRadius: 8, elevation: 8 }}>
                <Text style={{ color: '#FFF8E5', fontSize: 16, fontWeight: '900' }}>{active.name}</Text>
              </View>
            </View>

            <View style={{ paddingHorizontal: 18, marginTop: 22 }}>
              <Text style={{ textAlign: 'center', color: '#FFFFFF', fontSize: 15 }}>
                <Text style={{ color: '#FFE26D', fontWeight: '900' }}>{fmt(required)}</Text> EXP required to unlock this level
              </Text>
            </View>

            <View style={{ marginHorizontal: 16, marginTop: 18, borderWidth: 1.3, borderColor: '#9A8566', borderRadius: 19, backgroundColor: 'rgba(24,18,16,0.94)', paddingHorizontal: 13, paddingTop: 15, paddingBottom: 20 }}>
              <View style={{ alignSelf: 'center', paddingHorizontal: 28, paddingVertical: 7, borderBottomLeftRadius: 18, borderBottomRightRadius: 18, backgroundColor: '#3B3324', borderWidth: 1, borderColor: '#B69A62', marginTop: -15, marginBottom: 22 }}>
                <Text style={{ color: '#FFE7A4', fontSize: 19, fontWeight: '800' }}>Level Benefits</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around' }}>
                {BENEFITS.map(([icon, label, unlockLevel]) => {
                  const unlocked = selectedLevel >= unlockLevel;
                  return <View key={icon} style={{ width: '31%', minHeight: 102, alignItems: 'center', paddingTop: 10, opacity: unlocked ? 1 : 0.42 }}>
                    <View style={{ width: 62, height: 62, borderRadius: 15, borderWidth: 1, borderColor: unlocked ? '#D8B66B' : '#655B50', backgroundColor: unlocked ? '#46351F' : '#24201C', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 30 }}>{icon}</Text>
                    </View>
                    {label ? <Text style={{ color: '#F4EBDC', fontSize: 13, textAlign: 'center', marginTop: 9 }}>{label}</Text> : null}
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
            <TouchableOpacity onPress={() => setShowRules(false)} style={{ width: 42, height: 42, justifyContent: 'center' }}><Text style={{ color: '#111111', fontSize: 30 }}>‹</Text></TouchableOpacity>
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
