import React,{useMemo} from 'react';
import {View} from 'react-native';
import {WebView} from 'react-native-webview';
export default function HtmlCPBindPrompt(){
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:transparent;font-family:Arial,sans-serif}.card{height:100%;min-height:90px;border-radius:12px;background:linear-gradient(145deg,#ffe4f4,#f6b5dc);border:1px solid #f18bd7;display:flex;align-items:center;justify-content:center;padding:16px;color:#9a287c;text-align:center;font-size:12px;font-weight:900;line-height:1.5;text-shadow:0 1px 0 #fff}</style></head><body><div class="card">♡<br>Bind a CP partner to unlock and view CP privileges.</div></body></html>`,[]);
 return <View style={{width:'100%',height:90,backgroundColor:'transparent'}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled={false} scrollEnabled={false} style={{flex:1,backgroundColor:'transparent'}} containerStyle={{backgroundColor:'transparent'}}/></View>;
}
