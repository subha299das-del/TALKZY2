import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const TABS = [
  { name: 'Room', icon: '⌂' },
  { name: 'Games', icon: '♜' },
  { name: 'Moment', icon: '◉' },
  { name: 'Message', icon: '▤' },
  { name: 'Me', icon: '♙' },
];

export default function HtmlBottomNavigation({ activeTab = 'Room', onChange }) {
  const html = useMemo(() => {
    const selected = JSON.stringify(activeTab).replace(/</g, '\\u003c');
    const tabs = JSON.stringify(TABS);
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#fff;font-family:Arial,sans-serif}
      nav{height:58px;display:flex;align-items:center;justify-content:space-around;padding:3px 5px 4px;border-top:1px solid #edf0ef;background:linear-gradient(180deg,#fff 0%,#fbfdfc 100%)}
      button{flex:1;height:51px;border:0;background:transparent;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#a1aaa7;border-radius:12px}
      button.active{color:#202a26}
      .glyph{width:34px;height:28px;border-radius:16px;display:grid;place-items:center;font-size:20px;font-weight:700;line-height:1}
      .active .glyph{background:linear-gradient(135deg,#d8f8eb,#e6f8f4);color:#159f83;box-shadow:0 2px 7px #20c9a51c}
      .label{font-size:10px;font-weight:650;letter-spacing:.1px}
      .active .label{font-weight:900}
    </style></head><body><nav id="nav"></nav><script>
      const tabs=${tabs};const selected=${selected};const send=name=>window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify({type:'TAB',name}));
      const nav=document.getElementById('nav');nav.innerHTML=tabs.map(t=>'<button type="button" class="'+(t.name===selected?'active':'')+'" data-name="'+t.name+'"><span class="glyph">'+t.icon+'</span><span class="label">'+t.name+'</span></button>').join('');
      nav.addEventListener('click',e=>{const b=e.target.closest('button[data-name]');if(b&&b.dataset.name!==selected)send(b.dataset.name)});
    </script></body></html>`;
  }, [activeTab]);

  return (
    <View style={{ height: 58, backgroundColor: '#FFFFFF' }}>
      <WebView
        source={{ html }}
        originWhitelist={['*']}
        javaScriptEnabled
        scrollEnabled={false}
        showsVerticalScrollIndicator={false}
        onMessage={event => {
          try {
            const message = JSON.parse(event.nativeEvent.data);
            if (message.type === 'TAB' && TABS.some(tab => tab.name === message.name)) onChange?.(message.name);
          } catch (_) {}
        }}
        style={{ flex: 1, backgroundColor: '#FFFFFF' }}
      />
    </View>
  );
}
