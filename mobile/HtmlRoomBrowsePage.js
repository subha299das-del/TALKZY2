import React from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HtmlRoomBrowsePage({
  title,
  loading = false,
  hasRooms = false,
  emptyTitle,
  emptyDescription,
  onBack,
  onRefresh,
  showRefresh = true,
  children
}) {
  const payload = JSON.stringify({
    title: String(title || 'Rooms'),
    loading: Boolean(loading),
    hasRooms: Boolean(hasRooms),
    emptyTitle: String(emptyTitle || 'No rooms yet'),
    emptyDescription: String(emptyDescription || 'Public rooms will appear here.'),
    showRefresh: Boolean(showRefresh)
  }).replace(/</g, '\\u003c');

  const html = `<!doctype html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{box-sizing:border-box}html,body{margin:0;padding:0;background:transparent;font-family:Arial,sans-serif;color:#f7f4ee}
.head{height:58px;display:flex;align-items:center;gap:12px;padding:0 2px}
.back{width:38px;height:38px;border:1px solid #d9bf7a55;border-radius:12px;background:linear-gradient(145deg,#202a3d,#111827);color:#f5d98e;font-size:23px;display:grid;place-items:center}
.title{font-size:19px;font-weight:900;letter-spacing:.1px;flex:1}
.refresh{height:34px;padding:0 12px;border:1px solid #d5b66b;border-radius:18px;background:linear-gradient(135deg,#f5dda0,#c28a37);color:#392811;font-size:10px;font-weight:900}
.state{min-height:94px;margin:8px 0 12px;padding:17px 14px;border:1px solid #ffffff14;border-radius:15px;background:linear-gradient(145deg,#172236,#111827);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.state b{font-size:13px;color:#f7e7bd}.state span{font-size:10px;line-height:1.5;color:#aeb8c6;margin-top:6px}
.spinner{width:22px;height:22px;border:2px solid #ffffff22;border-top-color:#f4d68a;border-radius:50%;animation:spin .8s linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
</style></head><body>
<div class="head"><button class="back" id="back" aria-label="Back">‹</button><div class="title" id="title"></div><button class="refresh" id="refresh">↻ REFRESH</button></div>
<div id="state"></div>
<script>
const p=${payload};
function send(type){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type}));}
document.getElementById('title').textContent=p.title;
document.getElementById('back').addEventListener('click',()=>send('BACK'));
document.getElementById('refresh').addEventListener('click',()=>send('REFRESH'));
if(!p.showRefresh)document.getElementById('refresh').style.display='none';
const state=document.getElementById('state');
if(p.loading){state.innerHTML='<div class="state"><div class="spinner"></div><span>Loading rooms…</span></div>';}
else if(!p.hasRooms){state.innerHTML='<div class="state"><b></b><span></span></div>';state.querySelector('b').textContent=p.emptyTitle;state.querySelector('span').textContent=p.emptyDescription;}
</script></body></html>`;

  return (
    <View style={{ flex: 1, minHeight: 0 }}>
      <WebView
        source={{ html }}
        originWhitelist={['*']}
        javaScriptEnabled
        scrollEnabled={false}
        bounces={false}
        showsVerticalScrollIndicator={false}
        onMessage={event => {
          try {
            const message = JSON.parse(event.nativeEvent.data || '{}');
            if (message.type === 'BACK') onBack?.();
            if (message.type === 'REFRESH') onRefresh?.();
          } catch (_) {}
        }}
        style={{ height: loading || !hasRooms ? 168 : 66, backgroundColor: 'transparent' }}
      />
      {children}
    </View>
  );
}
