// Shared TALKZY Wealth badge system: 27 tiers, 10 levels per tier.
export const WEALTH_BADGE_TIERS = [
["#FF922E","#FFD65A"],["#E9C12B","#FFF18A"],["#69B92C","#C4F15B"],
["#199C6C","#55D5B4"],["#43B7E9","#A2E9FF"],["#142F83","#5278DB"],
["#7774D4","#B7D2FF"],["#A58BE8","#E1CCFF"],["#461174","#9239BC"],
["#FFB56C","#7540A5"],["#7132A5","#E04B5D"],["#662B9E","#F0C14B"],
["#35105D","#941B46"],["#704329","#E9B65B"],["#352219","#C18C65"],
["#79512F","#E3B77C"],["#704C55","#DCA1B1"],["#9A6B45","#F0D5A5"],
["#A36C35","#F2C85B"],["#86411F","#FFAD4D"],["#692B3B","#E4778D"],
["#531B57","#C56DD2"],["#30216E","#8D80EF"],["#173B79","#65C9F2"],
["#164C55","#64D9BB"],["#463D23","#D9BC69"],["#3A173B","#E8C2F0"]
];
export const WEALTH_BADGE_CSS = `.wealthBadgeRow{display:flex;align-items:center;margin-top:2px;min-height:16px}.wealthBadge{position:relative;isolation:isolate;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:2px;height:16px;min-width:30px;padding:1px 5px 1px 2px;border:1px solid color-mix(in srgb,var(--wealth-right),white 48%);border-radius:30px;background:linear-gradient(180deg,rgba(255,255,255,.9) 0%,rgba(255,255,255,.32) 13%,transparent 34%),linear-gradient(105deg,color-mix(in srgb,var(--wealth-left),white 18%) 0%,var(--wealth-left) 38%,var(--wealth-right) 76%,color-mix(in srgb,var(--wealth-right),white 24%) 100%);box-shadow:inset 0 1px 1px rgba(255,255,255,.9),inset 0 -2px 3px rgba(0,0,0,.42),0 1px 3px rgba(0,0,0,.3),0 0 4px var(--wealth-glow);color:#fff;font-family:Arial,sans-serif;box-sizing:border-box;vertical-align:middle}.wealthBadge:before{content:'';position:absolute;z-index:-1;left:13%;right:13%;top:1px;height:3px;border-radius:50%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.85),transparent);filter:blur(.35px)}.wealthBadge svg{width:11px;height:11px;flex-shrink:0;overflow:visible;filter:drop-shadow(0 0 1px rgba(255,255,255,.9))}.wealthBadgeNumber{font-size:8px;font-weight:800;line-height:1;text-shadow:0 1px 1px rgba(0,0,0,.65)}.wealthCatalogue{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:11px;padding:12px 2px}.wealthCatalogueItem{display:flex;align-items:center;justify-content:space-between;gap:5px;min-width:0;padding:9px 7px;border-radius:12px;background:#f7f7fa;border:1px solid #ececf1}.wealthCatalogueItem small{font-size:10px;color:#626773;font-weight:700;white-space:nowrap}`;
function diamondSvg(index){
 const sides=4+(index%8),rotation=(index*17+11)*Math.PI/180,points=[];
 for(let j=0;j<sides;j++){const a=2*Math.PI*j/sides-Math.PI/2+rotation,r=j%2===0?10:7.4;points.push([12+Math.cos(a)*r,12+Math.sin(a)*r]);}
 const outer=points.map(p=>p.join(',')).join(' ');
 const inner=points.map(([x,y])=>(12+(x-12)*.47).toFixed(2)+','+(12+(y-12)*.47).toFixed(2)).join(' ');
 return '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="wealthGem'+index+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff"/><stop offset="52%" stop-color="#D9E8FF"/><stop offset="100%" stop-color="#7189B8"/></linearGradient></defs><polygon points="'+outer+'" fill="url(#wealthGem'+index+')" stroke="#fff" stroke-width=".8"/><polygon points="'+inner+'" fill="#fff" fill-opacity=".42"/><path d="M12 1 L12 23" stroke="#fff" stroke-width=".65" opacity=".75"/></svg>';
}
export function buildWealthBadgeHtml(value){
 const n=Number(value),level=Math.max(1,Math.min(270,Number.isFinite(n)?Math.floor(n):1)),index=Math.floor((level-1)/10),colors=WEALTH_BADGE_TIERS[index];
 return '<span class="wealthBadge" style="--wealth-left:'+colors[0]+';--wealth-right:'+colors[1]+';--wealth-edge:'+colors[1]+';--wealth-glow:'+colors[0]+'88">'+diamondSvg(index)+'<span class="wealthBadgeNumber">'+level+'</span></span>';
}
export function buildWealthCatalogueHtml(){
 const items=WEALTH_BADGE_TIERS.map((colors,index)=>{const from=index*10+1,to=from+9;return '<div class="wealthCatalogueItem"><small>Lv. '+from+'–'+to+'</small>'+buildWealthBadgeHtml(to)+'</div>';}).join('');
 return '<section class="ranges"><b style="font-size:14px">Wealth badge catalogue</b><p style="font-size:11px;color:#888;margin:6px 0 2px">27 badge designs · 10 levels per badge</p><div class="wealthCatalogue">'+items+'</div><p class="note">Each badge design applies to its 10-level range. Your profile displays your current Wealth level.</p></section>';
}
