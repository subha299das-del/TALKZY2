import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { familyTierTagSvg } from './HtmlFamilyTierTag';

const pack = value => JSON.stringify(value ?? null).replace(/</g, '\\u003c');

export default function HtmlRoomHeader({ room, levelImage, people = [], userCount = 0, tourist = false, onDetails, onLevel, onMicLayout, onShare, onMenu, onUsers }) {
  const html = useMemo(() => {
    const family = room?.family_name || '';
    const familyTag = room?.family_tag || room?.family_short_tag || family;
    const familyTier = room?.family_level || room?.family_current_level || room?.family_tier_level || 'Bronze I';
    const tierMarkup = family ? familyTierTagSvg(familyTier, familyTag) : '';
    const data = pack({ room: { name: room?.room_name || room?.name || 'Room', family, id: room?.room_talkzy_id || '—', dp: room?.room_dp_url || '', level: Number(room?.room_level ?? room?.level ?? 0), levelImage, tourist }, people: people.slice(0, 4).map(p => ({ name: p.display_name || 'U', avatar: p.avatar_url || '' })), userCount });
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent;font-family:Arial,sans-serif;color:#fff}
      .bar{height:76px;padding:8px 11px;display:flex;align-items:center;gap:8px;background:linear-gradient(110deg,rgba(12,26,42,.92),rgba(18,31,51,.82));border-bottom:1px solid rgba(215,183,116,.25)}
      button{border:0;font:inherit;color:inherit;background:none;padding:0;cursor:pointer}.dp{width:48px;height:48px;flex:0 0 48px;border-radius:10px;border:1px solid #d8b66d;padding:2px;background:#17120a;object-fit:cover}
      .fallback{display:flex;align-items:center;justify-content:center;font-size:24px;color:#d8b66d}.identity{min-width:0;flex:1;text-align:left}.name{display:flex;align-items:center;gap:5px;min-width:0;font-size:14px;font-weight:900;white-space:nowrap;overflow:hidden}.room-name{overflow:hidden;text-overflow:ellipsis;min-width:0}.family-tier{display:inline-flex;width:76px;height:17px;flex:0 0 76px;filter:drop-shadow(0 1px 2px rgba(174,255,190,.45))}.family-tier svg{width:100%;height:100%;display:block}.meta{display:flex;align-items:center;gap:7px;margin-top:4px;color:#c4b89f;font-size:10px}.level{width:39px;height:25px;object-fit:contain}
      .actions{display:flex;gap:5px;align-items:center}.act{width:33px;height:33px;border-radius:10px;border:1px solid rgba(214,184,122,.48);background:linear-gradient(145deg,#20334a,#111e30);display:flex;align-items:center;justify-content:center;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),0 2px 5px rgba(0,0,0,.22)}.act svg{width:19px;height:19px;display:block;fill:none;stroke:#e8c982;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.power{border-color:rgba(220,115,112,.58);background:linear-gradient(145deg,#482b35,#251c2b)}.power svg{stroke:#ffaaa0}
      .users{height:24px;margin-top:5px;display:flex;align-items:center;gap:4px;justify-content:flex-end;color:#d8dce5;font-size:10px}.faces{display:flex;align-items:center}.face{width:18px;height:18px;border-radius:50%;border:1px solid #24344a;margin-left:-4px;object-fit:cover;background:#34445b}.face:first-child{margin-left:0}.initial{display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:900}
      .right{display:flex;flex-direction:column;align-items:flex-end;flex:0 0 auto}.tourist{font-size:8px;color:#f2c56b;font-weight:900;margin-top:2px}
    </style></head><body><div class="bar">
      <button id="details" aria-label="Room information"><img class="dp" id="dp"></button>
      <div class="identity"><button id="details2" class="identity"><div class="name"><span class="room-name" id="name"></span><span class="family-tier" id="family-tier">${tierMarkup}</span></div><div class="meta"><span id="rid"></span><img id="level" class="level"></div><div id="tourist" class="tourist"></div></button></div>
      <div class="right"><div class="actions"><button class="act" id="mic" aria-label="Microphone layout"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v4m-3 0h6"/><path d="M4 6v4m-1.5-2h3M20 6v4m-1.5-2h3" opacity=".8"/></svg></button><button class="act" id="share" aria-label="Share room"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.3 10.8 7.4-4.5m-7.4 7 7.4 4.5"/></svg></button><button class="act power" id="menu" aria-label="Room menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v8"/><path d="M7.2 5.8a8 8 0 1 0 9.6 0"/></svg></button></div>
      <button class="users" id="users"><span>👥</span><span class="faces" id="faces"></span><b id="count"></b></button></div>
    </div><script>
      const d=${data};const send=type=>window.ReactNativeWebView?.postMessage(type);
      document.getElementById('name').textContent=d.room.name;document.getElementById('family-tier').style.display=d.room.family?'inline-flex':'none';document.getElementById('rid').textContent='ID: '+d.room.id;
      const dp=document.getElementById('dp');if(d.room.dp){dp.src=d.room.dp}else{dp.replaceWith(Object.assign(document.createElement('div'),{className:'dp fallback',textContent:'♫'}))}
      if(d.room.levelImage && Number(d.room.level ?? 0) > 0){document.getElementById('level').src=d.room.levelImage;}else{document.getElementById('level').style.display='none';}
      document.getElementById('tourist').textContent=d.tourist?'TOURIST VISIT · NOT A MEMBER':'';
      document.getElementById('count').textContent=d.userCount;
      document.getElementById('faces').innerHTML=d.people.map(p=>p.avatar?'<img class="face" src="'+String(p.avatar).replace(/["<>]/g,'')+'">':'<span class="face initial">'+String(p.name).slice(0,1).toUpperCase()+'</span>').join('');
      [['details','ROOM_DETAILS'],['details2','ROOM_DETAILS'],['level','ROOM_LEVEL'],['mic','ROOM_MIC_LAYOUT'],['share','ROOM_SHARE'],['menu','ROOM_MENU'],['users','ROOM_USERS']].forEach(([id,type])=>document.getElementById(id).addEventListener('click',()=>send(type)));
    </script></body></html>`;
  }, [room?.room_name, room?.name, room?.family_name, room?.family_tag, room?.family_short_tag, room?.family_level, room?.family_current_level, room?.family_tier_level, room?.room_talkzy_id, room?.room_dp_url, room?.room_level, room?.level, levelImage, people, userCount, tourist]);

  return <View style={{ height: 76, backgroundColor: 'transparent' }}>
    <WebView source={{ html }} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false} onMessage={event => {
      const type = event.nativeEvent.data;
      if (type === 'ROOM_DETAILS') onDetails?.();
      else if (type === 'ROOM_LEVEL') onLevel?.();
      else if (type === 'ROOM_MIC_LAYOUT') onMicLayout?.();
      else if (type === 'ROOM_SHARE') onShare?.();
      else if (type === 'ROOM_MENU') onMenu?.();
      else if (type === 'ROOM_USERS') onUsers?.();
    }} style={{ flex: 1, backgroundColor: 'transparent' }} />
  </View>;
}
