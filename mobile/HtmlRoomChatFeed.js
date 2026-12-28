import React, { useMemo, useRef } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const pack = value => JSON.stringify(value ?? null).replace(/</g, '\\u003c');
const roomFeedScrollState = new Map();

export default function HtmlRoomChatFeed({ roomId, messages = [], giftActivities = [], textColor = '#EAF2F8' }) {
  const webViewRef = useRef(null);
  const html = useMemo(() => {
    const payload = pack({
      messages: messages.slice(-100).map(message => ({
        id: message.id,
        system: !!message.system,
        entryType: message.entryType || '',
        sender: typeof message.sender === 'object' ? message.sender?.display_name : message.sender,
        text: message.text || message.message_text || '',
        image: message.image_url || ''
      })),
      gifts: giftActivities.map(activity => ({
        id: activity.id,
        sender: activity.sender_name || 'TALKZY User',
        senderAvatar: activity.sender_avatar_url || '',
        recipient: activity.recipient_name || 'TALKZY User',
        recipientAvatar: activity.recipient_avatar_url || '',
        gift: activity.gift_name || 'Gift',
        quantity: Number(activity.quantity || 1)
      })),
      textColor
    });
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent;font-family:Arial,sans-serif;color:#eaf2f8}
      #feed{height:100%;overflow-y:auto;overscroll-behavior:contain;padding:2px 0 6px;scrollbar-width:none}#feed::-webkit-scrollbar{display:none}
      .msg{width:100%;margin:0 0 7px;padding:1px 0;overflow-wrap:anywhere}.sender{font-size:11px;font-weight:900;color:#79d7ef;margin-bottom:3px}.body{font-size:11px;line-height:15px;color:var(--text);white-space:pre-wrap}.photo{width:150px;height:90px;object-fit:cover;border-radius:8px;display:block}
      .gift{display:flex;align-items:flex-start;width:100%;gap:8px;margin:0 0 8px;padding:2px 0}.avatar{width:34px;height:34px;flex:0 0 34px;border-radius:50%;object-fit:cover;background:#27384a}.placeholder{display:flex;align-items:center;justify-content:center;color:#fff;font-size:14px;font-weight:900}.details{min-width:0;flex:1}.gname{font-size:11px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text)}.to{display:flex;align-items:center;flex-wrap:wrap;gap:3px;margin-top:3px;font-size:11px;color:var(--text)}.recipient{width:18px;height:18px;border-radius:50%;object-fit:cover}.gifticon{font-size:21px;margin:0 2px}.qty{font-size:11px;font-weight:800;color:var(--text)}
    </style></head><body><main id="feed"></main><script>
      const d=${payload};const feed=document.getElementById('feed');document.documentElement.style.setProperty('--text',d.textColor);
      const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const safeUrl=s=>{const u=String(s||'');return u.startsWith('https://')?esc(u):''};
      const gifts={Rose:'🌹',Heart:'❤️',Diamond:'💎',Cake:'🎂',Guitar:'🎸',Crown:'👑',Car:'🚗','Gift Box':'🎁'};
      const parts=[];
      d.messages.forEach(m=>{const hasSender=Boolean(m.sender)&&!m.entryType;parts.push('<article class="msg">'+(hasSender?'<div class="sender">'+esc(m.sender)+'</div>':'')+(m.image?'<img class="photo" src="'+safeUrl(m.image)+'" alt="">':'<div class="body">'+esc(m.text)+'</div>')+'</article>')});
      d.gifts.forEach(g=>{const avatar=g.senderAvatar?'<img class="avatar" src="'+safeUrl(g.senderAvatar)+'" alt="">':'<span class="avatar placeholder">👤</span>';const recipient=g.recipientAvatar?'<img class="recipient" src="'+safeUrl(g.recipientAvatar)+'" alt="">':'';parts.push('<article class="gift">'+avatar+'<div class="details"><div class="gname">'+esc(g.sender)+'</div><div class="to">to '+esc(g.recipient)+' '+recipient+'<span class="gifticon">'+(gifts[g.gift]||'🎁')+'</span><span class="qty">×'+Number(g.quantity||1).toLocaleString('en-IN')+'</span></div></div></article>')});
      feed.innerHTML=parts.join('');
    </script></body></html>`;
  }, [messages, giftActivities, textColor]);

  return <View style={{ flex: 1, minHeight: 0, backgroundColor: 'transparent' }}>
    <WebView ref={webViewRef} source={{ html }} originWhitelist={['https://*']} javaScriptEnabled scrollEnabled
      showsVerticalScrollIndicator={false} overScrollMode="never" scrollEventThrottle={100}
      onScroll={event => {
        const native = event.nativeEvent || {};
        const y = Number(native.contentOffset?.y || 0);
        const height = Number(native.contentSize?.height || 0);
        const viewport = Number(native.layoutMeasurement?.height || 0);
        roomFeedScrollState.set(String(roomId || 'default'), { y, nearBottom: height - (y + viewport) < 120 });
      }}
      onLoadEnd={() => {
        const saved = roomFeedScrollState.get(String(roomId || 'default'));
        const restore = !saved || saved.nearBottom
          ? 'document.getElementById("feed").scrollTop=document.getElementById("feed").scrollHeight;'
          : 'document.getElementById("feed").scrollTop=' + Math.max(0, Number(saved.y) || 0) + ';';
        webViewRef.current?.injectJavaScript('requestAnimationFrame(()=>requestAnimationFrame(()=>{' + restore + '}));true;');
      }}
      style={{ flex: 1, backgroundColor: 'transparent' }} />
  </View>;
}
