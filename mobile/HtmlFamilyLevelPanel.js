import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const PALETTES={
 Bronze:{bg:'#00200B',deep:'#003A12',accent:'#35B94B',light:'#D7F8E7',text:'#126B20'},
 Silver:{bg:'#071426',deep:'#17283F',accent:'#5C9DDE',light:'#DCEAFF',text:'#285B9C'},
 Amethyst:{bg:'#21003D',deep:'#3D075C',accent:'#B65BEA',light:'#F2D9FF',text:'#7931C8'},
 Gold:{bg:'#321300',deep:'#5B2100',accent:'#F3A33A',light:'#FFE2D4',text:'#D6532F'},
 Obsidian:{bg:'#281006',deep:'#572006',accent:'#F28B32',light:'#FFE0C2',text:'#A9430C'}
};
const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export default function HtmlFamilyLevelPanel({variant='header',tier='Bronze',selectedLevel='Bronze I',familyName='',total=0,target=null,nextLevel=null,progress=0,privileges={},tierIcons={},onSelectLevel,onInfo}) {
 const p=PALETTES[tier]||PALETTES.Bronze;
 const levels=['Bronze','Silver','Amethyst','Gold','Obsidian'];
 const cards=[
  {key:'member_limit',title:'MEMBERS',value:privileges.member_limit==null?'—':Number(privileges.member_limit).toLocaleString('en-IN'),art:'member'},
  {key:'admin_limit',title:'ADMINS',value:privileges.admin_limit==null?'—':Number(privileges.admin_limit).toLocaleString('en-IN'),art:'admin'},
  {key:'spin_jackpot',title:'SPIN JACKPOT',value:privileges.spin_jackpot==null?'—':Number(privileges.spin_jackpot).toLocaleString('en-IN')+' Gold',art:'jackpot'},
  {key:'daily_spin_count',title:'DAILY SPINS',value:privileges.daily_spin_count==null?'—':Number(privileges.daily_spin_count).toLocaleString('en-IN')+' spins',art:'spins'},
  {key:'nameplate',title:'FAMILY NAMEPLATE',value:privileges.nameplate?'Unlocked':'—',art:'nameplate'},
  {key:'flag',title:'FAMILY FLAG',value:privileges.flag?'Unlocked':'—',art:'flag'}
 ];
 const payload=JSON.stringify({levels,selectedLevel,familyName:esc(familyName),tierIcons,total:Number(total||0).toLocaleString('en-IN'),target:target==null?'Not configured':Number(target).toLocaleString('en-IN'),nextLevel,progress:Math.max(0,Math.min(1,Number(progress||0)))*100,cards}).replace(/</g,'\\u003c');
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>
*{box-sizing:border-box}html,body{margin:0;width:100%;background:transparent;font-family:Arial,sans-serif;color:#fff}.wrap{background:${p.bg};padding:14px 14px 10px}.rail{position:relative;display:flex;justify-content:space-between;gap:3px}.rail:before{content:"";position:absolute;left:9%;right:9%;top:25px;height:3px;background:linear-gradient(90deg,#8d672d,#ffe7a0,#8d672d);box-shadow:0 0 7px #f4d37a}.tier{position:relative;z-index:1;width:20%;min-width:0;border:0;background:transparent;color:#ddd;text-align:center;padding:0 1px;font-size:10px;font-weight:900}.gem{margin:auto;width:45px;height:45px;border-radius:14px;border:1px solid #b99a50;background:linear-gradient(145deg,#1a3326,#0a1710);display:flex;align-items:center;justify-content:center;font-size:21px;color:#f5dfa0;box-shadow:0 3px 8px #0008;overflow:hidden}.gem img{width:100%;height:100%;object-fit:contain;display:block}.tier.active .gem{width:51px;height:51px;border:2px solid #fff0b0;background:${p.deep};color:${p.accent};box-shadow:0 0 13px ${p.accent}}.tier.active{color:#fff0a8}.tier span:last-child{display:block;margin-top:7px}.family{display:inline-block;margin-top:13px;padding:6px 12px;border-radius:7px;background:linear-gradient(100deg,${p.deep},${p.accent});border:1px solid #ffe9a1;font-size:12px;font-weight:900;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 3px 10px #0005}
.levels{display:flex;gap:6px;margin-top:12px;padding:8px 7px 2px;border-top:1px solid #ffffff22}
.levelbtn{flex:1;min-width:0;border:1px solid #ffffff30;border-radius:9px;padding:8px 2px;background:#07140f;color:#c9d6ce;font-size:11px;font-weight:900}
.levelbtn.active{background:linear-gradient(145deg,${p.accent},${p.deep});border-color:#fff0b0;color:#fff8df;box-shadow:0 0 10px ${p.accent}88, inset 0 0 8px #fff3}
.level-caption{margin-top:9px;color:#b8c9bd;font-size:9px;letter-spacing:1.4px;font-weight:900;text-align:center}

.exp{position:relative;margin:12px 14px 20px;padding:17px;border-radius:17px;background:linear-gradient(145deg,${p.light},#fff);color:${p.text};box-shadow:0 7px 18px #0003}.info{position:absolute;right:12px;top:12px;width:25px;height:25px;border:1.5px solid ${p.text};border-radius:50%;background:transparent;color:${p.text};font-weight:900;font-size:14px}.eyebrow{font-size:10px;letter-spacing:1.3px;font-weight:900;opacity:.72}.amount{font-size:22px;font-weight:900;margin-top:5px;padding-right:34px}.need{font-size:13px;font-weight:800;line-height:1.4;margin-top:7px;padding-right:10px}.track{height:11px;border-radius:10px;background:#ffffffc9;margin-top:13px;overflow:hidden;box-shadow:inset 0 1px 3px #0002}.fill{height:100%;border-radius:10px;background:linear-gradient(90deg,${p.accent},${p.deep});box-shadow:0 0 8px ${p.accent}}.nums{display:flex;justify-content:space-between;gap:8px;margin-top:6px;font-size:10px;font-weight:800}
.priv{position:relative;margin:30px 12px 24px;padding:29px 10px 13px;border-radius:18px;border:1px solid ${p.accent};background:linear-gradient(145deg,${p.deep},${p.bg});box-shadow:0 8px 20px #0004}.ptitle{position:absolute;top:-17px;left:22%;right:22%;min-height:38px;border:2px solid ${p.accent};border-radius:10px;background:${p.bg};display:flex;align-items:center;justify-content:center;color:#ffe7a2;font-size:15px;font-weight:900;letter-spacing:1px;box-shadow:0 3px 10px #0005}.cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.item{min-width:0;min-height:124px;text-align:center;padding:7px 2px 5px;border-radius:12px;background:#ffffff08;border:1px solid #ffffff14}.art{width:72px;height:65px;margin:auto;display:flex;align-items:center;justify-content:center;font-size:33px;color:#fff1bd}.art svg{width:72px;height:65px;overflow:visible}.art svg.memberRole{filter:drop-shadow(0 0 5px #45d987)}.label{font-size:9px;color:#fff1c2;font-weight:900;letter-spacing:.45px;margin-top:5px;line-height:1.2}.detail{font-size:10px;color:#e6e7ed;margin-top:4px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}
@media(max-width:340px){.cards{gap:3px}.item{min-height:116px;padding-left:1px;padding-right:1px}.label{font-size:8px}.detail{font-size:9px}.art,.art svg{width:62px}}
</style></head><body><div id="root"></div><script>
const d=${payload};function send(type,value){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type,value}))}
const member='<svg class="memberRole" viewBox="0 0 120 92"><defs><linearGradient id="m" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset=".55" stop-color="#c9f5d6"/><stop offset="1" stop-color="#58bd82"/></linearGradient></defs><g fill="url(#m)" stroke="#dffff0" stroke-width="1.3"><circle cx="60" cy="18" r="12"/><circle cx="22" cy="30" r="9"/><circle cx="98" cy="30" r="9"/><path d="M34 86V62Q34 39 60 39Q86 39 86 62V86Z"/><path d="M3 84V62Q3 44 22 44Q36 44 40 57V84Z"/><path d="M80 57Q84 44 98 44Q117 44 117 62V84H80Z"/></g></svg>';
const admin='<svg viewBox="0 0 100 92"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#e7c8ff"/></linearGradient><linearGradient id="j" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe9a0"/><stop offset="1" stop-color="#b47b24"/></linearGradient></defs><circle cx="50" cy="18" r="13" fill="url(#a)" stroke="#fff" stroke-width="1.5"/><path d="M20 88V59Q20 39 50 39Q80 39 80 59V88Z" fill="#70409a" stroke="#e9c56b" stroke-width="2.5"/><path d="M35 41L50 55L65 41L72 88H28Z" fill="#8b5bb0"/><path d="M35 41L50 55L43 68L29 48Z M65 41L50 55L57 68L71 48Z" fill="url(#j)"/><path d="M50 55L57 68L50 84L43 68Z" fill="#f7e2a3"/><path d="M43 68H57" stroke="#fff0bd" stroke-width="2"/></svg>';
const arts={member,admin,jackpot:'✦',spins:'⟳',nameplate:'▱',flag:'⚑'};
const root=document.getElementById('root');
if('${variant}'==='header'){
 root.innerHTML='<div class="wrap"><div class="rail">'+d.levels.map(v=>'<button class="tier '+(v===d.selectedLevel.split(" ")[0]?'active':'')+'" data-tier="'+v+'"><span class="gem">'+(d.tierIcons&&d.tierIcons[v]?'<img src="'+d.tierIcons[v]+'" alt="">':({Bronze:'✦',Silver:'♛',Amethyst:'◆',Gold:'★',Obsidian:'⬟'}[v]))+'</span><span>'+v+'</span></button>').join('')+'</div><div class="family">'+(d.familyName||'Family')+'</div><div class="level-caption">CHOOSE FAMILY LEVEL</div><div class="levels">'+['I','II','III','IV','V'].map(v=>'<button class="levelbtn '+(d.selectedLevel.endsWith(" "+v)?'active':'')+'" data-level="'+v+'">'+({I:'Ⅰ',II:'Ⅱ',III:'Ⅲ',IV:'Ⅳ',V:'Ⅴ'}[v])+'</button>').join('')+'</div></div>';
 root.querySelectorAll('[data-tier]').forEach(b=>b.addEventListener('click',()=>send('SELECT',b.dataset.tier+' '+(d.selectedLevel.split(" ")[1]||'I'))));
 root.querySelectorAll('[data-level]').forEach(b=>b.addEventListener('click',()=>send('SELECT',d.selectedLevel.split(" ")[0]+' '+b.dataset.level)));
}else{
 const next=d.nextLevel?'Next level: '+d.nextLevel:'Highest family level';
 const need=d.target==='Not configured'?'This level target has not been configured.':next+' · Target: '+d.target+' Gold';
 root.innerHTML='<section class="exp"><button class="info" id="info" aria-label="Family EXP rules">i</button><div class="eyebrow">FAMILY PROGRESSION</div><div class="amount">EXP: '+d.total+' Gold</div><div class="need">'+need+'</div><div class="track"><div class="fill" style="width:'+d.progress+'%"></div></div><div class="nums"><span>Current: '+d.total+'</span><span>Target: '+d.target+'</span></div></section><section class="priv"><div class="ptitle">✦ PRIVILEGES ✦</div><div class="cards">'+d.cards.map(i=>'<div class="item"><div class="art">'+(arts[i.art]||'✦')+'</div><div class="label">'+i.title+'</div><div class="detail">'+i.value+'</div></div>').join('')+'</div></section>';
 document.getElementById('info').addEventListener('click',()=>send('INFO',''));
}
</script></body></html>`,[payload,variant,p.bg,p.deep,p.accent,p.light,p.text]);
 const onMessage=e=>{try{const m=JSON.parse(e.nativeEvent.data||'{}');if(m.type==='SELECT')onSelectLevel?.(m.value);if(m.type==='INFO')onInfo?.()}catch(_){}};
 return <View style={{width:'100%',backgroundColor:variant==='header'?p.bg:'transparent',height:variant==='header'?174:variant==='footer'?540:112}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled allowFileAccess allowFileAccessFromFileURLs onMessage={onMessage} scrollEnabled={false} bounces={false} style={{flex:1,backgroundColor:'transparent'}}/></View>;
}
