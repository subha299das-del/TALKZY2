import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HtmlFamilyActivityScreen({ mode='exits', records=[], busy=false, onReview }) {
 const rows=records.map(r=>mode==='exits'?{
  id:String(r.id||''),name:String(r.member_name||'Former member'),talkzyId:String(r.member_talkzy_id||'—'),
  avatar:String(r.member_avatar_url||''),action:String(r.action||''),actor:String(r.actor_name||''),
  date:r.created_at?new Date(r.created_at).toLocaleString():'Date unavailable'
 }:{
  id:String(r.id||''),name:String(r.display_name||'TALKZY User'),talkzyId:String(r.talkzy_id||'—'),
  avatar:String(r.avatar_url||''),date:r.created_at?new Date(r.created_at).toLocaleString():'Date unavailable'
 });
 const payload=JSON.stringify(rows).replace(/</g,'\\u003c');
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>
*{box-sizing:border-box}body{margin:0;background:#fff;font-family:Arial,sans-serif;color:#302A3A}.heading{font-size:14px;font-weight:900;margin:3px 0 12px}.item{display:flex;align-items:center;gap:10px;padding:12px 2px;border-bottom:1px solid #eee;min-height:76px}.avatar{width:44px;height:44px;flex:none;border-radius:50%;object-fit:cover;background:#E9E2FA}.info{flex:1;min-width:0}.name{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.meta{font-size:11px;color:#888;margin-top:4px}.date{font-size:10px;color:#999;margin-top:4px}.status{font-size:10px;font-weight:900;margin-top:5px;color:#A06B24}.status.removed{color:#B04455}.actions{display:flex;flex-direction:column;gap:6px}.actions button{border:0;border-radius:8px;padding:8px 10px;font-size:11px;font-weight:900}.accept{background:#E6F5EC;color:#16723B}.reject{background:#FBEAEC;color:#B23D4B}.empty{padding:25px 15px;text-align:center;background:#F7F5FC;border-radius:12px;color:#777;font-size:12px;line-height:1.5}
</style></head><body><div id="content"></div><script>
const data=${payload};const mode='${mode}';const busy=${busy};
function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function send(id,approved){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:'REVIEW',id,approved}))}
const el=document.getElementById('content');
if(mode==='applications'){
 el.innerHTML='<div class="heading">JOINING APPEALS</div>'+(data.length?data.map(r=>'<div class="item">'+(r.avatar?'<img class="avatar" src="'+esc(r.avatar)+'">':'<div class="avatar"></div>')+'<div class="info"><div class="name">'+esc(r.name)+'</div><div class="meta">ID '+esc(r.talkzyId)+'</div><div class="date">'+esc(r.date)+'</div></div><div class="actions"><button class="accept" data-id="'+esc(r.id)+'" data-ok="true" '+(busy?'disabled':'')+'>Accept</button><button class="reject" data-id="'+esc(r.id)+'" data-ok="false" '+(busy?'disabled':'')+'>Reject</button></div></div>').join(''):'<div class="empty">No pending joining appeals</div>');
 el.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>send(b.dataset.id,b.dataset.ok==='true')));
}else{
 el.innerHTML=data.length?data.map(r=>{const voluntary=r.action==='voluntary_exit';return '<div class="item">'+(r.avatar?'<img class="avatar" src="'+esc(r.avatar)+'">':'<div class="avatar"></div>')+'<div class="info"><div class="name">'+esc(r.name)+'</div><div class="meta">ID '+esc(r.talkzyId)+'</div><div class="status '+(voluntary?'':'removed')+'">'+(voluntary?'LEFT VOLUNTARILY':'REMOVED BY FAMILY ADMIN')+(r.actor&&!voluntary?' · BY '+esc(r.actor):'')+'</div><div class="date">'+esc(r.date)+'</div></div></div>'}).join(''):'<div class="empty"><b>No family exits recorded yet</b><br>Voluntary departures and members removed by an owner or admin will appear here.</div>';
}
</script></body></html>`,[payload,mode,busy]);
 return <View style={{height:Math.max(130,rows.length*(mode==='applications'?78:76)+48)}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled onMessage={e=>{try{const m=JSON.parse(e.nativeEvent.data||'{}');if(m.type==='REVIEW')onReview?.(m.id,m.approved)}catch(_){}}} scrollEnabled={false} style={{flex:1,backgroundColor:'#fff'}}/></View>;
}
