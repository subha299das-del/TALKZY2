import React, { useMemo } from 'react';
import { View, Image } from 'react-native';
import { WebView } from 'react-native-webview';
import { familyTierTagSvg } from './HtmlFamilyTierTag';

const pack = value => JSON.stringify(value ?? null).replace(/</g, '\\u003c');

export default function HtmlRoomHeader({ room, levelImage, people = [], userCount = 0, tourist = false, onDetails, onLevel, onMicLayout, onShare, onMenu, onUsers }) {
  const html = useMemo(() => {
    const family = room?.family_name || room?.familyName || room?.family?.family_name || room?.family?.name || room?.family_tag || room?.family_short_tag || room?.familyTag || room?.family?.family_tag || '';
    const familyTag = room?.family_tag || room?.family_short_tag || room?.familyTag || room?.family?.family_tag || family;
    const familyTier = room?.family_level || room?.family_current_level || room?.family_tier_level || room?.familyLevel || room?.family?.level || 'Bronze I';
    const tierMarkup = family ? familyTierTagSvg(familyTier, familyTag) : '';
    const resolvedLevelImage = typeof levelImage === 'string' ? levelImage : (Image.resolveAssetSource(levelImage)?.uri || '');
    const data = pack({ room: { name: room?.room_name || room?.roomName || room?.name || 'Room', family, id: room?.room_talkzy_id || room?.roomTalkzyId || room?.talkzy_id || room?.room_number || '—', dp: room?.room_dp_url || room?.roomDpUrl || room?.room_dp || room?.dp_url || room?.dpUrl || room?.dp || room?.avatar_url || '', level: Number(room?.room_level ?? room?.roomLevel ?? room?.level ?? 1), levelImage: resolvedLevelImage, tourist }, people: people.slice(0, 4).map(p => ({ name: p.display_name || p.name || 'U', avatar: p.avatar_url || p.avatarUrl || '' })), userCount });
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
      <div class="right"><div class="actions"><button class="act" id="mic" aria-label="Microphone layout"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10.75 9-7.75 9 7.75"/><path d="M5 10v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10"/><path d="M9 21v-6h6v6"/></svg></button><button class="act" id="share" aria-label="Share room"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></svg></button><button class="act power" id="menu" aria-label="Room menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/></svg></button></div>
      <button class="users" id="users"><span>👥</span><span class="faces" id="faces"></span><b id="count"></b></button></div>
    </div><script>
      const d=${data};const send=type=>window.ReactNativeWebView?.postMessage(type);
      document.getElementById('name').textContent=d.room.name;document.getElementById('family-tier').style.display=d.room.family?'inline-flex':'none';document.getElementById('rid').textContent='ID: '+d.room.id;
      const dp=document.getElementById('dp');const showDpFallback=()=>{if(!dp.isConnected)return;const fallback=document.createElement('div');fallback.className='dp fallback';fallback.textContent='♫';dp.replaceWith(fallback)};if(d.room.dp){dp.onerror=showDpFallback;dp.src=d.room.dp}else{showDpFallback()}
      if(d.room.levelImage){document.getElementById('level').src=d.room.levelImage;}else{document.getElementById('level').style.display='none';}
      document.getElementById('tourist').textContent=d.tourist?'TOURIST VISIT · NOT A MEMBER':'';
      document.getElementById('count').textContent=d.userCount;
      document.getElementById('faces').innerHTML=d.people.map(p=>p.avatar?'<img class="face" src="'+String(p.avatar).replace(/["<>]/g,'')+'">':'<span class="face initial">'+String(p.name).slice(0,1).toUpperCase()+'</span>').join('');
      [['details','ROOM_DETAILS'],['details2','ROOM_DETAILS'],['level','ROOM_LEVEL'],['mic','ROOM_MIC_LAYOUT'],['share','ROOM_SHARE'],['menu','ROOM_MENU'],['users','ROOM_USERS']].forEach(([id,type])=>document.getElementById(id).addEventListener('click',()=>send(type)));
    </script></body></html>`;
  }, [room?.room_name, room?.roomName, room?.name, room?.family_name, room?.familyName, room?.family_tag, room?.family_short_tag, room?.familyTag, room?.family_level, room?.family_current_level, room?.family_tier_level, room?.familyLevel, room?.family, room?.room_talkzy_id, room?.roomTalkzyId, room?.talkzy_id, room?.room_number, room?.room_dp_url, room?.roomDpUrl, room?.room_dp, room?.dp_url, room?.dpUrl, room?.dp, room?.avatar_url, room?.room_level, room?.roomLevel, room?.level, levelImage, people, userCount, tourist]);

  return <View style={{ height: 76, backgroundColor: 'transparent' }}>
    <WebView source={{ html }} originWhitelist={['*']} javaScriptEnabled androidLayerType="software" scrollEnabled={false} onMessage={event => {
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
