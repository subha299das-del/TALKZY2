import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HtmlRubyJackpotHeader({ onMenu }) {
  const html = useMemo(() => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:transparent;font-family:Arial,sans-serif;overflow:hidden}
  .bar{height:34px;display:flex;align-items:center;justify-content:center;position:relative}
  h1{margin:0;color:#FFE7A0;font-size:22px;font-weight:900;letter-spacing:2px;text-shadow:0 2px 8px #A80F35}
  button{position:absolute;right:3px;top:1px;width:38px;height:32px;border-radius:9px;border:1.5px solid #D6AD61;background:#3A101D;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}
  i{display:block;width:19px;height:2.5px;border-radius:2px;background:#FFE7A0}
  </style></head><body><header class="bar"><h1>Lucky 77</h1><button aria-label="Open game shortcuts"><i></i><i></i><i></i></button></header><script>document.querySelector('button').addEventListener('click',()=>window.ReactNativeWebView?.postMessage('MENU'));</script></body></html>`, []);
  return <View style={{height:34,width:'100%',transform:[{translateY:12}]}}>
    <WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false}
      onMessage={event=>{if(event.nativeEvent.data==='MENU')onMenu?.();}}
      style={{backgroundColor:'transparent'}} containerStyle={{backgroundColor:'transparent'}} />
  </View>;
}
