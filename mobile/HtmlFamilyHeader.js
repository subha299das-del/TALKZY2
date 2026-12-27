import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HtmlFamilyHeader({title='Family',centered=false,showSettings=false,showCreate=false,onBack,onRefresh,onSettings,onCreate}) {
  const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#fff}#bar{height:100%;display:flex;align-items:center;padding:0 14px;border-bottom:1px solid #ececec;gap:10px;color:#242424;font-family:Arial,sans-serif}
  button{border:0;background:transparent;color:#25212d;display:flex;align-items:center;justify-content:center;padding:5px;min-width:34px;height:42px;font-size:24px;font-weight:700}
  .back{font-size:31px;font-weight:400;width:30px}.title{flex:1;font-size:18px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:${centered?'center':'left'}}
  .action{font-size:22px;width:32px}.create{font-size:30px;color:#7955d9;width:30px}
  </style></head><body><header id="bar"><button class="back" data-a="back" aria-label="Back">‹</button><div class="title">${String(title).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}</div>${showSettings?'<button class="action" data-a="settings" aria-label="Family settings">⚙</button>':''}${showCreate?'<button class="create" data-a="create" aria-label="Create family">＋</button>':''}${centered?'<button class="action" data-a="refresh" aria-label="Refresh">⟳</button>':''}</header><script>document.getElementById('bar').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(b&&window.ReactNativeWebView)window.ReactNativeWebView.postMessage(b.dataset.a)})</script></body></html>`,[title,centered,showSettings,showCreate]);
  return <View style={{height:56,width:'100%',backgroundColor:'#fff'}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false} onMessage={e=>{const a=e.nativeEvent.data;if(a==='back')onBack?.();else if(a==='refresh')onRefresh?.();else if(a==='settings')onSettings?.();else if(a==='create')onCreate?.();}} style={{flex:1,backgroundColor:'transparent'}} /></View>;
}
