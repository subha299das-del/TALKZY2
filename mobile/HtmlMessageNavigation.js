import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HtmlMessageNavigation({
  subPage=false, pageTitle='', messageTab='Message',
  showFriendRequestsPage=false, onBack, onTabChange, onClear, onAddFriend
}) {
  const html=useMemo(()=>{
    const data=JSON.stringify({subPage,pageTitle,messageTab,showFriendRequestsPage}).replace(/</g,'\\u003c');
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;font-family:Arial,sans-serif}
      .bar{height:100%;display:flex;align-items:center;padding:0 14px;background:linear-gradient(105deg,#d8fff0 0%,#e5f9ff 52%,#dffff0 100%);color:#171d1b}
      .sub{background:#fff}.back{width:36px;height:42px;border:0;background:transparent;text-align:left;font-size:25px;color:#66756e}
      .title{flex:1;text-align:center;font-size:16px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .spacer{width:36px}.tabs{height:100%;display:flex;align-items:center;flex:1;gap:10px}
      .tab{height:100%;position:relative;border:0;background:transparent;color:#87948e;font-size:15px;font-weight:600;padding:0 0;min-width:78px;text-align:left}
      .tab:first-child{min-width:94px}.tab.active{color:#111715;font-size:20px;font-weight:900}
      .tab.active:after{content:"";position:absolute;left:0;bottom:8px;width:34px;height:3px;border-radius:3px;background:#20d8b2}
      .tab.friend.active:after{width:27px}.clear{height:25px;border:1px solid #d5e5df;border-radius:13px;padding:0 8px;background:#ffffff47;color:#87958f;font-size:10px;margin-right:12px}
      .add{width:29px;height:42px;border:0;background:transparent;color:#66756e;font-size:22px;position:relative}.plus{position:absolute;right:0;top:4px;font-size:12px;color:#101a16;font-weight:900}
      .requestClear{border:0;background:transparent;color:#737d78;font-size:12px;min-width:42px;text-align:right}
    </style></head><body><div id="bar" class="bar"></div><script>
      const d=${data},bar=document.getElementById('bar');
      const send=(type,extra={})=>window.ReactNativeWebView?.postMessage(JSON.stringify({type,...extra}));
      if(d.subPage){bar.className='bar sub';bar.innerHTML='<button class="back" data-action="back" aria-label="Back">‹</button><div class="title">'+String(d.pageTitle||'').replace(/[&<>"]/g,'')+'</div>'+(d.showFriendRequestsPage?'<button class="requestClear" data-action="clear">Clear</button>':'<div class="spacer"></div>');}
      else{bar.innerHTML='<div class="tabs"><button class="tab '+(d.messageTab==='Message'?'active':'')+'" data-tab="Message">Message</button><button class="tab friend '+(d.messageTab==='Friends'?'active':'')+'" data-tab="Friends">Friend</button></div><button class="clear" data-action="clear">◉ &nbsp;Clear</button><button class="add" data-action="add" aria-label="Add friend">♙<span class="plus">＋</span></button>';}
      bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.tab)send('TAB',{name:b.dataset.tab});else if(b.dataset.action==='back')send('BACK');else if(b.dataset.action==='clear')send('CLEAR');else if(b.dataset.action==='add')send('ADD_FRIEND');});
    </script></body></html>`;
  },[subPage,pageTitle,messageTab,showFriendRequestsPage]);
  return <View style={{height:subPage?54:60,backgroundColor:subPage?'#FFFFFF':'#E5FFF4'}}>
    <WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false}
      onMessage={event=>{try{const m=JSON.parse(event.nativeEvent.data);if(m.type==='BACK')onBack?.();if(m.type==='TAB')onTabChange?.(m.name);if(m.type==='CLEAR')onClear?.();if(m.type==='ADD_FRIEND')onAddFriend?.();}catch(_){}}}
      style={{flex:1,backgroundColor:'transparent'}} />
  </View>;
}
