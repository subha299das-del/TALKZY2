import React, { useMemo, useRef } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HtmlFamilyCreateScreen({ visible, busy, dpUri, onChooseDp, onCreate, onClose }) {
  const web = useRef(null);
  const html = useMemo(() => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>
*{box-sizing:border-box}body{margin:0;background:#fff;color:#292433;font-family:Arial,sans-serif}.page{padding:18px 18px 28px}.top{display:flex;align-items:center;margin-bottom:18px}.top h2{font-size:19px;margin:0;flex:1}.close{border:0;background:#f2eff7;border-radius:50%;width:34px;height:34px;font-size:23px;color:#51436d}.avatar{width:88px;height:88px;border-radius:23px;background:#eee9f8;border:1px solid #d8cbed;margin:0 auto 8px;display:flex;align-items:center;justify-content:center;overflow:hidden;color:#7652c8;font-size:34px}.avatar img{width:100%;height:100%;object-fit:cover}.hint{text-align:center;color:#777;font-size:12px;margin-bottom:18px}label{display:block;font-size:13px;font-weight:800;color:#494253;margin:0 0 6px}input,textarea{width:100%;border:1px solid #e4dfec;background:#f7f5fa;border-radius:11px;padding:13px;font-size:15px;color:#222;outline:none;margin-bottom:14px}textarea{min-height:90px;resize:vertical}button.pick{display:block;margin:auto;border:0;border-radius:18px;padding:9px 17px;background:#eee9f8;color:#6244a8;font-weight:800}.submit{width:100%;border:0;border-radius:12px;padding:15px;background:linear-gradient(100deg,#7650cf,#9b6bea);color:white;font-size:15px;font-weight:900;margin-top:4px}.note{font-size:11px;color:#999;text-align:center;margin-top:10px}
</style></head><body><main class="page"><div class="top"><h2>Create family</h2><button class="close" onclick="send({type:'CLOSE'})">×</button></div><div class="avatar" id="avatar">＋</div><button class="pick" onclick="send({type:'PICK_DP'})">Choose family picture</button><div class="hint">Square picture · JPG or PNG</div><form id="form"><label for="name">Family name</label><input id="name" maxlength="40" placeholder="Enter family name" required><label for="tag">Family tag</label><input id="tag" maxlength="12" placeholder="Enter short tag" required><label for="announcement">Announcement</label><textarea id="announcement" maxlength="500" placeholder="Family announcement (optional)"></textarea><button class="submit" type="submit">Create family</button></form><div class="note">Family creation requires approved permission.</div></main><script>
function send(v){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(v))}
document.getElementById('form').addEventListener('submit',function(e){e.preventDefault();const name=document.getElementById('name').value.trim(),tag=document.getElementById('tag').value.trim(),announcement=document.getElementById('announcement').value.trim();if(!name||!tag){alert('Enter family name and tag.');return}send({type:'CREATE',values:{name,tag,announcement}})});
window.addEventListener('message',function(e){try{const v=JSON.parse(e.data);if(v.type==='DP'&&v.uri){document.getElementById('avatar').innerHTML='<img src="'+v.uri.replace(/"/g,'&quot;')+'">'}}catch(_){}});document.addEventListener('message',function(e){try{const v=JSON.parse(e.data);if(v.type==='DP'&&v.uri){document.getElementById('avatar').innerHTML='<img src="'+v.uri.replace(/"/g,'&quot;')+'">'}}catch(_){}});
</script></body></html>`, []);
  const receive = event => {
    try {
      const message = JSON.parse(event.nativeEvent.data || '{}');
      if (message.type === 'PICK_DP') onChooseDp?.();
      if (message.type === 'CLOSE') onClose?.();
      if (message.type === 'CREATE') onCreate?.(message.values || {});
    } catch (_) {}
  };
  React.useEffect(() => {
    if (!visible || !dpUri || !web.current) return;
    const payload = JSON.stringify({ type: 'DP', uri: dpUri });
    web.current.postMessage(payload);
  }, [visible, dpUri]);
  if (!visible) return null;
  return <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,.48)', justifyContent: 'flex-end' }}>
    <View style={{ height: '88%', backgroundColor: '#fff', borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' }}>
      {busy ? <View pointerEvents="none" style={{ position: 'absolute', zIndex: 2, top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,.35)', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator size="large" color="#7955D9"/><Text style={{ color: '#51436d', marginTop: 8, fontWeight: '800' }}>Creating family…</Text></View> : null}
      <WebView ref={web} originWhitelist={['*']} source={{ html }} onMessage={receive} javaScriptEnabled domStorageEnabled style={{ flex: 1, backgroundColor: '#fff' }} />
    </View>
  </View>;
}
