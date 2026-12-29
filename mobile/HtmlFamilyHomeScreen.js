import React, { useMemo } from 'react';
import { View, Image } from 'react-native';
import Svg, { Defs, ClipPath, Polygon, Image as SvgImage } from 'react-native-svg';
import { WebView } from 'react-native-webview';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeImage = value => {
  const s = String(value || '');
  return /^(https?:|file:|content:|data:image\/)/i.test(s) ? s : '';
};
const money = value => Number(value || 0).toLocaleString('en-IN');

export default function HtmlFamilyHomeScreen({
  mode = 'home', family = {}, profile = {}, families = [], rooms = [],
  familyLevel = 'Bronze', currentLevel = 'Bronze I', familyFlag = '', familyFlagImage = null, familyDpImage = '',
  totalExp = 0, expGained = 0, expNeeded = null, expProgress = 0,
  memberCount = 0, memberLimit = 300, permission = 'none', search = '', management = false, permissionRequests = [],
  richRank = {}, giftRanks = {},
  onMembers, onChat, onLevel, onAnnouncement, onRank, onRoom, onFamilyDetail,
  onJoin, onRequestPermission, onSearch, onReviewPermission, height = 700
}) {
  const payload = useMemo(() => ({
    mode, family: {
      name: family.name || 'TALKZY Family', tag: String(family.tag || '').replace(/^#/, ''),
      id: family.family_id || '—', role: family.role || 'member',
      dp: safeImage(family.dp_url), flag: safeImage(familyFlag), announcement: family.announcement || '',
      country: family.owner_country || 'Country unavailable'
    },
    profile: { name: profile.display_name || 'Your profile', id: profile.talkzy_id || '—', avatar: safeImage(profile.avatar_url), country: profile.country || '—' },
    families: (families || []).map(f => ({
      name: f.name || 'TALKZY Family', tag: String(f.tag || '').replace(/^#/, ''),
      id: f.family_id, dp: safeImage(f.dp_url), members: Number(f.member_count || 0),
      country: f.owner_country || 'Country unavailable', announcement: f.announcement || '',
      pending: !!f.join_request_pending, level: f.current_level || f.level_name || f.level || 'Bronze I'
    })),
    rooms: (rooms || []).map(r => ({
      name: r.room_name || 'TALKZY Room', dp: safeImage(r.room_dp_url),
      country: r.country_name || '', locked: r.room_type === 'locked',
      family: r.family_name || '', users: Number(r.active_users ?? r.people_count ?? 0),
      description: r.description || 'welcome'
    })),
    familyLevel, currentLevel, familyFlag: safeImage(familyFlag),
    totalExp: money(totalExp), expGained: money(expGained),
    expNeeded: expNeeded == null ? '—' : money(expNeeded),
    expProgress: Math.max(0, Math.min(1, Number(expProgress || 0))) * 100,
    ranks: {
      Rich: ((richRank.members || [])[0] || null) ? {name:(richRank.members||[])[0].display_name||'TALKZY User',avatar:safeImage((richRank.members||[])[0].avatar_url),coins:money((richRank.members||[])[0].total_coins),hasActivity:Number((richRank.members||[])[0].total_coins||0)>0} : null,
      Honour: ((giftRanks.honor?.members || [])[0] || null) ? {name:(giftRanks.honor.members||[])[0].display_name||'TALKZY User',avatar:safeImage((giftRanks.honor.members||[])[0].avatar_url),coins:money((giftRanks.honor.members||[])[0].total_coins),hasActivity:Number((giftRanks.honor.members||[])[0].total_coins||0)>0} : null,
      Charm: ((giftRanks.charm?.members || [])[0] || null) ? {name:(giftRanks.charm.members||[])[0].display_name||'TALKZY User',avatar:safeImage((giftRanks.charm.members||[])[0].avatar_url),coins:money((giftRanks.charm.members||[])[0].total_coins),hasActivity:Number((giftRanks.charm.members||[])[0].total_coins||0)>0} : null
    },
    memberCount, memberLimit, permission, search, management, permissionRequests: (permissionRequests || []).map(r => ({id:r.id,name:r.display_name||r.email||'TALKZY User',talkzyId:r.talkzy_id||'—'}))
  }), [mode, family, profile, families, rooms, familyLevel, currentLevel, familyFlag, totalExp, expGained, expNeeded, expProgress, memberCount, memberLimit, permission, search, management, permissionRequests, richRank, giftRanks]);

  const html = useMemo(() => {
    const data = JSON.stringify(payload).replace(/</g, '\\u003c');
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
    *{box-sizing:border-box}html,body{margin:0;width:100%;min-height:100%;background:#fff;font-family:Arial,sans-serif;color:#252333}
    body{padding:14px 14px 28px}.card{border-radius:16px;margin-bottom:13px;overflow:hidden}
    .hero{display:flex;align-items:center;gap:13px;padding:15px;background:linear-gradient(135deg,#142b25,#101b2d);color:#fff;min-height:184px}
    .crest{width:140px;height:158px;flex:none;position:relative;display:flex;align-items:center;justify-content:center;background:transparent;overflow:visible}
    .crest .family-flag{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;display:block}
    .crest .family-dp{position:absolute;left:50%;top:29%;width:45%;height:45%;transform:translateX(-50%);object-fit:cover;clip-path:polygon(50% 0,95% 22%,91% 75%,50% 100%,9% 75%,5% 22%);border:2px solid #f3d88b;background:#173c2b}
    .crest .crown{position:absolute;top:4px;color:#f5d98d;font-size:15px;text-shadow:0 1px 5px #000;z-index:2}
    .family-name{font-size:19px;font-weight:900;line-height:1.2;overflow-wrap:anywhere}
     .tag{display:block;width:50%;height:13px;margin:3px auto 0;filter:drop-shadow(0 1px 2px rgba(174,255,190,.6))}.tag svg{display:block;width:100%;height:100%}
    .meta{font-size:11px;color:#e2e8e4;margin-top:8px;line-height:1.55}
    .announcement{width:100%;padding:13px 14px;background:#f4f4f7;text-align:left;color:#676474;font-size:12px;line-height:1.4;border:0}
    .profile{display:flex;align-items:center;gap:11px;padding:10px 2px 14px;border-bottom:1px solid #ecebf0;margin-bottom:14px}
    .avatar{width:52px;height:52px;border-radius:50%;object-fit:cover;background:#ece8f5;flex:none}
    .pname{font-weight:900;font-size:14px}.pid{font-size:10px;color:#888;margin-top:4px}.role{font-size:11px;color:#7955d9;font-weight:800;margin-top:4px}
    button{font:inherit;cursor:pointer}.link{border:0;background:none;color:#7955d9;font-size:12px;font-weight:900;padding:10px 4px}
    .level{position:relative;display:block;width:100%;aspect-ratio:16/5;min-height:112px;padding:13px 17px;border:2px solid #d9b65c;border-radius:14px;background:radial-gradient(ellipse at 50% 48%,#39a86a,#07552e 48%,#00160e 100%);color:#fff;text-align:left;box-shadow:inset 0 0 24px #0008,0 6px 16px #091d1555;overflow:hidden;isolation:isolate}.level:before{content:'';position:absolute;inset:6px;border:1px solid #e9ca77;box-shadow:inset 0 0 0 2px #8b6426,inset 0 0 15px #001c10;pointer-events:none;z-index:1}.level:after{content:'✦';position:absolute;right:13px;bottom:8px;color:#fff1b7;font-size:12px;text-shadow:0 0 8px #fff;opacity:.8;z-index:2}.level-facets{position:absolute;inset:0;pointer-events:none;background:linear-gradient(145deg,transparent 0 18%,#5acb8066 18.2% 18.6%,transparent 19%),linear-gradient(35deg,transparent 0 27%,#001c1055 27.2% 27.6%,transparent 28%),linear-gradient(160deg,transparent 0 65%,#5acb8066 65.2% 65.6%,transparent 66%),linear-gradient(20deg,#00160e,transparent 30%,#36a66a44 50%,transparent 72%,#00160e);z-index:0}.level-facets:before,.level-facets:after{content:'';position:absolute;width:0;height:0;opacity:.7;filter:drop-shadow(0 0 5px #5fe69b)}.level-facets:before{left:0;top:0;border-top:76px solid #147c47;border-right:135px solid transparent}.level-facets:after{right:0;bottom:0;border-bottom:82px solid #0b6839;border-left:145px solid transparent}.level-shine{position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 20%,#ffffff0a 40%,#ffffff20 50%,transparent 65%);animation:familySpaceGlow 7s ease-in-out infinite;z-index:1}@keyframes familySpaceGlow{0%,100%{transform:translateX(-35%)}50%{transform:translateX(35%)}}.leveltop{position:relative;z-index:1}.level .eyebrow{color:#ffe7a4}.levelname{color:#fff4ce;text-shadow:0 1px 7px #000}.level .track{background:#00180f;border-color:#d5b65f}.level .exp{color:#ffedb5}
    .leveltop{display:flex;align-items:center;justify-content:space-between;gap:10px}
    .eyebrow{font-size:9px;font-weight:900;letter-spacing:2px;color:#ffe7a4}.levelname{font-size:19px;font-weight:900;margin-top:5px;color:#fff4ce}
    .flag{width:54px;height:54px;object-fit:contain;flex:none}.track{height:8px;border-radius:10px;background:#05150f;margin-top:12px;overflow:hidden;border:1px solid #9c864b}
    .fill{height:100%;border-radius:10px;background:linear-gradient(90deg,#c99739,#fff0a5);box-shadow:0 0 8px #f4d77c}
    .exp{font-size:10px;font-weight:900;color:#ffedb5;margin-top:8px}
    .sectionhead{display:flex;align-items:center;margin:19px 0 10px}.sectionhead strong{font-size:18px;flex:1}.viewall{border:0;background:none;color:#a47a2e;font-weight:900;font-size:10px}
    .rankgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
    .rank{position:relative;aspect-ratio:1;width:100%;min-width:0;overflow:hidden;border:1px solid #b9974c;border-radius:15px;background:radial-gradient(circle at 50% 0%,#2c6848,#102c20 64%,#07160f);color:#f7e7b7;padding:9px 5px 8px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;font-size:10px;font-weight:900;box-shadow:inset 0 1px 0 #ffffff20,0 5px 12px #0003}
    .rank:after{content:'';position:absolute;inset:4px;border:1px solid #d7bd76;border-radius:11px;pointer-events:none;opacity:.65}.rank b{display:block;font-size:20px;line-height:1;margin:1px 0 4px;color:#ffe6a0;text-shadow:0 1px 5px #000}.ranklabel{font-size:11px;letter-spacing:.5px;color:#fff2c5}.rankpreview{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:0;flex:1;width:100%;gap:3px}.rankavatar{width:34px;height:34px;border-radius:50%;object-fit:cover;border:2px solid #e3c777;background:#244535}.rankleader{font-size:8px;color:#f6f0d9;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rankamount{font-size:9px;color:#ffe08b;font-weight:900}.rankempty{font-size:8px;color:#b9c9bd;text-align:center;line-height:1.3}.rankfoot{font-size:7px;letter-spacing:.7px;color:#cbb77c;margin-top:3px}
    .room{display:flex;align-items:center;gap:10px;padding:8px;margin-bottom:8px;border:1px solid #eceef0;border-radius:12px;background:#fff;text-align:left;width:100%;color:#242a30}
    .roomdp{width:58px;height:58px;flex:none;object-fit:cover;border-radius:9px;background:#e1f7f2}
    .roomname{font-size:13px;font-weight:900;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .roommeta{font-size:10px;color:#89919a;margin-top:5px}.roomdesc{font-size:10px;color:#9aa1a8;margin-top:6px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .users{font-size:11px;color:#20a985;font-weight:900;white-space:nowrap}
    .empty{padding:17px;background:#f6f4f9;border-radius:12px;text-align:center;color:#888;font-size:12px}
    .intro{font-size:13px;color:#888;margin:5px 0 14px}.search{width:100%;padding:13px;border:1px solid #e8e4ef;border-radius:12px;background:#f6f4f9;font-size:14px;margin:0 0 13px;outline:none}
    .discover{display:flex;align-items:center;gap:10px;padding:11px;border-radius:13px;background:#f7f5fc;margin-bottom:10px;min-height:82px}
    .discoverdp{width:57px;height:57px;object-fit:cover;border-radius:12px;background:#e9e2fa;flex:none}
    .dname{font-size:14px;font-weight:900}.dmeta{font-size:10px;color:#888;margin-top:4px}.dtag{font-size:9px;color:#7955d9;font-weight:900;margin-top:4px}
    .join{border:0;border-radius:9px;background:#7955d9;color:white;font-size:10px;font-weight:900;padding:10px 12px;min-width:65px}
    .join.pending{background:#b8b3c2}.createbox{padding:15px;background:#f7f5fc;border-radius:13px;margin-top:15px}.createbox strong{font-size:14px}.createbox p{font-size:11px;color:#777;line-height:1.5}.request{border:0;border-radius:10px;background:#7955d9;color:#fff;font-weight:900;padding:11px 16px}
    </style></head><body><main id="app"></main><script>
    const d=${data};const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const palettes={Bronze:['#087b43','#03452b','#0c9650','#f1ffe9'],Silver:['#2588e8','#14549e','#63b9ff','#eaf5ff'],Amethyst:['#a34be4','#512080','#d58aff','#fff0ff'],Gold:['#e5ad27','#91600a','#ffd966','#fff8d9'],Obsidian:['#f07822','#9b3909','#ffb45d','#fff0df']};const tierMatch=String(d.currentLevel||'Bronze I').match(/^(Bronze|Silver|Amethyst|Gold|Obsidian)\\s+/i);const activeTier=tierMatch?Object.keys(palettes).find(k=>k.toLowerCase()===tierMatch[1].toLowerCase()):'Bronze';const tp=palettes[activeTier];const themeCss=document.createElement('style');themeCss.textContent=':root{--tier-main:'+tp[0]+';--tier-deep:'+tp[1]+';--tier-light:'+tp[2]+';--tier-pale:'+tp[3]+'} .hero{background:linear-gradient(135deg,var(--tier-deep),#101b2d)} .announcement{background:color-mix(in srgb,var(--tier-main) 10%,#fff);border:1px solid color-mix(in srgb,var(--tier-main) 28%,#fff);color:var(--tier-deep)} .profile{border-bottom-color:color-mix(in srgb,var(--tier-main) 30%,#ecebf0)} .role,.link,.viewall{color:var(--tier-main)} .level{border-color:var(--tier-light);background:radial-gradient(ellipse at 50% 48%,var(--tier-light),var(--tier-main) 48%,var(--tier-deep) 100%);box-shadow:inset 0 0 24px #0008,0 6px 16px color-mix(in srgb,var(--tier-deep) 35%,transparent)} .level:before{border-color:var(--tier-pale);box-shadow:inset 0 0 0 2px var(--tier-deep),inset 0 0 15px var(--tier-deep)} .level-facets{background:linear-gradient(145deg,transparent 0 18%,color-mix(in srgb,var(--tier-light) 40%,transparent) 18.2% 18.6%,transparent 19%),linear-gradient(35deg,transparent 0 27%,color-mix(in srgb,var(--tier-deep) 35%,transparent) 27.2% 27.6%,transparent 28%),linear-gradient(160deg,transparent 0 65%,color-mix(in srgb,var(--tier-light) 40%,transparent) 65.2% 65.6%,transparent 66%),linear-gradient(20deg,var(--tier-deep),transparent 30%,color-mix(in srgb,var(--tier-light) 28%,transparent) 50%,transparent 72%,var(--tier-deep))} .level-facets:before,.level-facets:after{filter:drop-shadow(0 0 5px var(--tier-light))} .level-facets:before{border-top-color:var(--tier-main)} .level-facets:after{border-bottom-color:var(--tier-deep)} .level .eyebrow,.level .exp{color:var(--tier-pale)} .levelname{color:#fff;text-shadow:0 1px 7px var(--tier-deep)} .level .track{background:var(--tier-deep);border-color:var(--tier-light)} .level .fill{background:linear-gradient(90deg,var(--tier-main),var(--tier-pale));box-shadow:0 0 8px var(--tier-light)} .rank{border-color:var(--tier-light);background:radial-gradient(circle at 50% 0%,var(--tier-main),var(--tier-deep) 64%,#07160f);color:var(--tier-pale)} .rank:after{border-color:var(--tier-light)} .rank b,.ranklabel,.rankamount{color:var(--tier-pale)} .rankavatar{border-color:var(--tier-light)} .rankfoot{color:var(--tier-light)} .room{border-color:color-mix(in srgb,var(--tier-main) 35%,#fff);background:color-mix(in srgb,var(--tier-main) 5%,#fff)} .roomdp{background:color-mix(in srgb,var(--tier-main) 12%,#fff)} .users{color:var(--tier-main)} .empty{background:color-mix(in srgb,var(--tier-main) 9%,#fff);color:var(--tier-deep)} .search,.discover,.createbox{border-color:color-mix(in srgb,var(--tier-main) 25%,#fff);background:color-mix(in srgb,var(--tier-main) 7%,#fff)} .dtag{color:var(--tier-main)} .join,.request{background:var(--tier-main)} .join.pending{background:#b8b3c2}';document.head.appendChild(themeCss);const romans={I:'Ⅰ',II:'Ⅱ',III:'Ⅲ',IV:'Ⅳ',V:'Ⅴ'};const tierTag=(level,label)=>{const m=String(level||'Bronze I').match(/^(Bronze|Silver|Amethyst|Gold|Obsidian)\s+(I{1,3}|IV|V)$/i);const tier=m?Object.keys(palettes).find(k=>k.toLowerCase()===m[1].toLowerCase()):'Bronze';const p=palettes[tier],roman=romans[m?m[2].toUpperCase():'I'],title=E(label||'FAMILY');return '<svg viewBox="0 0 1000 194" preserveAspectRatio="none"><defs><linearGradient id="tagGold" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff4bd"/><stop offset=".2" stop-color="#d6b34c"/><stop offset=".5" stop-color="#72501b"/><stop offset=".75" stop-color="#f2d477"/><stop offset="1" stop-color="#594017"/></linearGradient><linearGradient id="tagTier" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+p[0]+'"/><stop offset=".45" stop-color="'+p[1]+'"/><stop offset="1" stop-color="'+p[2]+'"/></linearGradient><linearGradient id="tagBadge" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff9d9"/><stop offset=".25" stop-color="#e8c96e"/><stop offset=".65" stop-color="#a87522"/><stop offset="1" stop-color="#68420f"/></linearGradient></defs><path d="M78 13H922L981 97 922 181H78L19 97Z" fill="url(#tagGold)" stroke="#fff0b0" stroke-width="5"/><path d="M91 24H909L963 97 909 170H91L37 97Z" fill="'+p[1]+'" stroke="'+p[2]+'" stroke-width="5"/><path d="M105 34H895L948 97 895 160H105L52 97Z" fill="url(#tagTier)" stroke="#b88b32" stroke-width="8"/><path d="M120 45H880L927 97 880 149H120L73 97Z" fill="none" stroke="#e7d18a" stroke-opacity=".85" stroke-width="2"/><path d="M96 97L76 78V116Z M904 97L924 78V116Z" fill="#ffe9a3" stroke="#73501b" stroke-width="3"/><circle cx="130" cy="97" r="54" fill="url(#tagBadge)" stroke="#fff0b0" stroke-width="7"/><circle cx="130" cy="97" r="47" fill="none" stroke="#fff2bc" stroke-width="3"/><text x="130" y="99" text-anchor="middle" dominant-baseline="middle" font-family="Georgia" font-size="126" font-weight="900" fill="#064326" stroke="#fff3bd" stroke-width="3" paint-order="stroke">'+roman+'</text><text x="560" y="102" text-anchor="middle" dominant-baseline="middle" font-family="Arial" font-size="112" font-weight="900" fill="'+p[3]+'" stroke="'+p[1]+'" stroke-width="3" paint-order="stroke" textLength="760" lengthAdjust="spacingAndGlyphs">'+title+'</text></svg>'};const send=(type,index)=>window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify({type,index}));
    const img=(src,cls,alt='')=>src?'<img class="'+cls+'" src="'+E(src)+'" alt="'+E(alt)+'">':'<div class="'+cls+'"></div>';
    const app=document.getElementById('app');
    if(d.mode==='home'){
      const roomHtml=d.rooms.length?d.rooms.map((r,i)=>'<button class="room" data-room="'+i+'">'+img(r.dp,'roomdp')+'<span style="flex:1;min-width:0"><span class="roomname">'+E(r.name)+(r.locked?' 🔒':'')+'</span><span class="roommeta">'+E(r.country)+(r.family?' · '+E(r.family):'')+'</span><span class="roomdesc">'+E(r.description)+'</span></span><span class="users">▂▄▆ '+r.users+'</span></button>').join(''):'<div class="empty">No rooms created by family members were found.</div>';
      app.innerHTML='<section class="card hero"><div class="crest">'+img(d.family.flag,'family-flag','Family flag')+(d.family.dp?img(d.family.dp,'family-dp','Family picture'):'')+'</div><div style="min-width:0;flex:1"><div class="family-name">'+E(d.family.name)+'</div><div class="tag">'+tierTag(d.currentLevel,d.family.tag||'FAMILY')+'</div><div class="meta">ID: '+E(d.family.id)+'<br>Members: '+E(d.memberCount)+'/'+E(d.memberLimit)+'<br>Your role: '+E(d.family.role)+'</div></div></section>'+
      '<button class="card announcement" id="announcement">▣ &nbsp;'+E(d.family.announcement||'No family announcement')+' &nbsp; ›</button>'+
      '<button class="card announcement" id="familychat">✉ &nbsp; Family Group Chat &nbsp; ›</button>'+ 
      '<section class="profile">'+img(d.profile.avatar,'avatar')+'<div style="flex:1;min-width:0"><div class="pname">'+E(d.profile.name)+'</div><div class="pid">ID '+E(d.profile.id)+' · '+E(d.profile.country)+'</div><div class="role">Role: '+E(d.family.role)+'</div></div><button class="link" id="members">Members ›</button></section>'+
      '<button class="level" id="level"><span class="level-facets"></span><span class="level-shine"></span><div class="leveltop"><div><div class="eyebrow">✦ &nbsp; FAMILY LEVEL SPACE &nbsp; ✦</div><div class="levelname">'+E(d.currentLevel)+'</div></div><div style="width:46px;height:46px;border:2px solid #f1d88e;border-radius:50%;background:linear-gradient(145deg,#e9cb77,#79531b 55%,#f8e5a6);display:flex;align-items:center;justify-content:center;color:#17462d;font-family:Georgia,serif;font-size:25px;font-weight:900;box-shadow:0 0 12px #f3d37c">'+(romans[String(d.currentLevel).trim().split(/\\s+/).pop()]||'Ⅰ')+'</div></div><div class="track"><div class="fill" style="width:'+d.expProgress+'%"></div></div><div class="exp">EXP: '+E(d.expGained)+' / '+(d.expNeeded==='—'?'MAX LEVEL':E(d.expNeeded))+'</div></button>'+
      '<div class="sectionhead"><strong>🏆 Family Ranks</strong><button class="viewall" id="viewrank">VIEW ALL ›</button></div><div class="rankgrid">'+
      ['Rich','Honour','Charm'].map(key=>{const rank=d.ranks[key];const title=key==='Rich'?'RICH':key==='Honour'?'HONOUR':'CHARM';const symbol=key==='Rich'?'♛':key==='Honour'?'✦':'♡';const foot=key==='Rich'?'WEEKLY TOP-UP':key==='Honour'?'GOLD SENT':'GOLD RECEIVED';const empty=key==='Rich'?'No weekly recharge yet':key==='Honour'?'No weekly gifts sent yet':'No weekly gifts received';const preview=rank&&rank.hasActivity?((rank.avatar?'<img class="rankavatar" src="'+E(rank.avatar)+'">':'<span class="rankavatar"></span>')+'<span class="rankleader">'+E(rank.name)+'</span><span class="rankamount">'+E(rank.coins)+'</span>'):'<span class="rankempty">'+empty+'</span>';return '<button class="rank" data-rank="'+key+'"><b>'+symbol+'</b><span class="ranklabel">'+title+'</span><div class="rankpreview">'+preview+'</div><span class="rankfoot">'+foot+'</span></button>';}).join('')+
      '</div>'+
      '<div class="sectionhead"><strong>Family Rooms</strong></div>'+roomHtml;
      document.getElementById('announcement').onclick=()=>send('ANNOUNCEMENT');
      document.getElementById('familychat').onclick=()=>send('CHAT');
      document.getElementById('members').onclick=()=>send('MEMBERS');
      document.getElementById('level').onclick=()=>send('LEVEL');
      document.getElementById('viewrank').onclick=()=>send('RANK','Rich');
      document.querySelectorAll('[data-rank]').forEach(b=>b.onclick=()=>send('RANK',b.dataset.rank));
      document.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>send('ROOM',Number(b.dataset.room)));
    }else{
      app.innerHTML='<h2 style="font-size:20px;margin:2px 0 0">Discover families</h2><p class="intro">Find a community and send a joining appeal.</p><input class="search" id="search" placeholder="Search family name, tag or ID" value="'+E(d.search)+'">'+
      (d.families.length?d.families.map((f,i)=>'<section class="discover">'+img(f.dp,'discoverdp')+'<div style="flex:1;min-width:0"><div class="dname">'+E(f.name)+'</div><div class="dtag">'+E(f.tag)+' · '+E(f.level)+'</div><div class="dmeta">'+E(f.members)+' members · '+E(f.country)+'</div></div><button class="join '+(f.pending?'pending':'')+'" data-join="'+i+'" '+(f.pending?'disabled':'')+'>'+(f.pending?'Pending':'Join')+'</button><button class="link" data-detail="'+i+'">›</button></section>').join(''):'<div class="empty">No families found yet.</div>')+
      '<section class="createbox"><strong>Create a family</strong><p>'+(d.permission==='approved'?'Your creation permission is approved. Tap ＋ above to create your family.':d.permission==='pending'?'Your permission request is awaiting official management approval.':'Creation is available only after official management grants permission.')+'</p>'+(d.permission==='approved'?'':'<button class="request" id="request">Request permission</button>')+'</section>'+(d.management&&d.permissionRequests.length?'<section class="createbox"><strong>Family creation requests</strong>'+d.permissionRequests.map((r,i)=>'<div class="discover"><div style="flex:1"><b>'+E(r.name)+'</b><div class="dmeta">TALKZY ID: '+E(r.talkzyId)+'</div></div><button class="join" data-permission="'+E(r.id)+'" data-approved="true">Approve</button><button class="join pending" data-permission="'+E(r.id)+'" data-approved="false">Reject</button></div>').join('')+'</section>':'');
      document.getElementById('search').addEventListener('change',e=>send('SEARCH',e.target.value));
      document.querySelectorAll('[data-join]').forEach(b=>b.onclick=()=>send('JOIN',Number(b.dataset.join)));
      document.querySelectorAll('[data-detail]').forEach(b=>b.onclick=()=>send('DETAIL',Number(b.dataset.detail)));
      const request=document.getElementById('request');if(request)request.onclick=()=>send('REQUEST_PERMISSION');
      document.querySelectorAll('[data-permission]').forEach(b=>b.onclick=()=>send('REVIEW_PERMISSION',{id:b.dataset.permission,approved:b.dataset.approved==='true'}));
    }
    </script></body></html>`;
  }, [payload]);

  const handleMessage = event => {
    try {
      const message = JSON.parse(event.nativeEvent.data || '{}');
      if (message.type === 'MEMBERS') onMembers?.();
      else if (message.type === 'CHAT') onChat?.();
      else if (message.type === 'LEVEL') onLevel?.();
      else if (message.type === 'ANNOUNCEMENT') onAnnouncement?.();
      else if (message.type === 'RANK') onRank?.(message.index || 'Rich');
      else if (message.type === 'ROOM') onRoom?.(Number(message.index));
      else if (message.type === 'DETAIL') onFamilyDetail?.(Number(message.index));
      else if (message.type === 'JOIN') onJoin?.(Number(message.index));
      else if (message.type === 'REQUEST_PERMISSION') onRequestPermission?.();
      else if (message.type === 'REVIEW_PERMISSION') onReviewPermission?.(message.index?.id, !!message.index?.approved);
      else if (message.type === 'SEARCH') onSearch?.(String(message.index || ''));
    } catch (_) {}
  };

  return <View style={{ height, width: '100%', backgroundColor: '#fff' }}>
    <WebView
      source={{ html }}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      allowFileAccess
      allowFileAccessFromFileURLs
      allowUniversalAccessFromFileURLs
      mixedContentMode="always"
      scrollEnabled={false}
      onMessage={handleMessage}
      style={{ flex: 1, backgroundColor: 'transparent' }}
      containerStyle={{ backgroundColor: 'transparent' }}
    />
    {mode === 'home' && familyFlagImage ? <Image
      source={familyFlagImage}
      resizeMode="stretch"
      pointerEvents="none"
      fadeDuration={0}
      style={{ position: 'absolute', left: 29, top: 25, width: 140, height: 158, zIndex: 5 }}
    /> : null}
    {mode === 'home' && familyDpImage ? <Svg
      width={63} height={71} viewBox="0 0 100 100"
      style={{ position: 'absolute', left: 67.5, top: 70.8, zIndex: 6 }}
    >
      <Defs><ClipPath id="familyFlagDpClip"><Polygon points="50,3 91,26 91,73 50,97 9,73 9,26" /></ClipPath></Defs>
      <SvgImage href={{ uri: familyDpImage }} x="9" y="3" width="82" height="94" preserveAspectRatio="xMidYMid slice" clipPath="url(#familyFlagDpClip)" />
      <Polygon points="50,3 91,26 91,73 50,97 9,73 9,26" fill="none" stroke="#F2D27A" strokeWidth="3" />
    </Svg> : null}
  </View>;
}
