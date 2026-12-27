import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HtmlWalletHeader({title,active='coin',tabs=false,onBack,onCoins,onDiamonds,onHistory}) {
 const safeTitle=String(title||'Wallet').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]));
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
 *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:Arial,sans-serif;background:${tabs?(active==='diamond'?'#DFF2FF':'#FFF0C4'):'#fff'}}
 #bar{height:100%;display:flex;align-items:center;padding:0 12px;border-bottom:1px solid #eee;gap:7px;color:#222}
 button{border:0;background:transparent;display:flex;align-items:center;justify-content:center;color:#292929}
 .back{width:30px;height:42px;font-size:29px;font-weight:400}.title{flex:1;text-align:center;font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 .tabs{flex:1;display:flex;justify-content:center;gap:32px}.tab{font-size:15px;padding:10px 2px;color:#888}.tab.active{font-weight:900;color:#222}.history{width:30px;height:42px;font-size:21px}
 </style></head><body><header id="bar"><button class="back" data-a="back">‹</button>${tabs?'<nav class="tabs"><button class="tab '+(active==='coin'?'active':'')+'" data-a="coin">Coins</button><button class="tab '+(active==='diamond'?'active':'')+'" data-a="diamond">Diamonds</button></nav>':'<div class="title">'+safeTitle+'</div>'}<button class="history" data-a="history" aria-label="Wallet history">${tabs?'◷':''}</button></header><script>document.getElementById('bar').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(b)window.ReactNativeWebView?.postMessage(b.dataset.a)})</script></body></html>`,[title,active,tabs]);
 return <View style={{height:48,width:'100%',backgroundColor:'#fff'}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false} onMessage={e=>{const a=e.nativeEvent.data;if(a==='back')onBack?.();else if(a==='coin')onCoins?.();else if(a==='diamond')onDiamonds?.();else if(a==='history')onHistory?.();}} style={{flex:1,backgroundColor:'transparent'}} /></View>;
}
