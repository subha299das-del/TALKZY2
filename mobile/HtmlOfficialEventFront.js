import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

export default function HtmlOfficialEventFront({ event, onBack, onOpen }) {
  const html = useMemo(() => {
    const name = esc(event?.event_name || event?.name || 'TALKZY Event');
    const poster = String(event?.poster_url || '').trim();
    const background = String(event?.background_url || '').trim();
    const border = String(event?.border_url || '').trim();
    const safePoster = (poster.startsWith('https://') || poster.startsWith('http://')) ? esc(poster) : '';
    const safeBackground = (background.startsWith('https://') || background.startsWith('http://')) ? esc(background) : '';
    const safeBorder = (border.startsWith('https://') || border.startsWith('http://')) ? esc(border) : '';
    const pageBackground = safeBackground ? `background-image:linear-gradient(#090D18dd,#090D18f2),url('${safeBackground}');background-size:cover;background-position:center;` : '';
    const art = safePoster
      ? '<img class="poster" src="' + safePoster + '" alt="Event poster">'
      : '<div class="placeholder"><span>🏆</span><small>OFFICIAL TALKZY EVENT</small></div>';
    const borderOverlay = safeBorder ? '<img class="event-border" src="' + safeBorder + '" alt="">' : '';
    return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#090D18;color:#F7F7FC;font-family:Arial,sans-serif}.page{padding:16px;'+pageBackground+'}.header{height:48px;display:flex;align-items:center;gap:12px;margin-bottom:14px}.back{width:40px;height:40px;border:0;border-radius:12px;background:#171E30;color:#F7D98B;font-size:28px}.heading{font-size:18px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.card{position:relative;overflow:hidden;border-radius:18px;background:#141B2B;border:1px solid #D6A84F;box-shadow:0 12px 30px #0006}.event-border{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;z-index:2}.poster,.placeholder{display:block;width:100%;aspect-ratio:1.65;object-fit:cover}.placeholder{background:radial-gradient(circle at 50% 35%,#49366f,#21183D 68%);display:flex;align-items:center;justify-content:center;flex-direction:column;gap:9px;color:#D6A84F}.placeholder span{font-size:54px}.placeholder small{font-size:10px;letter-spacing:2px;color:#B7A6D8;font-weight:800}.copy{padding:18px}.name{font-size:21px;font-weight:900;line-height:1.25}.hint{font-size:12px;color:#A8AEC2;line-height:1.5;margin-top:8px}.action{margin-top:18px;color:#B69AFF;font-size:13px;font-weight:900;letter-spacing:.4px}.card:active{transform:scale(.995)}</style></head><body><main class="page"><header class="header"><button class="back" onclick="send(\'BACK\')">‹</button><div class="heading">Event Preview</div></header><section class="card" onclick="send(\'OPEN_EVENT\')">'+art+borderOverlay+'<div class="copy"><div class="name">'+name+'</div><div class="hint">Tap this event to open its full event page.</div><div class="action">OPEN FULL EVENT PAGE&nbsp; ›</div></div></section></main><script>function send(action){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({action}))}</script></body></html>';
  }, [event?.event_name, event?.name, event?.poster_url, event?.background_url, event?.border_url]);

  return <View style={styles.host}><WebView source={{ html }} originWhitelist={['*']} javaScriptEnabled domStorageEnabled={false} scrollEnabled={false} bounces={false} onMessage={e => { try { const m=JSON.parse(e.nativeEvent.data); if(m.action==='BACK') onBack?.(); if(m.action==='OPEN_EVENT') onOpen?.(); } catch {} }} style={styles.web} /></View>;
}

const styles = StyleSheet.create({host:{flex:1,backgroundColor:'#090D18'},web:{flex:1,backgroundColor:'transparent'}});
