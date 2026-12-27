import React from 'react';
import { View, Text } from 'react-native';

const ICONS = {
  music: ['♫', '#E8C56F', 'MUSIC'], youtube: ['▶', '#F0CE79', 'VIDEO'],
  effects: ['✧', '#F0D28B', 'EFFECTS'], propStore: ['◇', '#E9C66F', 'PROPS'],
  dice: ['⚄', '#F1D58D', 'DICE'], luckyNo: ['777', '#F5D987', 'LUCKY'],
  luckyBag: ['♧', '#F0CE79', 'GIFT'], activity: ['✦', '#F5D98C', 'ACTIVITY'],
  theme: ['◉', '#F2D38A', 'THEME'], clearChat: ['▱', '#F0CE79', 'CLEAR'],
  chat: ['▤', '#8EDCFF', 'CHAT'], mic: ['♩', '#8EDCFF', 'MIC'],
  gift: ['✧', '#FFD27A', 'GIFT'], speaker: ['◖', '#8EDCFF', 'SOUND'],
  bell: ['♧', '#FFD27A', 'ALERT'], grid: ['▦', '#C7B2FF', 'MORE'],
  back: ['‹', '#FFFFFF', 'BACK'], close: ['×', '#FFFFFF', 'CLOSE'],
  info: ['i', '#FFFFFF', 'INFO'], search: ['⌕', '#FFFFFF', 'SEARCH'],
  refresh: ['⟳', '#FFFFFF', 'REFRESH'], wallet: ['◈', '#FFD27A', 'WALLET'],
  home: ['⌂', '#BDA7FF', 'HOME'], room: ['♙', '#8EDCFF', 'ROOM'],
  message: ['▤', '#8EDCFF', 'MESSAGE'], profile: ['◉', '#C7B2FF', 'PROFILE'],
  game: ['✦', '#FFD27A', 'GAMES']
};

export default function RoomShortcutIcon({ type, size = 54 }) {
  const [glyph, color, label] = ICONS[type] || ICONS.activity;
  const dimension = Math.max(24, Math.min(96, Number(size) || 54));
  return (
    <View style={{ width: size, height: size, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{
        width: '92%', height: '92%', position: 'relative', alignItems: 'center', justifyContent: 'center',
        borderRadius: dimension * 0.25, borderWidth: 1.5, borderColor: color,
        backgroundColor: '#21180F',
        shadowColor: color, shadowOpacity: 0.28, shadowRadius: 8, shadowOffset: { width: 0, height: 0 },
        elevation: 4
      }}>
        <View pointerEvents="none" style={{
          position: 'absolute', left: '7%', top: '7%', right: '7%', bottom: '7%',
          borderRadius: dimension * 0.2, borderWidth: 1, borderColor: color + '66'
        }} />
        <View pointerEvents="none" style={{
          position: 'absolute', width: '16%', height: '16%', top: '13%', right: '15%',
          borderRadius: 99, backgroundColor: '#FFFFFF', opacity: 0.58
        }} />
        <Text allowFontScaling={false} style={{
          color, fontSize: dimension * 0.53, lineHeight: dimension * 0.62, fontWeight: '900',
          textShadowColor: color, textShadowRadius: 7, textShadowOffset: { width: 0, height: 1 }
        }}>{glyph}</Text>
        <Text allowFontScaling={false} numberOfLines={1} style={{
          position: 'absolute', bottom: '7%', color: '#FFF0C5', fontSize: Math.max(5, dimension * 0.095),
          fontWeight: '900', letterSpacing: 1, textShadowColor: '#000000', textShadowRadius: 3
        }}>{label}</Text>
      </View>
    </View>
  );
}
