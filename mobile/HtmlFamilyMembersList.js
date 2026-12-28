import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HtmlFamilyMembersList({ members=[], canManageAll=false, canManageMembers=false, onAction }) {
 const payload=JSON.stringify(members.map(m=>({id:String(m.user_id||''),name:String(m.display_name||'TALKZY User'),talkzyId:String(m.talkzy_id||'—'),role:String(m.role||'member'),avatar:String(m.avatar_url||'')}))).replace(/</g,'\\u003c');
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>
*{box-sizing:border-box}body{margin:0;background:#fff;font-family:Arial,sans-serif;color:#292433}.search{width:100%;border:0;outline:0;background:#F4F5F9;border-radius:22px;padding:13px 16px;font-size:14px;margin-bottom:9px}.row{display:flex;align-items:center;padding:11px 2px;border-bottom:1px solid #eee;gap:10px;min-height:67px}.avatar{width:44px;height:44px;border-radius:50%;object-fit:cover;background:#E9E2FA;flex:none}.info{flex:1;min-width:0}.name{font-weight:800;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.meta{font-size:11px;color:#888;margin-top:4px}.role{font-size:10px;text-transform:uppercase;color:#7652c8;font-weight:900;margin-top:3px}.menu{border:0;background:#F1EDF8;color:#5D438E;border-radius:9px;padding:8px 11px;font-size:18px}.empty{text-align:center;color:#888;font-size:13px;padding:25px}
</style></head><body><input id="q" class="search" placeholder="Search username or TALKZY ID"><section id="list"></section><script>
const data=${payload};const manageAll=${canManageAll};const manageMembers=${canManageMembers};
function esc(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function send(type,id){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type,id}))}
function render(){const q=document.getElementById('q').value.trim().toLowerCase();const rows=data.filter(m=>(m.name+' '+m.talkzyId).toLowerCase().includes(q));document.getElementById('list').innerHTML=rows.length?rows.map(m=>'<div class="row">'+(m.avatar?'<img class="avatar" src="'+esc(m.avatar)+'">':'<div class="avatar"></div>')+'<div class="info"><div class="name">'+esc(m.name)+'</div><div class="meta">ID '+esc(m.talkzyId)+'</div><div class="role">'+esc(m.role)+'</div></div>'+((manageAll&&m.role!=='owner')||(manageMembers&&m.role!=='owner')?'<button class="menu" aria-label="Member settings" data-id="'+esc(m.id)+'">⚙</button>':'')+'</div>').join(''):'<div class="empty">No matching family members</div>';document.querySelectorAll('.menu').forEach(b=>b.addEventListener('click',()=>send('OPTIONS',b.dataset.id)))}
document.getElementById('q').addEventListener('input',render);render();
</script></body></html>`,[payload,canManageAll,canManageMembers]);
 return <View style={{height:Math.max(150,members.length*68+62)}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled onMessage={e=>{try{const m=JSON.parse(e.nativeEvent.data||'{}');if(m.type==='OPTIONS')onAction?.(m.id)}catch(_){}}} scrollEnabled={false} style={{flex:1,backgroundColor:'#fff'}}/></View>;
}
