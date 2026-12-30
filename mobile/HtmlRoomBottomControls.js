import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HtmlRoomBottomControls({
  isOnMic = false,
  isMicMuted = false,
  isRoomSpeakerOn = true,
  touristsSendText = true,
  isRoomTourist = false,
  height = 54,
  bottomPadding = 14,
  onAction
}) {
  const html = useMemo(() => {
    const d = {
      isOnMic,
      isMicMuted,
      isRoomSpeakerOn,
      touristsSendText,
      isRoomTourist,
      bottomPadding
    };
    const data = JSON.stringify(d).replace(/</g, '\\u003c');

    return `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>
*{box-sizing:border-box}
html,body{
  margin:0;width:100%;height:100%;overflow:hidden;
  background:rgba(4,19,32,.96);
  font-family:Arial,sans-serif;
}
#bar{
  width:100%;height:100%;
  display:grid;
  grid-template-columns:repeat(7,minmax(0,1fr));
  align-items:center;gap:2px;
  padding:0 5px var(--bottom-pad);
  background:linear-gradient(180deg,#1a2d40,#0b1724);
  border-top:1px solid #8b7046;
}
button{
  appearance:none;-webkit-appearance:none;
  min-width:0;width:100%;height:39px;
  display:flex;align-items:center;justify-content:center;
  padding:0;border:0;background:transparent;
  cursor:pointer;touch-action:manipulation;
}
.tile{
  width:39px;height:39px;flex:0 0 39px;
  display:flex;align-items:center;justify-content:center;
  border:1px solid #94764b;border-radius:12px;
  background:linear-gradient(145deg,#40576b,#101d2a 72%);
  box-shadow:inset 0 2px 4px #ffffff24,inset 0 -4px 6px #0008,0 3px 7px #0007;
}
svg{width:28px;height:28px;overflow:visible}
.chat{grid-column:1}
.mic{grid-column:2}
.emoji{grid-column:3}
.speaker{grid-column:4}
.bell{grid-column:5}
.tools{grid-column:6}
.gift{grid-column:7}
.mic .tile{background:linear-gradient(145deg,#80602e,#241b12);border-color:#d7b36e}
.mic-cross,.mic-cross-highlight{opacity:0;transition:opacity .18s ease}
#bar[data-muted="true"] .mic-cross{opacity:1}
#bar[data-muted="true"] .mic-cross-highlight{opacity:.8}
#bar[data-muted="true"] .mic .tile{border-color:#d95b58;background:linear-gradient(145deg,#663535,#21151a)}
.speaker-cross{opacity:0;transition:opacity .18s ease}
.speaker-waves{opacity:1;transition:opacity .18s ease}
#bar[data-speaker="off"] .speaker-cross{opacity:1}
#bar[data-speaker="off"] .speaker-waves{opacity:0}
#bar[data-speaker="off"] .speaker .tile{border-color:#d95b58;background:linear-gradient(145deg,#663535,#21151a)}
.gift .tile{background:linear-gradient(145deg,#80602e,#241b12);border-color:#d7b36e}
.chatbar{
  display:none;grid-column:1/4;
  height:39px;border:1px solid #c19a56;border-radius:24px;
  background:linear-gradient(145deg,#344b60,#101d2b);
  box-shadow:inset 0 2px 4px #ffffff20,inset 0 -3px 5px #0007,0 3px 7px #0007;
}
.chatbar svg{width:25px;height:25px}
#bar[data-state="off"]{
  grid-template-columns:repeat(6,minmax(0,1fr));
}
#bar[data-state="off"] .chat,
#bar[data-state="off"] .mic,
#bar[data-state="off"] .emoji{display:none}
#bar[data-state="off"] .chatbar{display:flex;grid-column:1/3}
#bar[data-state="off"] .speaker{grid-column:3}
#bar[data-state="off"] .bell{grid-column:4}
#bar[data-state="off"] .tools{grid-column:5}
#bar[data-state="off"] .gift{grid-column:6}
.disabled{opacity:.38}
</style>
</head>
<body>
<main id="bar" style="--bottom-pad:${d.bottomPadding}px"
  data-state="${d.isOnMic ? 'on' : 'off'}"
  data-muted="${d.isMicMuted ? 'true' : 'false'}"
  data-speaker="${d.isRoomSpeakerOn ? 'on' : 'off'}">

  <button class="chat" data-action="CHAT"
    aria-label="${d.isRoomTourist && !d.touristsSendText ? 'Open room chat; text sending disabled' : 'Open room chat'}"
    ${d.isRoomTourist && !d.touristsSendText ? 'disabled' : ''}>
    <span class="tile">
      <svg viewBox="0 0 40 40">
        <defs><linearGradient id="chatMetal" x2="0" y2="1">
          <stop stop-color="#fff"/><stop offset=".5" stop-color="#c6e4f0"/><stop offset="1" stop-color="#62889d"/>
        </linearGradient></defs>
        <path d="M6 9Q6 5 10 5H30Q34 5 34 9V24Q34 28 30 28H17L8 34V28Q6 27 6 24Z" fill="url(#chatMetal)" stroke="#effaff"/>
        <path d="M12 14H28M12 20H25" stroke="#466b80" stroke-width="2.2" stroke-linecap="round"/>
      </svg>
    </span>
  </button>

  <button class="chatbar" data-action="CHAT"
    aria-label="${d.isRoomTourist && !d.touristsSendText ? 'Open room chat; text sending disabled' : 'Open room chat'}"
    ${d.isRoomTourist && !d.touristsSendText ? 'disabled' : ''}>
    <svg viewBox="0 0 24 24" fill="none" stroke="#e8c77e" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M4 5.5H20V17H9L4 20Z"/><path d="M8 10H16M8 13.5H14"/>
    </svg>
  </button>

  <button class="mic" data-action="MUTE"
    aria-label="${d.isMicMuted ? 'Unmute microphone' : 'Mute microphone'}"
    aria-pressed="${d.isMicMuted ? 'true' : 'false'}">
    <span class="tile">
      <svg viewBox="0 0 40 40">
        <defs><linearGradient id="micMetal" x2="1" y2="1">
          <stop stop-color="#fff0c3"/><stop offset=".45" stop-color="#e4bb69"/><stop offset="1" stop-color="#80551f"/>
        </linearGradient></defs>
        <rect x="14" y="4" width="12" height="22" rx="6" fill="url(#micMetal)" stroke="#fff0c2"/>
        <path d="M11 18V20Q11 30 20 30Q29 30 29 20V18M20 30V35M15 35H25" fill="none" stroke="#f5d28b" stroke-width="2.3" stroke-linecap="round"/>
        <path d="M17 8V20" stroke="#fff" opacity=".65" stroke-width="1.5"/>
        <path class="mic-cross" d="M7 7L33 33" fill="none" stroke="#ff4545" stroke-width="4" stroke-linecap="round"/>
        <path class="mic-cross-highlight" d="M7 7L33 33" fill="none" stroke="#fff0ed" stroke-width="1.2" stroke-linecap="round"/>
      </svg>
    </span>
  </button>

  <button class="emoji" data-action="EMOJI" aria-label="Mic emoji reactions">
    <span class="tile">
      <svg viewBox="0 0 40 40">
        <defs><radialGradient id="emojiGold" cx="35%" cy="25%">
          <stop stop-color="#fff8ce"/><stop offset=".55" stop-color="#edc66c"/><stop offset="1" stop-color="#9a682a"/>
        </radialGradient></defs>
        <circle cx="20" cy="20" r="15" fill="url(#emojiGold)" stroke="#fff0b5"/>
        <ellipse cx="15" cy="16" rx="1.8" ry="2.5" fill="#59401e"/>
        <ellipse cx="25" cy="16" rx="1.8" ry="2.5" fill="#59401e"/>
        <path d="M13 23Q20 32 27 23" fill="none" stroke="#70451e" stroke-width="2" stroke-linecap="round"/>
      </svg>
    </span>
  </button>

  <button class="speaker" data-action="SPEAKER"
    aria-label="${d.isRoomSpeakerOn ? 'Turn speaker off' : 'Turn speaker on'}"
    aria-pressed="${d.isRoomSpeakerOn ? 'false' : 'true'}">
    <span class="tile">
      <svg viewBox="0 0 40 40">
        <defs><linearGradient id="speakerMetal" x2="1" y2="1">
          <stop stop-color="#f7fcff"/><stop offset=".5" stop-color="#a5c6d7"/><stop offset="1" stop-color="#426579"/>
        </linearGradient></defs>
        <path d="M5 16H12L24 7V33L12 24H5Z" fill="url(#speakerMetal)" stroke="#f3fbff"/>
        <g class="speaker-waves">
          <path d="M27 14Q34 20 27 26M29 9Q40 20 29 31" fill="none" stroke="#e9cf91" stroke-width="2.3" stroke-linecap="round"/>
        </g>
        <path class="speaker-cross" d="M26 14L36 26M36 14L26 26" fill="none" stroke="#ff4545" stroke-width="3.2" stroke-linecap="round"/>
      </svg>
    </span>
  </button>

  <button class="bell" data-action="BELL" aria-label="Room message options">
    <span class="tile">
      <svg viewBox="0 0 40 40">
        <defs><linearGradient id="bellMetal" x2="1" y2="1">
          <stop stop-color="#fff5cf"/><stop offset=".45" stop-color="#dfbd71"/><stop offset="1" stop-color="#88602b"/>
        </linearGradient></defs>
        <path d="M11 27Q14 22 14 16Q14 8 20 8Q26 8 26 16Q26 22 29 27Z" fill="url(#bellMetal)" stroke="#fff0bd"/>
        <path d="M8 29H32M17 32Q20 36 23 32" fill="none" stroke="#f7d994" stroke-width="2.2" stroke-linecap="round"/>
      </svg>
    </span>
  </button>

  <button class="tools" data-action="TOOLS" aria-label="Room tools">
    <span class="tile">
      <svg viewBox="0 0 40 40">
        <defs><linearGradient id="toolsMetal" x2="1" y2="1">
          <stop stop-color="#fff"/><stop offset=".5" stop-color="#c0d2de"/><stop offset="1" stop-color="#637d91"/>
        </linearGradient></defs>
        <g fill="url(#toolsMetal)" stroke="#f0f8ff">
          <rect x="5" y="5" width="13" height="13" rx="3"/>
          <rect x="22" y="5" width="13" height="13" rx="3"/>
          <rect x="5" y="22" width="13" height="13" rx="3"/>
          <rect x="22" y="22" width="13" height="13" rx="3"/>
        </g>
      </svg>
    </span>
  </button>

  <button class="gift" data-action="GIFT" aria-label="Send gifts">
    <span class="tile">
      <svg viewBox="0 0 40 40">
        <path d="M5 13H35V33H5Z" fill="#d6a64d" stroke="#ffe3a0" stroke-width="1.3"/>
        <path d="M5 13L10 6H30L35 13Z" fill="#f0c878" stroke="#fff0c5"/>
        <path d="M20 13V33M5 19H35" stroke="#81541d" stroke-width="2"/>
        <path d="M20 13C9 13 9 3 14 4Q19 4 20 13C31 13 31 3 26 4Q21 4 20 13" fill="#f8d88d" stroke="#fff0c5" stroke-width="1.2"/>
      </svg>
    </span>
  </button>
</main>

<script>
(function(){
  const d = ${data};
  const bar = document.getElementById('bar');
  if (!bar) return;

  bar.addEventListener('click', function(event){
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled) return;

    const action = button.getAttribute('data-action');
    if (window.ReactNativeWebView) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type:'ROOM_BOTTOM_ACTION',
        action:action
      }));
    }
  });
})();
</script>
</body>
</html>`;
  }, [isOnMic, isMicMuted, isRoomSpeakerOn, touristsSendText, isRoomTourist, bottomPadding]);

  return (
    <View style={{ width: '100%', height, backgroundColor: 'rgba(4,19,32,.96)' }}>
      <WebView
        source={{ html }}
        originWhitelist={['*']}
        javaScriptEnabled
        androidLayerType="software"
        scrollEnabled={false}
        onMessage={event => {
          try {
            const message = JSON.parse(event.nativeEvent.data);
            if (message.type === 'ROOM_BOTTOM_ACTION') {
              onAction?.(message.action);
            }
          } catch {}
        }}
        style={{ flex: 1, backgroundColor: 'transparent' }}
      />
    </View>
  );
}
