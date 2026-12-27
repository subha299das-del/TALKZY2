import React, { useMemo } from 'react';
import { WebView } from 'react-native-webview';

const LEVELS = [
  { name:'Bronze Room', color:'#B96818', glow:'#FFD36B', dark:'#6C2C08', mark:'Ⅰ' },
  { name:'Silver Room', color:'#176BBE', glow:'#B8E8FF', dark:'#17416C', mark:'Ⅱ' },
  { name:'Gold Room', color:'#A66A0B', glow:'#FFE08A', dark:'#4E3607', mark:'Ⅲ' },
  { name:'Diamond Room', color:'#2446C7', glow:'#D6E9FF', dark:'#122B83', mark:'Ⅳ' },
  { name:'Honor Room', color:'#7515B9', glow:'#E8B6FF', dark:'#4A087D', mark:'Ⅴ' },
  { name:'Legend Room', color:'#B71F24', glow:'#FFE49A', dark:'#75120F', mark:'Ⅵ' }
];

export default function HtmlRoomLevelHero({ level=1, width='100%', height=210 }) {
  const html = useMemo(() => {
    const n=Math.max(1,Math.min(6,Number(level)||1)), d=LEVELS[n-1];
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent;font-family:Arial,sans-serif}
      .wrap{height:100%;width:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff}
      .level{font-size:19px;font-weight:900;letter-spacing:4px;color:${d.glow};text-shadow:0 0 14px ${d.color};margin-bottom:-4px}
      .crest{width:min(45vw,138px);aspect-ratio:1;display:grid;place-items:center;position:relative;filter:drop-shadow(0 0 15px ${d.color})}
      svg{width:100%;height:100%;overflow:visible}
      .name{margin-top:3px;padding:9px 25px;border:1.5px solid ${d.glow};border-radius:18px;background:linear-gradient(110deg,#11182b,#202743,#11182b);color:#fff8e5;font-size:16px;font-weight:900;letter-spacing:.4px;box-shadow:0 0 13px ${d.color}66}
    </style></head><body><main class="wrap">
      <div class="level">LV.${n}</div>
      <div class="crest"><svg viewBox="0 0 160 160" aria-label="${d.name}">
        <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${d.glow}"/><stop offset=".5" stop-color="${d.color}"/><stop offset="1" stop-color="${d.dark}"/></linearGradient><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff3bd"/><stop offset=".5" stop-color="#c18a2d"/><stop offset="1" stop-color="#fff0a0"/></linearGradient></defs>
        <path d="M80 7L139 32L130 103Q112 137 80 153Q48 137 30 103L21 32Z" fill="#10172b" stroke="url(#gold)" stroke-width="5"/>
        <path d="M80 18L127 39L119 99Q105 125 80 139Q55 125 41 99L33 39Z" fill="url(#g)" stroke="${d.glow}" stroke-width="2"/>
        <path d="M80 29L91 61L125 62L98 83L108 116L80 97L52 116L62 83L35 62L69 61Z" fill="${d.glow}" opacity=".9"/>
        <circle cx="80" cy="80" r="29" fill="#10172b" stroke="url(#gold)" stroke-width="4"/>
        <text x="80" y="90" text-anchor="middle" font-size="31" font-weight="900" fill="#fff7d8">${d.mark}</text>
        <path d="M21 32L8 20L26 18M139 32L152 20L134 18" fill="none" stroke="${d.glow}" stroke-width="3" stroke-linecap="round"/>
      </svg></div><div class="name">${d.name}</div>
    </main></body></html>`;
  }, [level]);
  return <WebView originWhitelist={['*']} source={{html}} style={{width,height,backgroundColor:'transparent'}} containerStyle={{width,height,backgroundColor:'transparent'}} javaScriptEnabled={false} scrollEnabled={false} bounces={false} overScrollMode="never" showsVerticalScrollIndicator={false} />;
}
