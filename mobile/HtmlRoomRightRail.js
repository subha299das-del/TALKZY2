import React,{useMemo} from 'react';
import {View} from 'react-native';
import {WebView} from 'react-native-webview';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=v=>/^(https?:|file:|content:|data:image\/)/i.test(String(v||''))?String(v):'';
export default function HtmlRoomRightRail({posterUrl='',loading=false,greedyUri='',gamesUri='',rocketUri='',bottom=76,onAction}){
 const data=useMemo(()=>({poster:safe(posterUrl),loading,greedy:safe(greedyUri),games:safe(gamesUri),rocket:safe(rocketUri)}),[posterUrl,loading,greedyUri,gamesUri,rocketUri]);
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
 *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}.rail{height:100%;display:flex;flex-direction:column;align-items:center;gap:2px;padding:1px 0}.button{border:0;background:transparent;padding:0;display:flex;align-items:center;justify-content:center;flex:none}.event{width:94px;height:47px}.poster{width:90px;height:45px;border-radius:7px;border:1.5px solid #e6bd62;background:#21183d;object-fit:cover;box-shadow:0 2px 6px #0008;animation:float 1.8s ease-in-out infinite alternate}.placeholder{width:90px;height:45px;border-radius:7px;border:1.5px solid #e6bd62;background:#21183d;color:#f1d38e;display:flex;flex-direction:column;align-items:center;justify-content:center;font:900 11px Arial;letter-spacing:1px}.placeholder small{font-size:8px;margin-top:3px;color:#d6a84f}.icon{width:56px;height:56px;object-fit:contain;animation:float 1.8s ease-in-out infinite alternate}.rocket{width:70px;height:70px;object-fit:contain;animation:float 1.8s ease-in-out infinite alternate}@keyframes float{from{transform:translateY(6px)}to{transform:translateY(-6px)}}
 </style></head><body><main class="rail">
 <button class="button event" data-action="HOT_EVENT">${data.poster?'<img class="poster" src="'+esc(data.poster)+'">':'<div class="placeholder">HOT EVENT<small>'+ (data.loading?'LOADING…':'TAP TO VIEW')+'</small></div>'}</button>
 <button class="button" data-action="GREEDY">${data.greedy?'<img class="icon" src="'+esc(data.greedy)+'">':'<span class="icon">🎰</span>'}</button>
 <button class="button" data-action="GAMES">${data.games?'<img class="icon" src="'+esc(data.games)+'">':'<span class="icon">🎮</span>'}</button>
 <button class="button" data-action="TREASURE">${data.rocket?'<img class="rocket" src="'+esc(data.rocket)+'">':'<span class="rocket">🚀</span>'}</button>
 </main><script>document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>window.ReactNativeWebView?.postMessage(b.dataset.action));</script></body></html>`,[data]);
 return <View style={{position:'absolute',right:1,bottom,zIndex:20,elevation:8,width:96,height:235,backgroundColor:'transparent'}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false} onMessage={e=>onAction?.(e.nativeEvent.data)} style={{flex:1,backgroundColor:'transparent'}} containerStyle={{backgroundColor:'transparent'}}/></View>;
}
