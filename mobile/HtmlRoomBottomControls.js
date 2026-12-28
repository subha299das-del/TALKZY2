import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HtmlRoomBottomControls({
  isOnMic = false, isMicMuted = false, isRoomSpeakerOn = true,
  touristsSendText = true, isRoomTourist = false, height = 54, bottomPadding = 14, onAction
}) {
  const html = useMemo(() => {
    const data = JSON.stringify({isOnMic,isMicMuted,isRoomSpeakerOn,touristsSendText,isRoomTourist,bottomPadding}).replace(/</g,'\\u003c');
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:rgba(4,19,32,.96);font-family:Arial,sans-serif}
      #bar{height:100%;width:100%;display:flex;align-items:center;gap:7px;padding:4px 7px var(--bottom-pad)}
      .left{flex:1;min-width:0;display:flex;align-items:center;justify-content:center;gap:7px}
      button{height:36px;min-width:32px;border-radius:18px;border:1.2px solid #3d9bb8;background:#0b2b43;color:#e5f7ff;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 3px 8px #2cb8df25}
      .chat{flex:1;min-width:0;justify-content:flex-start;padding:0 12px;gap:8px;color:#b9dceb;font-size:11px;white-space:nowrap;overflow:hidden}
      .right{width:148px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:5px}
      .gift{width:36px;height:36px;border-color:#75ddf2;font-size:19px;animation:gift 1.2s ease-in-out infinite alternate}
      .disabled{opacity:.38}
      @keyframes gift{to{transform:rotate(7deg) scale(1.08);box-shadow:0 0 10px #2cb8df66}}
    </style></head><body><main id="bar"></main><script>
      const d=${data};document.documentElement.style.setProperty('--bottom-pad',d.bottomPadding+'px');const root=document.getElementById('bar');
      const button=(type,label,icon,extra='')=>'<button data-action="'+type+'" aria-label="'+label+'" class="'+extra+'">'+icon+'</button>';
      const textDisabled=d.isRoomTourist&&!d.touristsSendText;const chat=d.isOnMic?button('CHAT',textDisabled?'Open room chat (text sending disabled)':'Open room chat','💬',textDisabled?'disabled':''):('<button data-action="CHAT" aria-label="'+(textDisabled?'Text chat disabled for tourists':'Write a room message')+'" class="chat '+(textDisabled?'disabled':'')+'"><span>💬</span><span>'+(textDisabled?'Text chat disabled':'Write a message...')+'</span></button>');
      root.innerHTML='<div class="left">'+chat+(d.isOnMic?button('MUTE',d.isMicMuted?'Unmute microphone':'Mute microphone',d.isMicMuted?'🎙️':'🔇')+button('EMOJI','Mic emoji reactions','😊'):'')+'</div><div class="right">'+button('SPEAKER',d.isRoomSpeakerOn?'Turn speaker off':'Turn speaker on',d.isRoomSpeakerOn?'🔊':'🔇')+button('BELL','Room message options','🔔')+button('TOOLS','Room tools','⊞')+button('GIFT','Send gifts','🎁','gift')+'</div>';
      root.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(b&&window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:'ROOM_BOTTOM_ACTION',action:b.dataset.action}))});
    </script></body></html>`;
  }, [isOnMic,isMicMuted,isRoomSpeakerOn,touristsSendText,isRoomTourist,bottomPadding]);

  return <View style={{width:'100%',height,backgroundColor:'rgba(4,19,32,.96)'}}>
    <WebView source={{html}} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false}
      onMessage={event=>{try{const message=JSON.parse(event.nativeEvent.data);if(message.type==='ROOM_BOTTOM_ACTION')onAction?.(message.action);}catch{}}}
      style={{flex:1,backgroundColor:'transparent'}} />
  </View>;
}
