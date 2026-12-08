import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, StatusBar, Dimensions } from 'react-native';

const LEVELS = [
  { level: 1, name: 'Bronze Room', color: '#B96818', glow: '#FFD36B', mark: 'Ⅰ' },
  { level: 2, name: 'Silver Room', color: '#176BBE', glow: '#B8E8FF', mark: 'Ⅱ' },
  { level: 3, name: 'Platinum Room', color: '#078C43', glow: '#B5FF9B', mark: 'Ⅲ' },
  { level: 4, name: 'Diamond Room', color: '#2446C7', glow: '#D6E9FF', mark: 'Ⅳ' },
  { level: 5, name: 'Honor Room', color: '#7515B9', glow: '#E8B6FF', mark: 'Ⅴ' },
  { level: 6, name: 'Legend Room', color: '#B71F24', glow: '#FFE49A', mark: 'Ⅵ' }
];

const LEVEL_THRESHOLDS = [0, 1266945, 14766945, 44766945, 299766945, 1199766945, 2999766945];
const BENEFITS = [
  ['🏅', 'Room medal', 1],
  ['🎖️', 'Level tags', 2],
  ['🌟', 'Room theme', 3],
  ['👕', 'Outfit reward', 4],
  ['💌', 'Gift privilege', 5],
  ['🏆', 'Room honor', 6]
];

const fmt = value => Number(value || 0).toLocaleString('en-IN');

export default function RoomLevelPanel({ visible, room, client, api, onClose }) {
  const [liveRoom, setLiveRoom] = useState(room || {});
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [showRules, setShowRules] = useState(false);
  useEffect(() => { const level = Math.max(0, Math.min(6, Number(room?.room_level ?? room?.level ?? 0) || 0)); setLiveRoom(room || {}); setSelectedLevel(level || 1); }, [room?.id]);
  useEffect(() => {
    if (!visible || !room?.id || !client) return undefined;
    let active = true;
    const load = async () => {
      let data = null;
      if (typeof api === 'function') data = await api('/api/rooms/' + room.id + '/level');
      if (!data) { const result = await client.from('talkzy_rooms').select('id,room_level,room_exp,room_exp_coin_remainder,room_level_expires_at,room_level_cycle_started_at,room_level_updated_at').eq('id', room.id).maybeSingle(); data = result.data; }
      if (data && active) { setLiveRoom(previous => ({ ...previous, ...data })); setSelectedLevel(Math.max(1, Math.min(6, Number(data.room_level || 0) || 1))); }
    };
    load();
    const channel = client.channel('room-level-' + room.id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'talkzy_rooms', filter: 'id=eq.' + room.id }, payload => {
      if (active && payload.new) { setLiveRoom(previous => ({ ...previous, ...payload.new })); setSelectedLevel(Math.max(1, Math.min(6, Number(payload.new.room_level || 0) || 1))); }
    }).subscribe();
    return () => { active = false; client.removeChannel(channel); };
  }, [visible, room?.id, client, api]);
  const currentLevel = Math.max(0, Math.min(6, Number(liveRoom?.room_level ?? liveRoom?.level ?? 0) || 0));
  const active = LEVELS[selectedLevel - 1] || LEVELS[0];
  const roomExp = Number(liveRoom?.room_exp ?? 0) || 0;
  const required = LEVEL_THRESHOLDS[selectedLevel] || 0;
  const remaining = Math.max(0, required - roomExp);
  const isCurrent = selectedLevel === currentLevel && currentLevel > 0;
  const expiresAt = liveRoom?.room_level_expires_at ? new Date(liveRoom.room_level_expires_at) : null;
  const progress = required > 0 ? Math.max(0, Math.min(1, roomExp / required)) : 1;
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
            <TouchableOpacity onPress={onClose} style={{ width: 42, height: 42, justifyContent: 'center' }}><Text style={{ color: '#FFFFFF', fontSize: 31 }}>‹</Text></TouchableOpacity>
            <Text style={{ color: '#FFFFFF', fontSize: 19, fontWeight: '900' }}>Room Level</Text>
            <TouchableOpacity onPress={() => setShowRules(true)} style={{ width: 42, height: 42, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#FFFFFF', fontSize: 22, borderWidth: 1.5, borderColor: '#FFFFFF', borderRadius: 15, width: 27, height: 27, textAlign: 'center', fontWeight: '800' }}>?</Text></TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 28 }}>
            <View style={{ alignItems: 'center', paddingTop: 8 }}>
              <Text style={{ color: active.glow, fontSize: 27, fontWeight: '900', letterSpacing: 2, textShadowColor: active.color, textShadowRadius: 12 }}>LV.{selectedLevel}</Text>
            </View>
            <View style={{ height: 46, marginTop: 4, justifyContent: 'center' }}>
              <View style={{ position: 'absolute', left: 0, right: 0, top: 23, height: 2, backgroundColor: '#B9A17A', opacity: 0.75, transform: [{ rotate: '0deg' }] }} />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12 }}>
                <TouchableOpacity onPress={() => move(-1)} disabled={selectedLevel === 1} style={{ alignItems: 'center' }}><Text style={{ color: '#C6B89E', fontSize: 14 }}>{selectedLevel > 1 ? 'Lv.' + (selectedLevel - 1) : ''}</Text><View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: '#BFA36C', marginTop: 2 }} /></TouchableOpacity>
                <View style={{ width: 17, height: 17, borderRadius: 10, backgroundColor: '#FFF0B6', borderWidth: 3, borderColor: '#C89B4E', shadowColor: '#FFD77D', shadowOpacity: 1, shadowRadius: 9, elevation: 8 }} />
                <TouchableOpacity onPress={() => move(1)} disabled={selectedLevel === 6} style={{ alignItems: 'center' }}><Text style={{ color: '#C6B89E', fontSize: 14 }}>{selectedLevel < 6 ? 'Lv.' + (selectedLevel + 1) : ''}</Text><View style={{ width: 13, height: 13, borderRadius: 7, backgroundColor: '#BFA36C', marginTop: 2 }} /></TouchableOpacity>
              </View>
            </View>

            <View style={{ alignItems: 'center', paddingTop: 2 }}>
              <View style={{ width: 194, height: 194, borderRadius: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1B100B', borderWidth: 5, borderColor: active.color, transform: [{ rotate: '45deg' }], shadowColor: active.glow, shadowOpacity: 0.95, shadowRadius: 22, elevation: 18 }}>
                <View style={{ width: 150, height: 150, borderRadius: 31, borderWidth: 4, borderColor: active.glow, backgroundColor: '#2A170E', alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 112, height: 112, borderRadius: 24, backgroundColor: active.color, borderWidth: 3, borderColor: '#FFF0B4', alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ alignItems: 'center', transform: [{ rotate: '-45deg' }] }}><Text style={{ color: '#FFF4D0', fontSize: 36, fontWeight: '900', lineHeight: 39, textShadowColor: '#7C3700', textShadowRadius: 8 }}>⌂</Text><Text style={{ color: '#FFF4D0', fontSize: 27, fontWeight: '900', lineHeight: 29, textShadowColor: '#7C3700', textShadowRadius: 8 }}>{active.mark}</Text></View>
                  </View>
                </View>
              </View>
              <View style={{ marginTop: 23, minWidth: 230, paddingHorizontal: 30, paddingVertical: 11, borderRadius: 12, borderWidth: 2, borderColor: active.glow, backgroundColor: active.color, alignItems: 'center', shadowColor: active.glow, shadowOpacity: 0.6, shadowRadius: 8, elevation: 8 }}>
                <Text style={{ color: '#FFF8E5', fontSize: 20, fontWeight: '900' }}>{active.name}</Text>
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
                  const unlocked = currentLevel >= unlockLevel;
                  return <View key={label} style={{ width: '31%', minHeight: 130, alignItems: 'center', paddingTop: 10, opacity: unlocked ? 1 : 0.42 }}>
                    <View style={{ width: 82, height: 82, borderRadius: 19, borderWidth: 1, borderColor: unlocked ? '#D8B66B' : '#655B50', backgroundColor: unlocked ? '#46351F' : '#24201C', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 39 }}>{unlocked ? icon : '🔒'}</Text>
                    </View>
                    <Text style={{ color: '#F4EBDC', fontSize: 13, textAlign: 'center', marginTop: 9 }}>{label}</Text>
                    <Text style={{ color: unlocked ? '#E8C77E' : '#A69A88', fontSize: 10, marginTop: 3 }}>{unlocked ? 'UNLOCKED' : 'LV.' + unlockLevel}</Text>
                  </View>;
                })}
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 24, marginTop: 16 }}>
              <TouchableOpacity onPress={() => move(-1)} disabled={selectedLevel === 1} style={{ paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20, backgroundColor: '#33271B', opacity: selectedLevel === 1 ? 0.35 : 1 }}><Text style={{ color: '#FFE4A1', fontWeight: '800' }}>‹ Previous</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => move(1)} disabled={selectedLevel === 6} style={{ paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20, backgroundColor: '#33271B', opacity: selectedLevel === 6 ? 0.35 : 1 }}><Text style={{ color: '#FFE4A1', fontWeight: '800' }}>Next ›</Text></TouchableOpacity>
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
