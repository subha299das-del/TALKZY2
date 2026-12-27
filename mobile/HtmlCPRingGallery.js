import React,{useMemo} from 'react';
import {View} from 'react-native';
import {WebView} from 'react-native-webview';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export default function HtmlCPRingGallery({rings=[],onBuy}){
 const data=useMemo(()=>rings.map(r=>({name:r.name||'CP Ring',icon:r.icon||'💍',label:'Owned by CP pair'})),[rings]);
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
 *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:auto;background:transparent;font-family:Arial,sans-serif;color:#fff}
 .panel{height:100%;min-height:230px;margin:0 8px;padding:10px;border-radius:10px;background:rgba(247,181,223,.94);border:2px solid #e7b9d8;display:flex;flex-direction:column}
 .top{display:flex;justify-content:flex-end;align-items:center;margin-bottom:8px}.buy{border:1px solid #ffe5a6;border-radius:18px;padding:8px 15px;background:linear-gradient(100deg,#e948a6,#b94bd2);color:#fff;font-weight:900;font-size:12px;box-shadow:0 3px 8px #a92d7855}
 .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;overflow:auto;padding-bottom:4px}
 .tile{min-height:105px;border-radius:10px;background:linear-gradient(145deg,#e975d1,#be54b6);border:2px solid #fff;padding:9px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;box-shadow:0 3px 8px #8e357755}
 .icon{font-size:38px;line-height:1.2;text-shadow:0 2px 5px #9c3a8b}.name{font-size:11px;font-weight:900;margin-top:6px;color:#fff}.label{font-size:9px;color:#fff4d4;margin-top:4px}
 .empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;color:#f45ab5;font-size:13px;font-weight:900;gap:8px}.empty b{font-size:48px;color:#d9e6ef}
 </style></head><body><main class="panel"><div class="top"><button class="buy" id="buy">＋ Buy Rings</button></div>${data.length?'<div class="grid">'+data.map(r=>'<article class="tile"><div class="icon">'+esc(r.icon)+'</div><div class="name">'+esc(r.name)+'</div><div class="label">'+esc(r.label)+'</div></article>').join('')+'</div>':'<div class="empty"><b>💍</b>No purchased rings yet.</div>'}</main><script>document.getElementById('buy').onclick=()=>window.ReactNativeWebView?.postMessage('BUY');</script></body></html>`,[data]);
 return <View style={{flex:1,minHeight:0,width:'100%',backgroundColor:'transparent'}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled onMessage={e=>{if(e.nativeEvent.data==='BUY')onBuy?.();}} style={{flex:1,backgroundColor:'transparent'}} containerStyle={{backgroundColor:'transparent'}}/></View>;
}
