import React from 'react';
import { WebView } from 'react-native-webview';

export const ROOM_LEVEL_COLORS = {
  0: { main: '#9299A5', dark: '#454C57', light: '#E0E4EA' },
  1: { main: '#2588E8', dark: '#10477F', light: '#A9DCFF' },
  2: { main: '#20A66A', dark: '#075C39', light: '#A3F2C9' },
  3: { main: '#9847D5', dark: '#492071', light: '#E0B3FF' },
  4: { main: '#D6A52D', dark: '#79500C', light: '#FFF0A5' },
  5: { main: '#D93643', dark: '#761B27', light: '#FFB0B5' },
  6: { main: '#F08024', dark: '#873B0A', light: '#FFD09A' }
};

export function getSafeRoomLevel(value) {
  return Math.max(0, Math.min(6, Number(value ?? 0) || 0));
}

export function roomLevelTagSvg(value = 1) {
  const level = getSafeRoomLevel(value);
  const p = ROOM_LEVEL_COLORS[level];
  return `<svg viewBox="0 0 560 190" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Room Level ${level}">
    <defs>
      <linearGradient id="roomLevelOuter" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="${p.light}"/>
        <stop offset=".22" stop-color="${p.main}"/>
        <stop offset=".52" stop-color="${p.dark}"/>
        <stop offset=".78" stop-color="${p.main}"/>
        <stop offset="1" stop-color="${p.dark}"/>
      </linearGradient>
      <linearGradient id="roomLevelInner" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="${p.dark}"/>
        <stop offset=".5" stop-color="${p.main}"/>
        <stop offset="1" stop-color="${p.dark}"/>
      </linearGradient>
    </defs>
    <path d="M48 8H512L552 95 512 182H48L8 95Z" fill="url(#roomLevelOuter)" stroke="${p.light}" stroke-width="7"/>
    <path d="M58 22H502L536 95 502 168H58L24 95Z" fill="url(#roomLevelInner)" stroke="${p.light}" stroke-width="3"/>
    <path d="M70 34H490L518 95 490 156H70L42 95Z" fill="none" stroke="${p.light}" stroke-opacity=".8" stroke-width="2"/>
    <path d="M83 95 66 78V112Z M477 95 494 78V112Z" fill="${p.light}" stroke="${p.dark}" stroke-width="3"/>
    <path d="M112 95 124 83 136 95 124 107Z M424 95 436 83 448 95 436 107Z" fill="${p.light}" stroke="${p.dark}" stroke-width="2"/>
    <text x="280" y="103" text-anchor="middle" dominant-baseline="middle" fill="#FFFFFF" stroke="${p.dark}" stroke-width="5" paint-order="stroke" font-family="Arial,sans-serif" font-size="76" font-weight="900" letter-spacing="3">LEVEL ${level}</text>
  </svg>`;
}

export default function HtmlRoomLevelTag({ level = 1, width = 112, height = 38 }) {
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}svg{display:block;width:100%;height:100%}</style></head><body>${roomLevelTagSvg(level)}</body></html>`;
  return <WebView
    originWhitelist={['*']}
    source={{ html }}
    style={{ width, height, backgroundColor: 'transparent' }}
    containerStyle={{ width, height, backgroundColor: 'transparent' }}
    javaScriptEnabled={false}
    domStorageEnabled={false}
    scrollEnabled={false}
    bounces={false}
    showsHorizontalScrollIndicator={false}
    showsVerticalScrollIndicator={false}
    overScrollMode="never"
  />;
}
