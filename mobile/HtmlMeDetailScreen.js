import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

export default function HtmlMeDetailScreen({ title, description, icon='♡', medalCount, onBack }) {
  const html = useMemo(() => {
    const medals = title === 'Achievement'
      ? '<section class="medals"><small>MEDALS EARNED</small><b>'+Number(medalCount || 0).toLocaleString('en-IN')+'</b></section>'
      : '';
    return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#F4F5FA;color:#25272B;font-family:Arial,sans-serif}.head{height:58px;display:flex;align-items:center;justify-content:center;position:relative;background:#fff;border-bottom:1px solid #eceef2}.back{position:absolute;left:12px;width:38px;height:38px;border:0;border-radius:12px;background:#f6f2e8;color:#b18b42;font-size:25px}.head b{font-size:18px;font-weight:900}.content{padding:16px}.card{background:#fff;border:1px solid #eceef2;border-radius:16px;padding:22px 18px;text-align:center;box-shadow:0 5px 16px #202b3a0b}.icon{font-size:38px;margin-bottom:10px}.title{font-size:15px;font-weight:900}.desc{font-size:13px;line-height:1.65;color:#777d84;margin-top:8px}.medals{margin-top:14px;background:#fff;border:1px solid #eceef2;border-radius:14px;padding:16px}.medals small{display:block;color:#8b9098;font-size:10px;font-weight:900;letter-spacing:1px}.medals b{display:block;font-size:27px;margin-top:7px;color:#262a31}.empty{font-size:11px;color:#a0a4a8;text-align:center;margin-top:17px}</style></head><body><header class="head"><button class="back" id="back">‹</button><b>'+esc(title || 'Details')+'</b></header><main class="content"><section class="card"><div class="icon">'+esc(icon)+'</div><div class="title">'+esc(title || 'Details')+'</div><div class="desc">'+esc(description || 'This section is not available yet.')+'</div></section>'+medals+'<div class="empty">No account records are currently available to display.</div></main><script>document.getElementById('back').addEventListener('click',()=>{if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({action:'BACK'}))});</script></body></html>';
  }, [title, description, icon, medalCount]);
  return <View style={{ flex: 1, minHeight: 0, backgroundColor: '#F4F5FA' }}>
    <WebView source={{ html }} originWhitelist={['*']} javaScriptEnabled scrollEnabled bounces={false}
      onMessage={event => { try { if (JSON.parse(event.nativeEvent.data || '{}').action === 'BACK') onBack?.(); } catch (_) {} }}
      style={{ flex: 1, backgroundColor: 'transparent' }} />
  </View>;
}
