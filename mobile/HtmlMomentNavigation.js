import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const TABS=['Follow','Trending','Topic'];
export default function HtmlMomentNavigation({activeTab='Follow',onChange}) {
  const html=useMemo(()=>{
    const selected=JSON.stringify(activeTab);
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:Arial,sans-serif;background:linear-gradient(105deg,#d9fff0 0%,#e9f8ff 48%,#e2ffe9 100%)}
      nav{height:43px;display:flex;align-items:stretch;padding:0 8px}button{position:relative;flex:1;height:43px;border:0;background:transparent;color:#71817c;font-size:15px;font-weight:600}
      button.active{color:#101714;font-size:18px;font-weight:900}button.active:after{content:"";position:absolute;left:calc(50% - 16px);bottom:0;width:32px;height:3px;border-radius:3px;background:#19d7b3}
    </style></head><body><nav id="nav"></nav><script>
      const tabs=['Follow','Trending','Topic'],selected=${selected},nav=document.getElementById('nav');
      nav.innerHTML=tabs.map(t=>'<button type="button" data-tab="'+t+'" class="'+(t===selected?'active':'')+'">'+t+'</button>').join('');
      nav.addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)window.ReactNativeWebView?.postMessage(JSON.stringify({type:'MOMENT_TAB',name:b.dataset.tab}));});
    </script></body></html>`;
  },[activeTab]);
  return <View style={{height:43,backgroundColor:'#E5F9F2'}}>
    <WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false}
      onMessage={event=>{try{const m=JSON.parse(event.nativeEvent.data);if(m.type==='MOMENT_TAB'&&TABS.includes(m.name))onChange?.(m.name);}catch(_){}}}
      style={{flex:1,backgroundColor:'transparent'}} />
  </View>;
}
