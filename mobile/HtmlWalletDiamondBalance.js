import React,{useMemo} from 'react';
import {View} from 'react-native';
import {WebView} from 'react-native-webview';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safe=v=>/^(https?:|file:|content:|data:image\/)/i.test(String(v||''))?String(v):'';
export default function HtmlWalletDiamondBalance({balance=0,artUri='',onExchange,height=220}){
 const data=useMemo(()=>({balance:Number(balance||0).toFixed(2),art:safe(artUri)}),[balance,artUri]);
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
 *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#fff;font-family:Arial,sans-serif;color:#333}.wrap{padding:10px 10px 18px}.card{height:112px;border-radius:10px;background:linear-gradient(110deg,#1485ce,#199be8);padding:16px;position:relative;overflow:hidden;color:#fff}.label{font-size:11px;color:#e7f8ff}.amount{font-size:21px;font-weight:900;margin-top:3px}.art{position:absolute;right:-6px;top:5px;width:150px;height:100px;object-fit:contain;opacity:.45}.hint{font-size:11px;color:#888;margin:13px 6px 0}.exchange{width:100%;height:42px;margin-top:12px;border-radius:24px;border:1px solid #25c7a5;background:#fff;color:#21c6a5;font-size:12px;font-weight:900}
 </style></head><body><main class="wrap"><section class="card"><div class="label">My diamonds</div><div class="amount">${esc(data.balance)}</div>${data.art?'<img class="art" src="'+esc(data.art)+'">':''}</section><div class="hint">Receive gifts to get Diamonds.</div><button class="exchange" id="exchange">Exchange</button></main><script>document.getElementById('exchange').onclick=()=>window.ReactNativeWebView?.postMessage('EXCHANGE');</script></body></html>`,[data]);
 return <View style={{width:'100%',height,backgroundColor:'#fff'}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false} onMessage={e=>{if(e.nativeEvent.data==='EXCHANGE')onExchange?.();}} style={{flex:1,backgroundColor:'transparent'}} containerStyle={{backgroundColor:'transparent'}}/></View>;
}
