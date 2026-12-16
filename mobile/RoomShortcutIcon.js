import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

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

function buildHtml(type, size) {
  const [glyph, color, label] = ICONS[type] || ICONS.activity;
  const n = Math.max(24, Math.min(96, Number(size) || 54));
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}
  .root{width:100%;height:100%;display:grid;place-items:center}
  .tile{width:92%;height:92%;position:relative;display:grid;place-items:center;border-radius:25%;border:1.5px solid ${color};background:radial-gradient(circle at 35% 22%,#453a27 0%,#21180f 43%,#100d09 100%);box-shadow:0 0 10px ${color}66,inset 0 0 8px #ffffff1c}
  .tile:before{content:"";position:absolute;inset:7%;border:1px solid ${color}66;border-radius:22%;box-shadow:inset 0 0 7px ${color}33}
  .glyph{position:relative;color:${color};font:900 ${n*.53}px/1 Arial,sans-serif;text-shadow:0 0 9px ${color}99,0 2px 2px #000;animation:float 2.8s ease-in-out infinite}
  .shine{position:absolute;width:16%;height:16%;border-radius:50%;top:13%;right:15%;background:#fff9;filter:blur(2px);animation:blink 2s ease-in-out infinite}
  .label{position:absolute;bottom:7%;font:900 ${Math.max(5,n*.095)}px Arial;letter-spacing:1px;color:#fff0c5;text-shadow:0 1px 3px #000}
  @keyframes float{0%,100%{transform:translateY(1px) scale(.96)}50%{transform:translateY(-2px) scale(1.04)}}
  @keyframes blink{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.2)}}
  </style></head><body><div class="root"><div class="tile"><span class="shine"></span><div class="glyph">${glyph}</div><div class="label">${label}</div></div></div></body></html>`;
}

export default function RoomShortcutIcon({ type, size = 54 }) {
  const html = useMemo(() => buildHtml(type, size), [type, size]);
  return <View style={{ width:size, height:size, overflow:'hidden' }}><WebView originWhitelist={['*']} source={{ html }} style={{ flex:1, backgroundColor:'transparent' }} scrollEnabled={false} javaScriptEnabled={false} showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false} /></View>;
}
