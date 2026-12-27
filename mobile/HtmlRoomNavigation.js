import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const TABS = ['Mine', 'Popular', 'Discover', 'Events'];

export default function HtmlRoomNavigation({ activeTab = 'Mine', onChange, onSearch }) {
  const html = useMemo(() => {
    const selected = JSON.stringify(activeTab);
    const tabs = JSON.stringify(TABS);
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#E4F8F2;font-family:Arial,sans-serif}
      nav{height:43px;display:flex;align-items:stretch;padding:1px 4px 4px;border-bottom:1px solid #E7E9EC}
      button{position:relative;flex:1;min-width:0;border:0;background:transparent;color:#8D969F;font-size:11px;font-weight:650;padding:0 1px}
      button.active{color:#20252B;font-size:13px;font-weight:900}
      button.active:after{content:"";position:absolute;left:calc(50% - 10px);bottom:0;width:20px;height:2px;border-radius:2px;background:#20B99A}
      .search{flex:0 0 38px;font-size:20px;color:#7D8790}
    </style></head><body><nav id="nav"></nav><script>
      const tabs=${tabs},selected=${selected},nav=document.getElementById('nav');
      nav.innerHTML=tabs.map(t=>'<button type="button" data-tab="'+t+'" class="'+(t===selected?'active':'')+'">'+t+'</button>').join('')+'<button class="search" type="button" data-search aria-label="Search">⌕</button>';
      nav.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const message=b.hasAttribute('data-search')?{type:'ROOM_SEARCH'}:{type:'ROOM_TAB',name:b.dataset.tab};window.ReactNativeWebView?.postMessage(JSON.stringify(message));});
    </script></body></html>`;
  }, [activeTab]);

  return <View style={{ height: 43, backgroundColor: '#E4F8F2' }}>
    <WebView source={{ html }} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false}
      showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}
      onMessage={event => { try { const m=JSON.parse(event.nativeEvent.data); if(m.type==='ROOM_TAB'&&TABS.includes(m.name)) onChange?.(m.name); if(m.type==='ROOM_SEARCH') onSearch?.(); } catch(_){} }}
      style={{ flex:1, backgroundColor:'#E4F8F2' }} />
  </View>;
}
