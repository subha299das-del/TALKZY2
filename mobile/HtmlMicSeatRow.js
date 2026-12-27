import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const safe = value => String(value ?? '').replace(/</g, '\\u003c');
const json = value => JSON.stringify(value ?? null).replace(/</g, '\\u003c');

export default function HtmlMicSeatRow({
  seats = [], occupied = [], controls = [], myUserId, myDisplayName = 'You',
  micCount = 8, compact = false, game = null, reactions = [], onSeatPress
}) {
  const html = useMemo(() => {
    const data = json({
      seats: seats.map(seat => {
        const user = occupied.find(item => Number(item.seat_number) === Number(seat));
        const control = controls.find(item => Number(item.seat_number) === Number(seat)) || {};
        const mine = !!user && user.user_id === myUserId;
        const reaction = user ? reactions.filter(item => item.userId === user.user_id).slice(-1)[0] : null;
        return {
          seat, occupied: !!user, mine,
          name: user ? (mine ? myDisplayName : (user.display_name || 'User')) : String(seat),
          avatar: user?.avatar_url || '',
          muted: !!user?.is_muted,
          closed: !!control.seat_closed,
          micClosed: !!control.mic_closed,
          reaction: reaction?.emoji || ''
        };
      }),
      size: compact ? 22 : (micCount >= 17 ? 52 : micCount >= 14 ? 56 : 58),
      game: game ? { seat: game.seat, value: game.value, kind: game.kind, phase: game.phase } : null
    });
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent;font-family:Arial,sans-serif;color:#f3f5fb}
      #row{height:100%;width:100%;display:flex;align-items:stretch;justify-content:center}
      .seat{height:100%;min-width:0;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:2px 1px 0;border:0;background:transparent;color:inherit;position:relative;overflow:hidden}
      .avatar{width:var(--size);height:var(--size);border-radius:50%;background:rgba(255,255,255,.4);box-shadow:0 2px 6px #d8b66d30;display:grid;place-items:center;position:relative;overflow:hidden;flex:none}
      .avatar img{width:100%;height:100%;object-fit:cover;border-radius:50%}
      .emptyMic{font-size:calc(var(--size)*.47);color:#ffffff78;line-height:1}
      .name{width:100%;font-size:11px;line-height:14px;margin-top:5px;text-align:center;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#f2f3f9}
      .mine .name{color:#f2d28a}.compact .name{font-size:7px;line-height:9px;margin-top:0}
      .muted{position:absolute;right:1px;bottom:1px;width:16px;height:16px;border-radius:50%;background:#222;display:grid;place-items:center;font-size:10px;color:#fff}
      .closed{position:absolute;inset:0;background:#0f081bc9;display:grid;place-items:center}
      .lock{width:24px;height:19px;border:2px solid #d8b66d;border-radius:4px;position:relative;transform:rotate(-8deg)}
      .lock:after{content:'';position:absolute;width:30px;height:3px;background:#ff6685;left:-5px;top:7px;transform:rotate(42deg)}
      .micClosed{position:absolute;right:1px;bottom:1px;width:19px;height:19px;border-radius:50%;background:#211a10;border:1px solid #d8b66d;display:grid;place-items:center;color:#e8c982;font-size:13px}
      .game{position:absolute;inset:0;background:#0a0c14e8;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:50%;font-size:20px;font-weight:900;color:#fff}
      .game small{font-size:7px;color:#ffd66b;margin-top:1px}
      .reaction{position:absolute;top:0;left:50%;transform:translateX(-50%);font-size:34px;animation:float 1.8s ease-out infinite;z-index:5;pointer-events:none}
      @keyframes float{0%{opacity:0;transform:translate(-50%,10px) scale(.7)}15%{opacity:1}80%{opacity:1;transform:translate(-50%,-22px) scale(1)}100%{opacity:0;transform:translate(-50%,-32px) scale(.9)}}
    </style></head><body><main id="row"></main><script>
      const d=${data};document.documentElement.style.setProperty('--size',d.size+'px');const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const root=document.getElementById('row');root.innerHTML=d.seats.map(s=>{const playing=d.game&&Number(d.game.seat)===Number(s.seat);return '<button class="seat '+(s.mine?'mine ':'')+(d.size===22?'compact':'')+'" data-seat="'+Number(s.seat)+'"><div class="avatar">'+(s.occupied&&s.avatar?'<img src="'+esc(s.avatar)+'" alt="">':s.occupied?'<span class="emptyMic">●</span>':'<span class="emptyMic">♩</span>')+(playing?'<div class="game">'+esc(d.game.value)+'<small>'+(d.game.phase==='spinning'?'SPINNING':d.game.kind==='Lucky Number'?'LUCKY':'DICE')+'</small></div>':'')+(s.muted?'<span class="muted">◖</span>':'')+(s.closed?'<div class="closed"><i class="lock"></i></div>':'')+(s.micClosed&&!s.closed?'<span class="micClosed">×</span>':'')+'</div><div class="name">'+esc(s.name)+'</div>'+(s.reaction?'<div class="reaction">'+esc(s.reaction)+'</div>':'')+'</button>'}).join('');
      root.addEventListener('click',e=>{const b=e.target.closest('button[data-seat]');if(b&&window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type:'MIC_SEAT_TAP',seat:Number(b.dataset.seat)}))});
    </script></body></html>`;
  }, [seats, occupied, controls, myUserId, myDisplayName, micCount, compact, game, reactions]);

  return <View style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}>
    <WebView source={{ html }} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false}
      onMessage={event => { try { const message = JSON.parse(event.nativeEvent.data); if (message.type === 'MIC_SEAT_TAP') onSeatPress?.(message.seat); } catch {} }}
      style={{ flex: 1, backgroundColor: 'transparent' }} />
  </View>;
}
