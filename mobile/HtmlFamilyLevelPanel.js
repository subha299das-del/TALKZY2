import React, { useMemo } from 'react';
import { View, Image } from 'react-native';
import { WebView } from 'react-native-webview';

const PALETTES={
 Bronze:{color:'#27d59b',glow:'rgba(39,213,155,.24)',dark:'#102d29'},
 Silver:{color:'#66baff',glow:'rgba(102,186,255,.24)',dark:'#10243b'},
 Amethyst:{color:'#b58aff',glow:'rgba(181,138,255,.24)',dark:'#281b42'},
 Gold:{color:'#f4ca55',glow:'rgba(244,202,85,.24)',dark:'#302719'},
 Obsidian:{color:'#ff9b45',glow:'rgba(255,155,69,.24)',dark:'#352017'}
};
const ORDER=['Bronze','Silver','Amethyst','Gold','Obsidian'];
const ROMANS=['I','II','III','IV','V'];
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export default function HtmlFamilyLevelPanel({selectedLevel='Bronze I',familyName='',total=0,target=null,progress=0,privileges={},tierIcons={},tierImageSources={},emblemSource=null,onSelectLevel,onInfo,onBack,onRefresh}) {
 const tier=ORDER.find(name=>selectedLevel.startsWith(name))||'Bronze';
 const palette=PALETTES[tier];
 const cards=[
  ['MEMBERS',privileges.member_limit==null?'—':Number(privileges.member_limit).toLocaleString('en-IN')],
  ['ADMINS',privileges.admin_limit==null?'—':Number(privileges.admin_limit).toLocaleString('en-IN')],
  ['SPIN JACKPOT',privileges.spin_jackpot==null?'—':Number(privileges.spin_jackpot).toLocaleString('en-IN')+' Gold'],
  ['DAILY SPINS',privileges.daily_spin_count==null?'—':Number(privileges.daily_spin_count).toLocaleString('en-IN')],
  ['FAMILY NAMEPLATE',privileges.nameplate?'Unlocked':'—'],
  ['FAMILY FLAG',privileges.flag?'Unlocked':'—']
 ];
 const payload=JSON.stringify({selectedLevel,familyName:esc(familyName),total:Number(total||0).toLocaleString('en-IN'),target:target==null?'Not configured':Number(target).toLocaleString('en-IN'),progress:Math.max(0,Math.min(1,Number(progress||0)))*100,tierIcons,cards}).replace(/</g,'\\u003c');
 const html=useMemo(()=>`<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>
*{margin:0;padding:0;box-sizing:border-box} :root{--level-color:${palette.color};--level-glow:${palette.glow};--level-dark:${palette.dark}}
html,body{width:100%;min-height:100%;font-family:Arial,sans-serif;color:#fff;overflow-x:hidden;background:radial-gradient(ellipse at 50% 20%,var(--level-glow),transparent 65%),linear-gradient(150deg,var(--level-dark),#111323 55%,#090c18)}
.page{width:100%;max-width:520px;min-height:100vh;margin:auto;padding:17px 15px 35px}
.header{display:flex;align-items:center;justify-content:space-between;margin-bottom:27px}.header-title{font-size:21px;font-weight:800;letter-spacing:.5px}.header-button{width:37px;height:37px;border:1px solid #ffffff22;border-radius:50%;background:#ffffff0f;color:white;font-size:21px;display:flex;align-items:center;justify-content:center}
.tier-row{display:flex;align-items:center;justify-content:space-around;gap:5px;margin:5px 0 22px}.tier{width:55px;height:55px;background:transparent;border:0;display:flex;align-items:center;justify-content:center;opacity:.65;transition:.3s}.tier img{display:none}.tier.active{opacity:1;transform:translateY(-3px) scale(1.08);filter:drop-shadow(0 0 9px var(--level-color))}
.family-name{text-align:left;font-size:17px;font-weight:800;letter-spacing:1px;margin:8px 0;color:#f5e7c1}
.emblem-area{position:relative;display:flex;align-items:center;justify-content:center;min-height:205px;margin:4px 0 3px}.emblem{display:none}
.level-arrow{position:absolute;top:50%;transform:translateY(-50%);width:54px;height:72px;background:transparent;border:0;display:flex;align-items:center;justify-content:center;z-index:3}.level-arrow.left{left:5px}.level-arrow.right{right:5px}.arrow-symbol{width:21px;height:21px;border-top:3px solid var(--level-color);border-right:3px solid var(--level-color);filter:drop-shadow(0 0 5px var(--level-glow))}.left .arrow-symbol{transform:rotate(-135deg)}.right .arrow-symbol{transform:rotate(45deg)}.level-arrow:disabled{opacity:.25}
.sublevel-row{display:flex;justify-content:center;align-items:center;gap:30px;margin:7px 0 25px}.sublevel{background:transparent;border:0;color:#a7a4b5;font-size:20px;font-weight:800;padding:7px 2px}.sublevel.active{color:var(--level-color);text-shadow:0 0 7px var(--level-color),0 0 17px var(--level-glow);transform:scale(1.22)}
.section-card{background:linear-gradient(145deg,rgba(37,40,67,.92),rgba(19,23,41,.96));border:1px solid var(--level-glow);border-radius:16px;padding:17px 15px;margin-bottom:17px;box-shadow:0 7px 22px #0003}.section-heading{font-size:15px;font-weight:800;color:var(--level-color);letter-spacing:.6px;margin-bottom:17px}
.progress-info{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:#c3c1d0;margin-bottom:10px}.progress-track{width:100%;height:9px;background:#080d1a;border-radius:20px;overflow:hidden}.progress-fill{height:100%;border-radius:20px;background:linear-gradient(90deg,var(--level-color),#fff0bd);box-shadow:0 0 9px var(--level-glow)}.progress-bottom{display:flex;justify-content:space-between;gap:8px;margin-top:10px;font-size:11px;color:#aaa9bc}
.privilege-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:11px}.privilege{min-height:83px;border-radius:12px;padding:12px 10px;background:#ffffff09;border:1px solid #ffffff12;display:flex;flex-direction:column;justify-content:center;gap:7px}.privilege-name{font-size:11px;font-weight:800;color:#e8d5a8}.privilege-value{font-size:13px;color:white;font-weight:700}
@media(max-width:360px){.tier{width:48px;height:48px}.tier img{width:41px;height:41px}.emblem{width:150px;height:150px}.level-arrow{width:45px}.sublevel-row{gap:23px}}
</style></head><body><main class="page">
<header class="header"><button class="header-button" id="back" aria-label="Back">‹</button><div class="header-title">Family Level</div><button class="header-button" id="refresh" aria-label="Refresh">↻</button></header>
<div class="tier-row" id="tiers"></div>
<div class="family-name" id="familyName"></div>
<div class="emblem-area"><button class="level-arrow left" id="previous" aria-label="Previous level"><span class="arrow-symbol"></span></button><img class="emblem" id="emblem" alt="Family level emblem"><button class="level-arrow right" id="next" aria-label="Next level"><span class="arrow-symbol"></span></button></div>
<div class="sublevel-row" id="sublevels"></div>
<section class="section-card"><div class="section-heading">FAMILY PROGRESSION</div><div class="progress-info"><span>Current Progress</span><span id="percent"></span></div><div class="progress-track"><div class="progress-fill" id="fill"></div></div><div class="progress-bottom"><span id="current"></span><span id="target"></span></div></section>
<section class="section-card"><div class="section-heading">FAMILY PRIVILEGES</div><div class="privilege-grid" id="privileges"></div></section>
</main><script>
const d=${payload},tiers=['Bronze','Silver','Amethyst','Gold','Obsidian'],romans=['I','II','III','IV','V'],names=tiers.flatMap(t=>romans.map(r=>t+' '+r));let index=Math.max(0,names.indexOf(d.selectedLevel));
function send(type,value){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type,value}))}
function render(){const level=names[index],tier=tiers[Math.floor(index/5)],sub=index%5;const colors={Bronze:['#27d59b','rgba(39,213,155,.24)','#102d29'],Silver:['#66baff','rgba(102,186,255,.24)','#10243b'],Amethyst:['#b58aff','rgba(181,138,255,.24)','#281b42'],Gold:['#f4ca55','rgba(244,202,85,.24)','#302719'],Obsidian:['#ff9b45','rgba(255,155,69,.24)','#352017']}[tier];document.documentElement.style.setProperty('--level-color',colors[0]);document.documentElement.style.setProperty('--level-glow',colors[1]);document.documentElement.style.setProperty('--level-dark',colors[2]);
document.getElementById('tiers').innerHTML=tiers.map((t,i)=>'<button class="tier '+(i===Math.floor(index/5)?'active':'')+'" data-tier="'+i+'" aria-label="'+t+'"><img src="'+(d.tierIcons[t]||'')+'" alt="'+t+'"></button>').join('');
document.getElementById('familyName').textContent=d.familyName||'Your Family Name';document.getElementById('emblem').src=d.tierIcons[tier]||'';
document.getElementById('sublevels').innerHTML=romans.map((r,i)=>'<button class="sublevel '+(i===sub?'active':'')+'" data-sub="'+i+'">'+['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ'][i]+'</button>').join('');
document.getElementById('previous').disabled=index===0;document.getElementById('next').disabled=index===24;
document.getElementById('percent').textContent=Math.round(d.progress)+'%';document.getElementById('fill').style.width=d.progress+'%';document.getElementById('current').textContent='Current: '+d.total;document.getElementById('target').textContent='Target: '+d.target;
document.getElementById('privileges').innerHTML=d.cards.map(c=>'<div class="privilege"><div class="privilege-name">'+c[0]+'</div><div class="privilege-value">'+c[1]+'</div></div>').join('');
document.querySelectorAll('[data-tier]').forEach(b=>b.onclick=()=>{index=Number(b.dataset.tier)*5+index%5;render();send('SELECT',names[index])});document.querySelectorAll('[data-sub]').forEach(b=>b.onclick=()=>{index=Math.floor(index/5)*5+Number(b.dataset.sub);render();send('SELECT',names[index])});}
document.getElementById('previous').onclick=()=>{if(index>0){index--;render();send('SELECT',names[index])}};document.getElementById('next').onclick=()=>{if(index<24){index++;render();send('SELECT',names[index])}};
document.getElementById('back').onclick=()=>send('BACK','');document.getElementById('refresh').onclick=()=>send('REFRESH','');render();
</script></body></html>`,[payload,palette.color,palette.glow,palette.dark]);
 const onMessage=e=>{try{const m=JSON.parse(e.nativeEvent.data||'{}');if(m.type==='SELECT')onSelectLevel?.(m.value);if(m.type==='INFO')onInfo?.();if(m.type==='BACK')onBack?.();if(m.type==='REFRESH')onRefresh?.()}catch(_){}};
 return <View style={{width:'100%',height:920,backgroundColor:palette.dark}}>
  <WebView source={{html}} originWhitelist={['*']} javaScriptEnabled allowFileAccess allowFileAccessFromFileURLs onMessage={onMessage} scrollEnabled={false} bounces={false} style={{flex:1,backgroundColor:'transparent'}}/>
  <View pointerEvents="none" style={{position:'absolute',top:86,left:15,right:15,height:55,flexDirection:'row'}}>
   {ORDER.map(name=><View key={name} style={{flex:1,alignItems:'center',justifyContent:'center'}}><Image source={tierImageSources[name]} resizeMode="contain" style={{width:name===tier?52:48,height:name===tier?52:48}}/></View>)}
  </View>
  <View pointerEvents="none" style={{position:'absolute',top:203,left:0,right:0,height:205,alignItems:'center',justifyContent:'center'}}>
   <Image source={emblemSource} resizeMode="contain" style={{width:175,height:175}}/>
  </View>
 </View>;
}
