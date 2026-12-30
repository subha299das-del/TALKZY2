import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const image = value => /^(https?:|file:|content:|data:image\/)/i.test(String(value||'')) ? String(value) : '';
const tierTagSvg = (level,label) => {
  const palettes={Bronze:['#087b43','#03452b','#0c9650','#f1ffe9'],Silver:['#2588e8','#14549e','#63b9ff','#eaf5ff'],Amethyst:['#a34be4','#512080','#d58aff','#fff0ff'],Gold:['#e5ad27','#91600a','#ffd966','#fff8d9'],Obsidian:['#f07822','#9b3909','#ffb45d','#fff0df']};
  const romans={I:'Ⅰ',II:'Ⅱ',III:'Ⅲ',IV:'Ⅳ',V:'Ⅴ'};
  const m=String(level||'Bronze I').match(/^(Bronze|Silver|Amethyst|Gold|Obsidian)\s+(I{1,3}|IV|V)$/i);
  const tier=m?Object.keys(palettes).find(k=>k.toLowerCase()===m[1].toLowerCase()):'Bronze';
  const p=palettes[tier],roman=romans[m?m[2].toUpperCase():'I'],title=esc(label||'FAMILY');
  return '<svg viewBox="0 0 1000 194" preserveAspectRatio="none"><defs><linearGradient id="tagGold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff4bd"/><stop offset=".2" stop-color="#d6b34c"/><stop offset=".5" stop-color="#72501b"/><stop offset=".75" stop-color="#f2d477"/><stop offset="1" stop-color="#594017"/></linearGradient><linearGradient id="tagTier" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+p[0]+'"/><stop offset=".45" stop-color="'+p[1]+'"/><stop offset="1" stop-color="'+p[2]+'"/></linearGradient><linearGradient id="tagBadge" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff9d9"/><stop offset=".25" stop-color="#e8c96e"/><stop offset=".65" stop-color="#a87522"/><stop offset="1" stop-color="#68420f"/></linearGradient></defs><path d="M78 13H922L981 97 922 181H78L19 97Z" fill="url(#tagGold)" stroke="#fff0b0" stroke-width="5"/><path d="M91 24H909L963 97 909 170H91L37 97Z" fill="'+p[1]+'" stroke="'+p[2]+'" stroke-width="5"/><path d="M105 34H895L948 97 895 160H105L52 97Z" fill="url(#tagTier)" stroke="#b88b32" stroke-width="8"/><path d="M120 45H880L927 97 880 149H120L73 97Z" fill="none" stroke="#e7d18a" stroke-opacity=".85" stroke-width="2"/><path d="M96 97L76 78V116Z M904 97L924 78V116Z" fill="#ffe9a3" stroke="#73501b" stroke-width="3"/><circle cx="130" cy="97" r="54" fill="url(#tagBadge)" stroke="#fff0b0" stroke-width="7"/><circle cx="130" cy="97" r="47" fill="none" stroke="#fff2bc" stroke-width="3"/><text x="130" y="99" text-anchor="middle" dominant-baseline="middle" font-family="Georgia" font-size="126" font-weight="900" fill="#064326" stroke="#fff3bd" stroke-width="3" paint-order="stroke">'+roman+'</text><text x="560" y="102" text-anchor="middle" dominant-baseline="middle" font-family="Arial" font-size="112" font-weight="900" fill="'+p[3]+'" stroke="'+p[1]+'" stroke-width="3" paint-order="stroke" textLength="760" lengthAdjust="spacingAndGlyphs">'+title+'</text></svg>';
};

export default function HtmlFamilyPublicDetail({ family = {}, level = 'Bronze I', onBack, onJoin, busy = false, canJoin = true }) {
  const data = useMemo(()=>({
    name:family.name||'TALKZY Family',tag:String(family.tag||'').replace(/^#/,'').toUpperCase(),
    id:family.family_id||'—',members:Number(family.member_count||0),memberLimit:Number(family.member_limit||300),
    country:family.owner_country||'Country unavailable',announcement:family.announcement||'No announcement yet.',
    dp:image(family.dp_url),level,tagSvg:tierTagSvg(level,family.tag||'FAMILY'), pending:!!family.join_request_pending, canJoin:!!canJoin
  }),[family,level]);
  const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#fff;font-family:Arial,sans-serif;color:#292433}
  .page{padding:14px 15px 25px}.head{height:42px;display:flex;align-items:center;gap:12px;margin-bottom:14px}
  .back{width:38px;height:38px;border:0;border-radius:12px;background:#f2eff7;color:#51436d;font-size:28px}
  .title{font-size:19px;font-weight:900}.hero{padding:22px 15px 18px;border-radius:17px;background:linear-gradient(145deg,#172b24,#101b2d);color:white;text-align:center;box-shadow:0 7px 18px #1113}
  .dp{width:104px;height:104px;margin:0 auto;border-radius:22px;border:2px solid #d7b65b;background:#193a32;object-fit:cover}
  .name{font-size:22px;font-weight:900;margin-top:12px;overflow-wrap:anywhere}.tag{width:100%;height:28px;margin-top:8px}.tag svg{width:100%;height:100%;display:block}
  .meta{font-size:12px;color:#e7eaf0;margin-top:12px;line-height:1.7}
  .box{margin-top:13px;padding:15px;border-radius:13px;background:#f7f5fa;border:1px solid #eee9f3}
  .label{font-size:13px;font-weight:900;color:#332b43}.copy{font-size:12px;color:#666;line-height:1.6;margin-top:7px;white-space:pre-wrap}
  .notice{text-align:center;color:#665d73;font-size:11px;font-weight:800;line-height:1.55}
  .join{width:100%;margin-top:16px;padding:15px;border:0;border-radius:13px;background:linear-gradient(100deg,#7650cf,#9b6bea);color:white;font-size:14px;font-weight:900}
  .join.pending{background:#aaa5b4}.join:disabled{opacity:.7}
  </style></head><body><main class="page"><header class="head"><button class="back" id="back">‹</button><strong class="title">Family details</strong></header>
  <section class="hero">${data.dp?'<img class="dp" src="'+esc(data.dp)+'">':'<div class="dp"></div>'}<div class="name">${esc(data.name)}</div><div class="tag">${data.tagSvg}</div><div class="meta">Family ID: ${esc(data.id)}<br>${esc(data.members)} / ${esc(data.memberLimit)} members · ${esc(data.country)}</div></section>
  <section class="box"><div class="label">Family announcement</div><div class="copy">${esc(data.announcement)}</div></section>
  <section class="box notice">${data.canJoin?'Family members are visible only after your joining appeal is accepted.':'You already belong to a family. You can view this family but cannot apply to join another one.'}</section>\n  ${data.canJoin?'<button class="join '+(data.pending?'pending':'')+'" id="join" '+(data.pending||busy?'disabled':'')+'>'+(data.pending?'Appeal pending':busy?'Please wait…':'Apply to Join Family')+'</button>':''}</main>
  <script>document.getElementById('back').onclick=()=>window.ReactNativeWebView?.postMessage('BACK');const joinButton=document.getElementById('join');if(joinButton)joinButton.onclick=()=>window.ReactNativeWebView?.postMessage('JOIN');</script></body></html>`,[data,busy]);
  return <View style={{width:'100%',height:610,backgroundColor:'#fff'}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false} onMessage={e=>{if(e.nativeEvent.data==='BACK')onBack?.();if(e.nativeEvent.data==='JOIN')onJoin?.();}} style={{flex:1,backgroundColor:'transparent'}} containerStyle={{backgroundColor:'transparent'}}/></View>;
}
