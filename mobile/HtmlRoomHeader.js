import React, { useMemo } from 'react';
import { View, TouchableOpacity } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { familyTierTagSvg } from './HtmlFamilyTierTag';
import { roomLevelTagSvg, getSafeRoomLevel } from './HtmlRoomLevelTag';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = value => /^(https?:|file:|content:|data:image\/)/i.test(String(value || '')) ? String(value) : '';

export default function HtmlRoomHeader({ room, familyInfo = null, people = [], userCount = 0, tourist = false, onDetails, onLevel, onMicLayout, onShare, onMenu, onUsers }) {
  const html = useMemo(() => {
    // Keep the room record and nested family record together: the API may
    // return the family's name/tag in one object and its current sublevel in the other.
    const roomRecord = room || {};
    const familyRecord = roomRecord.family || familyInfo?.family || familyInfo || roomRecord;
    const firstValue = (...values) => values.find(value => value !== undefined && value !== null && String(value).trim() !== '');
    const normalizeTier = (raw, tier, sub) => {
      const value = String(firstValue(raw, '') || '').trim();
      const combined = value || (tier && sub ? String(tier).trim() + ' ' + String(sub).trim() : '');
      const match = combined.match(/^(Bronze|Silver|Amethyst|Gold|Obsidian)[\s_-]*(I{1,3}|IV|V|[1-5])$/i);
      if (!match) return '';
      const roman = ({'1':'I','2':'II','3':'III','4':'IV','5':'V'})[match[2]] || match[2].toUpperCase();
      const name = ['Bronze','Silver','Amethyst','Gold','Obsidian'].find(item => item.toLowerCase() === match[1].toLowerCase());
      return name + ' ' + roman;
    };
    const family = firstValue(
      familyRecord?.family_name, familyRecord?.name, familyInfo?.family_name,
      roomRecord.family_name, roomRecord.family?.name, roomRecord.family?.family_name, ''
    ) || '';
    const familyTag = firstValue(
      familyRecord?.family_tag, familyRecord?.tag, familyRecord?.family_short_tag,
      familyRecord?.short_tag, familyInfo?.family_tag, familyInfo?.family_short_tag,
      roomRecord.family_tag, roomRecord.family_short_tag,
      roomRecord.family?.family_tag, roomRecord.family?.family_short_tag, ''
    ) || '';
    const familyTier = normalizeTier(
      firstValue(
        familyRecord?.family_level, familyRecord?.family_current_level, familyRecord?.family_tier_level,
        familyRecord?.current_level, familyRecord?.level, familyRecord?.tier_level,
        familyInfo?.family_level, familyInfo?.family_current_level, familyInfo?.family_tier_level,
        roomRecord.family_level, roomRecord.family_current_level, roomRecord.family_tier_level,
        roomRecord.family?.family_level, roomRecord.family?.family_current_level, roomRecord.family?.level
      ),
      firstValue(familyRecord?.tier, familyInfo?.tier, roomRecord.family_tier, roomRecord.family?.tier),
      firstValue(
        familyRecord?.sublevel, familyRecord?.family_sublevel, familyInfo?.sublevel,
        familyInfo?.family_sublevel, roomRecord.family_sublevel, roomRecord.family?.sublevel
      )
    );
    const roleRaw = firstValue(
      familyInfo?.room_owner_family_role, familyInfo?.owner_family_role,
      familyInfo?.family_owner_role, familyInfo?.family_member_role,
      familyInfo?.family_membership_role, familyInfo?.family_role,
      familyInfo?.membership_role, familyInfo?.member_role, familyInfo?.my_family_role,
      familyInfo?.my_role,
      roomRecord.room_owner_family_role, roomRecord.owner_family_role,
      roomRecord.family_owner_role, roomRecord.family_member_role,
      roomRecord.family_membership_role, roomRecord.family_role,
      roomRecord.membership_role, roomRecord.member_role, roomRecord.my_family_role,
      familyRecord?.room_owner_family_role, familyRecord?.owner_family_role,
      familyRecord?.family_owner_role, familyRecord?.family_member_role,
      familyRecord?.family_membership_role, familyRecord?.member_role,
      familyRecord?.my_role, familyRecord?.role
    );
    const familyRole = String(roleRaw || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
    const membershipFlag = firstValue(
      familyInfo?.room_owner_is_family_member, familyInfo?.owner_is_family_member,
      familyInfo?.is_family_member, familyInfo?.family_member,
      roomRecord.room_owner_is_family_member, roomRecord.owner_is_family_member,
      roomRecord.is_family_member, roomRecord.family_member,
      familyRecord?.is_family_member, familyRecord?.family_member
    );
    // Badge eligibility belongs to the ROOM OWNER, not the person viewing
    // the room. A visitor must still see the owner's verified family badge.
    const eligibleFamilyMember = (
      ['owner', 'family_owner', 'admin', 'family_admin', 'member', 'family_member'].includes(familyRole) ||
      membershipFlag === true || String(membershipFlag).toLowerCase() === 'true' ||
      String(membershipFlag) === '1'
    );
    const hasFamily = Boolean(family || familyTag);
    const tierMarkup = hasFamily && eligibleFamilyMember && familyTier
      ? familyTierTagSvg(familyTier, familyTag || family)
      : '';
    const name = room?.room_name || room?.roomName || room?.name || 'Room';
    const roomId = room?.room_talkzy_id || room?.roomTalkzyId || room?.talkzy_id || room?.room_number || '—';
    const roomLevel = getSafeRoomLevel(room?.room_level ?? room?.level ?? 0);
    const levelMarkup = roomLevelTagSvg(roomLevel);
    const dpUrl = safeUrl(room?.room_dp_url || room?.roomDpUrl || room?.room_dp || room?.dp_url || room?.dpUrl || room?.dp || room?.avatar_url);
    const faces = people.slice(0, 4).map(p => p.avatar_url || p.avatarUrl
      ? '<img class="face" src="' + esc(safeUrl(p.avatar_url || p.avatarUrl)) + '" />'
      : '<span class="face initial">' + esc(String(p.display_name || p.name || 'U').slice(0,1).toUpperCase()) + '</span>').join('');
    const safeName = esc(name);
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent;font-family:Arial,sans-serif;color:#fff}
      .bar{height:76px;padding:8px 11px;display:flex;align-items:center;gap:8px;background:linear-gradient(110deg,rgba(12,26,42,.98),rgba(18,31,51,.96));border-bottom:1px solid rgba(215,183,116,.35)}
      button{border:0;font:inherit;color:inherit;background:none;padding:0;cursor:pointer}.dp{width:48px;height:48px;flex:0 0 48px;border-radius:10px;border:1px solid #d8b66d;padding:2px;background:#17120a;object-fit:cover}
      .fallback{display:flex;align-items:center;justify-content:center;font-size:24px;color:#d8b66d}.identity{min-width:0;flex:1;text-align:left;margin-right:109px}
      .name{display:flex;align-items:center;gap:5px;min-width:0;height:19px;overflow:hidden}
      .room-name-window{width:8ch;min-width:8ch;max-width:8ch;overflow:hidden;white-space:nowrap;flex:0 0 8ch}
      .room-name-track{display:flex;width:max-content;white-space:nowrap;will-change:transform}
      .room-name-track.scrolling{animation:roomNameLoop 22s linear infinite}
      .room-name-copy{flex:none;padding-right:24px;font-size:14px;font-weight:900;line-height:18px;color:#fff;white-space:nowrap}
      @keyframes roomNameLoop{from{transform:translateX(0)}to{transform:translateX(-50%)}}
      .family-tier{display:inline-flex;width:76px;height:17px;flex:0 0 76px;filter:drop-shadow(0 1px 2px rgba(174,255,190,.35))}
      .family-tier svg{width:100%;height:100%;display:block}
      .meta{display:flex;align-items:center;gap:7px;margin-top:4px;color:#c4b89f;font-size:10px}
      .room-level-button{width:52px;height:19px;display:flex;align-items:center;justify-content:center;flex:0 0 52px;overflow:hidden}
      .room-level-button svg{width:100%;height:100%;display:block}
      .actions{display:none}.act{width:33px;min-width:33px;flex:0 0 33px;height:33px;border-radius:10px;border:1px solid rgba(214,184,122,.48);background:linear-gradient(145deg,#20334a,#111e30);display:flex;align-items:center;justify-content:center}.act svg{width:19px;height:19px;display:block;fill:none;stroke:#e8c982;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.power{border-color:rgba(220,115,112,.58);background:linear-gradient(145deg,#482b35,#251c2b)}.power svg{stroke:#ffaaa0}
      .users{height:24px;margin-top:5px;display:flex;align-items:center;gap:4px;justify-content:flex-end;color:#d8dce5;font-size:10px}.faces{display:flex;align-items:center}.face{width:18px;height:18px;border-radius:50%;border:1px solid #24344a;margin-left:-4px;object-fit:cover;background:#34445b}.face:first-child{margin-left:0}.initial{display:flex;align-items:center;justify-content:center;font-size:8px;font-weight:900}
      .right{position:absolute;right:11px;bottom:4px;display:flex;flex-direction:column;align-items:flex-end;width:109px;min-width:109px;overflow:visible}.tourist{font-size:8px;color:#f2c56b;font-weight:900;margin-top:2px}
    </style></head><body><div class="bar">
      <button id="details" aria-label="Room information">${dpUrl ? '<img class="dp" src="' + esc(dpUrl) + '" onerror="this.outerHTML=\'<div class=&quot;dp fallback&quot;>♫</div>\'" />' : '<div class="dp fallback">♫</div>'}</button>
      <div class="identity"><div id="details2" class="identity"><div class="name">
        <div class="room-name-window"><div class="room-name-track" id="roomNameTrack"><span class="room-name-copy" id="roomNameCopy">${safeName}</span><span class="room-name-copy" aria-hidden="true">${safeName}</span></div></div>
        ${tierMarkup ? '<span class="family-tier">' + tierMarkup + '</span>' : ''}
      </div><div class="meta"><span>ID: ${esc(roomId)}</span><button id="level" class="room-level-button" aria-label="Room level">${levelMarkup}</button></div><div class="tourist">${tourist ? 'TOURIST VISIT · NOT A MEMBER' : ''}</div></div></div>
      <div class="right"><div class="actions"><button class="act" id="mic" aria-label="Microphone layout"><svg viewBox="0 0 24 24"><path d="m3 10.75 9-7.75 9 7.75"/><path d="M5 10v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10"/><path d="M9 21v-6h6v6"/></svg></button><button class="act" id="share" aria-label="Share room"><svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></svg></button><button class="act power" id="menu" aria-label="Room menu"><svg viewBox="0 0 24 24"><path d="M12 2v10"/><path d="M18.4 6.6a9 9 0 1 1-12.8 0"/></svg></button></div>
      <button class="users" id="users"><span>👥</span><span class="faces">${faces}</span><b>${Number(userCount) || 0}</b></button></div>
    </div><script>
      const send=type=>{if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(type)};
      const track=document.getElementById('roomNameTrack');
      const copy=document.getElementById('roomNameCopy');
      const viewport=document.querySelector('.room-name-window');
      const updateRoomName=()=>{if(track&&copy&&viewport){track.classList.toggle('scrolling',copy.scrollWidth>viewport.clientWidth+1)}};
      updateRoomName();window.addEventListener('resize',updateRoomName);
      [['details','ROOM_DETAILS'],['details2','ROOM_DETAILS'],['level','ROOM_LEVEL'],['mic','ROOM_MIC_LAYOUT'],['share','ROOM_SHARE'],['menu','ROOM_MENU'],['users','ROOM_USERS']].forEach(([id,type])=>{const el=document.getElementById(id);if(el)el.addEventListener('click',()=>send(type))});
    </script></body></html>`;
  }, [room, familyInfo, people, userCount, tourist]);

  const actionButton = (kind, onPress) => (
    <TouchableOpacity activeOpacity={0.72} onPress={onPress} accessibilityRole="button"
      accessibilityLabel={kind === 'layout' ? 'Microphone layout' : kind === 'share' ? 'Share room' : 'Room menu'}
      style={{ width: 33, height: 33, borderRadius: 10, borderWidth: 1,
        borderColor: kind === 'menu' ? 'rgba(220,115,112,.7)' : 'rgba(214,184,122,.65)',
        backgroundColor: kind === 'menu' ? '#482b35' : '#20334a',
        alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={19} height={19} viewBox="0 0 24 24" fill="none"
        stroke={kind === 'menu' ? '#ffaaa0' : '#e8c982'} strokeWidth={1.8}
        strokeLinecap="round" strokeLinejoin="round">
        {kind === 'layout' ? <><Path d="m3 10.75 9-7.75 9 7.75"/><Path d="M5 10v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10"/><Path d="M9 21v-6h6v6"/></>
          : kind === 'share' ? <><Circle cx="18" cy="5" r="3"/><Circle cx="6" cy="12" r="3"/><Circle cx="18" cy="19" r="3"/><Path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></>
          : <><Path d="M12 2v10"/><Path d="M18.4 6.6a9 9 0 1 1-12.8 0"/></>}
      </Svg>
    </TouchableOpacity>
  );

  return <View style={{ height: 76, backgroundColor: 'transparent', position: 'relative' }}>
    <WebView key={[room?.id || room?.room_talkzy_id || room?.room_name || 'room-header', room?.family?.family_id || '', room?.family?.family_level || '', room?.family?.role || ''].join(':')} source={{ html }} originWhitelist={['*']} javaScriptEnabled androidLayerType="software" scrollEnabled={false} onMessage={event => {
      const type = event.nativeEvent.data;
      if (type === 'ROOM_DETAILS') onDetails?.();
      else if (type === 'ROOM_LEVEL') onLevel?.();
      else if (type === 'ROOM_MIC_LAYOUT') onMicLayout?.();
      else if (type === 'ROOM_SHARE') onShare?.();
      else if (type === 'ROOM_MENU') onMenu?.();
      else if (type === 'ROOM_USERS') onUsers?.();
    }} style={{ flex: 1, backgroundColor: 'transparent' }} />
    <View pointerEvents="box-none" style={{ position: 'absolute', top: 8, right: 11, flexDirection: 'row', alignItems: 'center', gap: 5, zIndex: 20, elevation: 20 }}>
      {actionButton('layout', onMicLayout)}
      {actionButton('share', onShare)}
      {actionButton('menu', onMenu)}
    </View>
  </View>;
}
