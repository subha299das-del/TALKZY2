import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HtmlCasinoTitle({ title, subtitle = '', caption = '', compact = false, height = 68 }) {
  const html = useMemo(() => {
    const safe = value => String(value || '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
    *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent;font-family:Arial,sans-serif}
    .wrap{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:0 3px}
    .title{font-weight:900;letter-spacing:2px;line-height:1.1;font-size:${compact?22:27}px;color:#FFE6A0;text-shadow:0 2px 8px #6B321A,0 0 12px rgba(255,207,99,.45)}
    .sub{font-family:Georgia,serif;font-weight:900;font-size:16px;letter-spacing:1px;color:#C18A52;text-shadow:0 1px 5px #321B0D;margin-top:3px}
    .caption{font-size:10px;font-weight:900;letter-spacing:1.4px;color:#E6FFD2;margin-top:5px}
    </style></head><body><div class="wrap"><div class="title">${safe(title)}</div>${subtitle?`<div class="sub">${safe(subtitle)}</div>`:''}${caption?`<div class="caption">${safe(caption)}</div>`:''}</div></body></html>`;
  }, [title, subtitle, caption, compact]);
  return <View style={{width:'100%',height,backgroundColor:'transparent'}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled={false} scrollEnabled={false} style={{backgroundColor:'transparent'}} containerStyle={{backgroundColor:'transparent'}} /></View>;
}
