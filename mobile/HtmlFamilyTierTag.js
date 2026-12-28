import React, { useMemo } from 'react';
import { WebView } from 'react-native-webview';

const PALETTES = {
  Bronze: { c1:'#087b43', c2:'#03452b', c3:'#0c9650', text:'#f1ffe9', glow:'rgba(174,255,190,.6)' },
  Silver: { c1:'#2588e8', c2:'#14549e', c3:'#63b9ff', text:'#eaf5ff', glow:'#79c8ff' },
  Amethyst: { c1:'#a34be4', c2:'#512080', c3:'#d58aff', text:'#fff0ff', glow:'#d58aff' },
  Gold: { c1:'#e5ad27', c2:'#91600a', c3:'#ffd966', text:'#fff8d9', glow:'#ffd966' },
  Obsidian: { c1:'#f07822', c2:'#9b3909', c3:'#ffb45d', text:'#fff0df', glow:'#ffad60' }
};
const ROMAN = { I:'Ⅰ', II:'Ⅱ', III:'Ⅲ', IV:'Ⅳ', V:'Ⅴ' };
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));


export function familyTierTagSvg(level='Bronze I', label='FAMILY NAME') {
  const match = String(level || 'Bronze I').trim().match(/^(Bronze|Silver|Amethyst|Gold|Obsidian)\\s+(I{1,3}|IV|V)$/i);
  const tier = match ? Object.keys(PALETTES).find(k => k.toLowerCase() === match[1].toLowerCase()) : 'Bronze';
  const roman = match ? match[2].toUpperCase() : 'I';
  const p = PALETTES[tier];
  const title = esc(label).replace(/\\s+/g, ' ').trim();
  return `<svg viewBox="0 0 1000 194" preserveAspectRatio="none" role="img" aria-label="${esc(level)} ${title}">
    <defs>
      <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff4bd"/><stop offset=".2" stop-color="#d6b34c"/><stop offset=".5" stop-color="#72501b"/><stop offset=".75" stop-color="#f2d477"/><stop offset="1" stop-color="#594017"/></linearGradient>
      <linearGradient id="tier" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${p.c1}"/><stop offset=".45" stop-color="${p.c2}"/><stop offset="1" stop-color="${p.c3}"/></linearGradient>
      <linearGradient id="badge" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff9d9"/><stop offset=".25" stop-color="#e8c96e"/><stop offset=".65" stop-color="#a87522"/><stop offset="1" stop-color="#68420f"/></linearGradient>
    </defs>
    <path d="M78 13H922L981 97 922 181H78L19 97Z" fill="url(#gold)" stroke="#fff0b0" stroke-width="5"/>
    <path d="M91 24H909L963 97 909 170H91L37 97Z" fill="${p.c2}" stroke="${p.c3}" stroke-width="5"/>
    <path d="M105 34H895L948 97 895 160H105L52 97Z" fill="url(#tier)" stroke="#b88b32" stroke-width="8"/>
    <path d="M120 45H880L927 97 880 149H120L73 97Z" fill="none" stroke="#e7d18a" stroke-opacity=".85" stroke-width="2"/>
    <path d="M96 97L76 78V116Z M904 97L924 78V116Z" fill="#ffe9a3" stroke="#73501b" stroke-width="3"/>
    <circle cx="130" cy="97" r="54" fill="url(#badge)" stroke="#fff0b0" stroke-width="7"/>
    <circle cx="130" cy="97" r="47" fill="none" stroke="#fff2bc" stroke-width="3"/>
    <text x="130" y="99" style="font:900 126px Georgia,serif;fill:#064326;text-anchor:middle;dominant-baseline:middle;paint-order:stroke;stroke:#fff3bd;stroke-width:3px">${ROMAN[roman]}</text>
    <text x="560" y="102" textLength="760" lengthAdjust="spacingAndGlyphs" style="font:900 112px Arial,sans-serif;fill:${p.text};text-anchor:middle;dominant-baseline:middle;paint-order:stroke;stroke:${p.c2};stroke-width:3px">${title}</text>
  </svg>`;
}

export default function HtmlFamilyTierTag({ level='Bronze I', label='FAMILY NAME', width=116, height=28 }) {
  const html = useMemo(() => {
    const match = String(level || 'Bronze I').trim().match(/^(Bronze|Silver|Amethyst|Gold|Obsidian)\s+(I{1,3}|IV|V)$/i);
    const tier = match ? Object.keys(PALETTES).find(k => k.toLowerCase() === match[1].toLowerCase()) : 'Bronze';
    const roman = match ? match[2].toUpperCase() : 'I';
    const p = PALETTES[tier];
    const title = esc(label).replace(/\s+/g, ' ').trim();
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}
      .tag{width:100%;height:100%;position:relative;filter:drop-shadow(0 1px 2px ${p.glow})}
      svg{width:100%;height:100%;display:block}
      .tier{font:900 112px Arial,sans-serif;fill:${p.text};text-anchor:middle;dominant-baseline:middle;paint-order:stroke;stroke:${p.c2};stroke-width:3px}
      .roman{font:900 126px Georgia,serif;fill:#064326;text-anchor:middle;dominant-baseline:middle;paint-order:stroke;stroke:#fff3bd;stroke-width:3px}
    </style></head><body><div class="tag"><svg viewBox="0 0 1000 194" preserveAspectRatio="none" role="img" aria-label="${esc(level)} ${title}">
      <defs>
        <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff4bd"/><stop offset=".2" stop-color="#d6b34c"/><stop offset=".5" stop-color="#72501b"/><stop offset=".75" stop-color="#f2d477"/><stop offset="1" stop-color="#594017"/></linearGradient>
        <linearGradient id="tier" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${p.c1}"/><stop offset=".45" stop-color="${p.c2}"/><stop offset="1" stop-color="${p.c3}"/></linearGradient>
        <linearGradient id="badge" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff9d9"/><stop offset=".25" stop-color="#e8c96e"/><stop offset=".65" stop-color="#a87522"/><stop offset="1" stop-color="#68420f"/></linearGradient>
      </defs>
      <path d="M78 13H922L981 97 922 181H78L19 97Z" fill="url(#gold)" stroke="#fff0b0" stroke-width="5"/>
      <path d="M91 24H909L963 97 909 170H91L37 97Z" fill="${p.c2}" stroke="${p.c3}" stroke-width="5"/>
      <path d="M105 34H895L948 97 895 160H105L52 97Z" fill="url(#tier)" stroke="#b88b32" stroke-width="8"/>
      <path d="M120 45H880L927 97 880 149H120L73 97Z" fill="none" stroke="#e7d18a" stroke-opacity=".85" stroke-width="2"/>
      <path d="M96 97L76 78V116Z M904 97L924 78V116Z" fill="#ffe9a3" stroke="#73501b" stroke-width="3"/>
      <circle cx="130" cy="97" r="54" fill="url(#badge)" stroke="#fff0b0" stroke-width="7"/>
      <circle cx="130" cy="97" r="47" fill="none" stroke="#fff2bc" stroke-width="3"/>
      <text class="roman" x="130" y="99">${ROMAN[roman]}</text>
      <text class="tier" x="560" y="102" textLength="760" lengthAdjust="spacingAndGlyphs">${title}</text>
    </svg></div></body></html>`;
  }, [level, label]);
  return <WebView originWhitelist={['*']} source={{ html }} style={{ width, height, backgroundColor:'transparent' }} containerStyle={{ width, height, backgroundColor:'transparent' }} javaScriptEnabled={false} domStorageEnabled={false} scrollEnabled={false} bounces={false} showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false} overScrollMode="never" />;
}
