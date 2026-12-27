import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const image = value => /^(https?:|file:|content:|data:image\/)/i.test(String(value||'')) ? String(value) : '';

export default function HtmlFamilyPublicDetail({ family = {}, level = 'Bronze I', onBack, onJoin, busy = false }) {
  const data = useMemo(()=>({
    name:family.name||'TALKZY Family',tag:String(family.tag||'').replace(/^#/,'').toUpperCase(),
    id:family.family_id||'—',members:Number(family.member_count||0),
    country:family.owner_country||'Country unavailable',announcement:family.announcement||'No announcement yet.',
    dp:image(family.dp_url),level, pending:!!family.join_request_pending
  }),[family,level]);
  const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#fff;font-family:Arial,sans-serif;color:#292433}
  .page{padding:14px 15px 25px}.head{height:42px;display:flex;align-items:center;gap:12px;margin-bottom:14px}
  .back{width:38px;height:38px;border:0;border-radius:12px;background:#f2eff7;color:#51436d;font-size:28px}
  .title{font-size:19px;font-weight:900}.hero{padding:22px 15px 18px;border-radius:17px;background:linear-gradient(145deg,#172b24,#101b2d);color:white;text-align:center;box-shadow:0 7px 18px #1113}
  .dp{width:104px;height:104px;margin:0 auto;border-radius:22px;border:2px solid #d7b65b;background:#193a32;object-fit:cover}
  .name{font-size:22px;font-weight:900;margin-top:12px;overflow-wrap:anywhere}.tag{display:inline-block;margin-top:8px;padding:6px 15px;border-radius:8px;border:1px solid #f1d58c;background:linear-gradient(100deg,#17613c,#0b2d20);color:#fff3c4;font-size:11px;font-weight:900;letter-spacing:1px}
  .meta{font-size:12px;color:#e7eaf0;margin-top:12px;line-height:1.7}
  .box{margin-top:13px;padding:15px;border-radius:13px;background:#f7f5fa;border:1px solid #eee9f3}
  .label{font-size:13px;font-weight:900;color:#332b43}.copy{font-size:12px;color:#666;line-height:1.6;margin-top:7px;white-space:pre-wrap}
  .notice{text-align:center;color:#665d73;font-size:11px;font-weight:800;line-height:1.55}
  .join{width:100%;margin-top:16px;padding:15px;border:0;border-radius:13px;background:linear-gradient(100deg,#7650cf,#9b6bea);color:white;font-size:14px;font-weight:900}
  .join.pending{background:#aaa5b4}.join:disabled{opacity:.7}
  </style></head><body><main class="page"><header class="head"><button class="back" id="back">‹</button><strong class="title">Family details</strong></header>
  <section class="hero">${data.dp?'<img class="dp" src="'+esc(data.dp)+'">':'<div class="dp"></div>'}<div class="name">${esc(data.name)}</div><div class="tag">${esc(data.tag||data.level)}</div><div class="meta">Family ID: ${esc(data.id)}<br>${esc(data.members)} / 300 members · ${esc(data.country)}</div></section>
  <section class="box"><div class="label">Family announcement</div><div class="copy">${esc(data.announcement)}</div></section>
  <section class="box notice">Family members are visible only after your joining appeal is accepted.</section>
  <button class="join ${data.pending?'pending':''}" id="join" ${data.pending||busy?'disabled':''}>${data.pending?'Appeal pending':busy?'Please wait…':'Request to join family'}</button></main>
  <script>document.getElementById('back').onclick=()=>window.ReactNativeWebView?.postMessage('BACK');document.getElementById('join').onclick=()=>window.ReactNativeWebView?.postMessage('JOIN');</script></body></html>`,[data,busy]);
  return <View style={{width:'100%',height:610,backgroundColor:'#fff'}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false} onMessage={e=>{if(e.nativeEvent.data==='BACK')onBack?.();if(e.nativeEvent.data==='JOIN')onJoin?.();}} style={{flex:1,backgroundColor:'transparent'}} containerStyle={{backgroundColor:'transparent'}}/></View>;
}
