import React, { useMemo, useRef, useEffect } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HtmlFamilySettingsScreen({ visible, busy, initial, dpUri, onChooseDp, onSave, onClose }) {
  const web=useRef(null);
  const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>
*{box-sizing:border-box}body{margin:0;background:#fff;font-family:Arial,sans-serif;color:#292433}.head{height:58px;display:flex;align-items:center;padding:0 17px;border-bottom:1px solid #eee;gap:12px}.back{border:0;background:none;font-size:27px;color:#333}.head strong{font-size:18px;flex:1}.body{padding:18px}.avatar{width:104px;height:104px;border-radius:24px;margin:0 auto 9px;background:#eee9f8;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#7652c8;font-size:32px}.avatar img{width:100%;height:100%;object-fit:cover}.pick{display:block;margin:0 auto 22px;border:0;background:#eee9f8;color:#6547a8;padding:9px 16px;border-radius:18px;font-weight:800}label{display:block;font-size:13px;font-weight:800;margin:0 0 6px;color:#494253}input,textarea{display:block;width:100%;padding:13px;border:1px solid #e4dfec;border-radius:11px;background:#f7f5fa;font-size:15px;margin-bottom:15px;color:#222}textarea{min-height:110px;resize:vertical}.save{width:100%;border:0;border-radius:12px;padding:15px;background:linear-gradient(100deg,#7650cf,#9b6bea);color:white;font-weight:900;font-size:15px}.caption{text-align:center;font-size:12px;color:#888;margin:0 0 19px}
</style></head><body><header class="head"><button class="back" onclick="send({type:'CLOSE'})">‹</button><strong>Family Settings</strong></header><main class="body"><div class="avatar" id="avatar">＋</div><button class="pick" onclick="send({type:'PICK_DP'})">Change family picture</button><form id="form"><label>Family name</label><input id="name" maxlength="40" required placeholder="Enter family name"><label>Family tagline</label><input id="tag" maxlength="12" required placeholder="Enter family tag"><label>Announcement</label><textarea id="announcement" maxlength="500" placeholder="Write family announcement"></textarea><button class="save" type="submit">Save Changes</button></form></main><script>
function send(x){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(x))}
function setData(d){document.getElementById('name').value=d.name||'';document.getElementById('tag').value=d.tag||'';document.getElementById('announcement').value=d.announcement||'';if(d.dpUri)setAvatar(d.dpUri)}
function setAvatar(uri){document.getElementById('avatar').innerHTML='<img src="'+String(uri).replace(/"/g,'&quot;')+'">'}
document.getElementById('form').addEventListener('submit',e=>{e.preventDefault();send({type:'SAVE',values:{name:document.getElementById('name').value,tag:document.getElementById('tag').value,announcement:document.getElementById('announcement').value}})});
window.addEventListener('message',e=>{try{const d=JSON.parse(e.data);if(d.type==='INIT')setData(d);if(d.type==='DP'&&d.uri)setAvatar(d.uri)}catch(_){}});
document.addEventListener('message',e=>{try{const d=JSON.parse(e.data);if(d.type==='INIT')setData(d);if(d.type==='DP'&&d.uri)setAvatar(d.uri)}catch(_){}});
</script></body></html>`,[]);
  const send=(v)=>web.current?.postMessage(JSON.stringify(v));
  useEffect(()=>{if(visible&&dpUri)send({type:'DP',uri:dpUri});},[visible,dpUri]);
  const receive=e=>{try{const m=JSON.parse(e.nativeEvent.data||'{}');if(m.type==='CLOSE')onClose?.();if(m.type==='PICK_DP')onChooseDp?.();if(m.type==='SAVE')onSave?.(m.values||{});}catch(_){}};
  if(!visible)return null;
  return <View style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#fff'}}>
    {busy?<View pointerEvents="none" style={{position:'absolute',zIndex:2,top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(255,255,255,.4)',alignItems:'center',justifyContent:'center'}}><ActivityIndicator size="large" color="#7955D9"/><Text style={{color:'#51436d',marginTop:8,fontWeight:'800'}}>Saving family…</Text></View>:null}
    <WebView ref={web} source={{html}} originWhitelist={['*']} onLoad={()=>send({type:'INIT',...(initial||{}),dpUri})} onMessage={receive} javaScriptEnabled domStorageEnabled style={{flex:1,backgroundColor:'#fff'}}/>
  </View>;
}
