// Shared TALKZY Activity badge system: 27 green-family tiers, 10 levels per tier.
export const ACTIVITY_BADGE_TIERS = [
["#C9FFD4","#54C879","#176B39"],["#B9F5C8","#45B96D","#145F32"],["#A8EFBD","#36AA61","#10572D"],
["#D5FFDF","#65CF83","#237B42"],["#B5EDC0","#3EAA5C","#14552B"],["#C5F7D1","#4DBB70","#17663A"],
["#A5E8B4","#309B50","#104D28"],["#D4F8D9","#5CBB70","#20673A"],["#A6E5B5","#329B55","#104E2C"],
["#C5F3CB","#55B96A","#1A6234"],["#B5F4CA","#42B77A","#176847"],["#91E5B0","#2DA66B","#105B3B"],
["#C2F7D9","#52BD85","#1C7049"],["#A1EAC5","#37A978","#125C42"],["#D0FFE0","#62C88D","#24784E"],
["#9DE8BD","#329D6C","#10543B"],["#B8F5D7","#4AB98B","#176E50"],["#91E3C4","#299B7C","#105B4B"],
["#B0F0D5","#3BB18E","#126B56"],["#8ADFC7","#258E7D","#0D5149"],["#C2F5E3","#52B99C","#1B705E"],
["#91DFCE","#319B88","#105D51"],["#B2F1DF","#42AE94","#166C59"],["#8BDACB","#278D80","#0D514A"],
["#B9F2E8","#4BB7A9","#176C65"],["#91DFD8","#319B9A","#105B5C"],["#B8F4ED","#49B9B0","#176D69"]
];
export const ACTIVITY_BADGE_CSS = '.activityBadgeRow{display:flex;align-items:center;margin-top:2px;min-height:18px}.activityBadge{position:relative;isolation:isolate;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:2px;height:18px;min-width:42px;padding:1px 4px 1px 2px;border:1px solid color-mix(in srgb,var(--activity-right),white 48%);border-radius:30px;background:linear-gradient(180deg,rgba(255,255,255,.9) 0%,rgba(255,255,255,.32) 13%,transparent 34%),linear-gradient(105deg,color-mix(in srgb,var(--activity-left),white 18%) 0%,var(--activity-left) 38%,var(--activity-right) 76%,color-mix(in srgb,var(--activity-right),white 24%) 100%);box-shadow:inset 0 1px 1px rgba(255,255,255,.9),inset 0 -2px 3px rgba(0,0,0,.42),0 1px 3px rgba(0,0,0,.3),0 0 4px var(--activity-glow);color:#fff;font-family:Arial,sans-serif;box-sizing:border-box;vertical-align:middle}.activityBadge:before{content:"";position:absolute;z-index:-1;left:13%;right:13%;top:1px;height:3px;border-radius:50%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent);filter:blur(.35px)}.activityBadge svg{width:13px;height:13px;flex-shrink:0;overflow:visible;filter:drop-shadow(0 0 1px rgba(255,255,255,.9))}.activityBadgeNumber{font-size:8px;font-weight:800;line-height:1;text-shadow:0 1px 1px rgba(0,0,0,.65)}.activityCatalogue{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;padding:12px 2px}.activityCatalogueItem{display:flex;align-items:center;justify-content:space-between;gap:5px;min-width:0;padding:9px 7px;border-radius:12px;background:#effaf2;border:1px solid #d8efdf}.activityCatalogueItem small{font-size:10px;color:#477657;font-weight:700;white-space:nowrap}';
function giftSvg(index){
 const level=index+1, id='activityGift'+index;
 let details='';
 if(level>=2) details+='<path d="M5 12H9 M15 12H19" stroke="#fff" stroke-width=".7"/>';
 if(level>=4) details+='<path d="M12 11V19" stroke="#fff" stroke-width=".8"/>';
 if(level>=6) details+='<path d="M4 10H20 M5 20H19" stroke="#fff" stroke-width=".6"/>';
 if(level>=8) details+='<path d="M12 1L13 3L15 4L13 5L12 7L11 5L9 4L11 3Z" fill="#fff"/>';
 if(level>=10) details+='<circle cx="12" cy="15" r="1.5" fill="#fff"/>';
 if(level>=11) details+='<path d="M4 10L2 8 M20 10L22 8" stroke="#fff" stroke-width=".8"/>';
 if(level>=13) details+='<path d="M12 12L14 15L12 18L10 15Z" fill="#fff"/>';
 if(level>=15) details+='<path d="M6 2L8 4 M18 2L16 4" stroke="#fff"/>';
 if(level>=16) details+='<path d="M3 9Q-1 5 1 3Q5 4 7 8 M21 9Q25 5 23 3Q19 4 17 8" fill="#2caa70" stroke="#fff" stroke-width=".8"/>';
 if(level>=18) details+='<path d="M7 3L8 0L12 3L16 0L17 3" fill="none" stroke="#fff" stroke-width="1"/>';
 if(level>=20) details+='<circle cx="12" cy="15" r="2" fill="#fff" stroke="#d6ffe3" stroke-width=".6"/>';
 if(level>=21) details+='<path d="M12 0L13 2L16 3L13 5L12 7L11 5L8 3L11 2Z" fill="#fff"/>';
 if(level>=23) details+='<path d="M3 14Q0 12 1 9 M21 14Q24 12 23 9" fill="none" stroke="#fff" stroke-width=".8"/>';
 if(level>=25) details+='<path d="M12 17L14 19L12 22L10 19Z" fill="#fff"/>';
 if(level>=26) details+='<path d="M12 -1L13 2L16 3L13 5L12 8L11 5L8 3L11 2Z" fill="#fff"/><path d="M1 13L2 14L1 15L0 14Z M23 13L24 14L23 15L22 14Z" fill="#fff"/>';
 if(level>=27) details+='<circle cx="4" cy="4" r="1" fill="#fff"/><circle cx="20" cy="4" r="1" fill="#fff"/><path d="M12 21V23" stroke="#fff"/><path d="M12 0L14 3L12 6L10 3Z" fill="#fff"/>';
 return '<svg viewBox="-1 -1 26 25" aria-hidden="true"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff"/><stop offset="35%" stop-color="'+ACTIVITY_BADGE_TIERS[index][0]+'"/><stop offset="75%" stop-color="'+ACTIVITY_BADGE_TIERS[index][1]+'"/><stop offset="100%" stop-color="'+ACTIVITY_BADGE_TIERS[index][2]+'"/></linearGradient></defs><path d="M4 10H20V21H4Z" fill="url(#'+id+')" stroke="'+ACTIVITY_BADGE_TIERS[index][0]+'" stroke-width="1"/><path d="M2 7H22V11H2Z" fill="'+ACTIVITY_BADGE_TIERS[index][1]+'" stroke="'+ACTIVITY_BADGE_TIERS[index][0]+'" stroke-width=".9"/><path d="M11 7V21M13 7V21" stroke="'+ACTIVITY_BADGE_TIERS[index][0]+'" stroke-width=".8"/><path d="M12 7C5 7 4 1 8 1C11 1 12 5 12 7C13 5 14 1 17 1C21 1 19 7 12 7Z" fill="'+ACTIVITY_BADGE_TIERS[index][0]+'" stroke="#fff" stroke-width=".7"/>'+details+'</svg>';
}
export function buildActivityBadgeHtml(value){
 const n=Number(value),level=Math.max(1,Math.min(270,Number.isFinite(n)?Math.floor(n):1)),index=Math.floor((level-1)/10),colors=ACTIVITY_BADGE_TIERS[index];
 return '<span class="activityBadge" style="--activity-left:'+colors[0]+';--activity-right:'+colors[1]+';--activity-glow:'+colors[0]+'88">'+giftSvg(index)+'<span class="activityBadgeNumber">'+level+'</span></span>';
}
export function buildActivityCatalogueHtml(){
 const items=ACTIVITY_BADGE_TIERS.map((colors,index)=>{const from=index*10+1,to=from+9;return '<div class="activityCatalogueItem"><small>Lv. '+from+'–'+to+'</small>'+buildActivityBadgeHtml(to)+'</div>';}).join('');
 return '<section class="activityRanges"><b style="font-size:14px">Activity badge catalogue</b><p style="font-size:11px;color:#888;margin:6px 0 2px">27 green-family badge designs · 10 levels per badge</p><div class="activityCatalogue">'+items+'</div><p class="note">Each badge design applies to its 10-level range. Your profile displays your current Activity level.</p></section>';
}
