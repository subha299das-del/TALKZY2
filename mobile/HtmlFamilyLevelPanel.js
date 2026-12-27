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
export default function HtmlFamilyLevelPanel({variant='header',tier='Bronze',selectedLevel='Bronze I',familyName='',total=0,target=null,nextLevel=null,progress=0,privileges={},onSelectLevel,onInfo}) {
 const p=PALETTES[tier]||PALETTES.Bronze;
 const levels=['Bronze','Silver','Amethyst','Gold','Obsidian'];
 const roman=['I','II','III','IV','V'];
 const items=[
  {key:'member',title:'MEMBER',detail:'Limit: '+(privileges.member_limit??'Not configured'),icon:'<svg viewBox="0 0 100 80" width="68" height="58"><g fill="#eaffef" stroke="#0c633b" stroke-width="2"><circle cx="50" cy="17" r="10"/><circle cx="20" cy="28" r="7"/><circle cx="80" cy="28" r="7"/><path d="M31 67V51Q31 34 50 34Q69 34 69 51V67Z"/><path d="M4 66V51Q4 39 20 39Q29 39 33 46V66Z"/><path d="M67 46Q71 39 80 39Q96 39 96 51V66H67Z"/></g></svg>'},
  {key:'admin',title:'ADMIN',detail:'Limit: '+(privileges.admin_limit??'Not configured'),icon:'<svg viewBox="0 0 100 80" width="68" height="58"><circle cx="50" cy="17" r="11" fill="#f4d4b0" stroke="#8b542b" stroke-width="2"/><path d="M24 72V52Q24 34 50 34Q76 34 76 52V72Z" fill="#6c3c8e" stroke="#e9c56b" stroke-width="3"/><path d="M50 36L39 48L50 72L61 48Z" fill="#f0d8a0"/><path d="M42 36L50 46L58 36" fill="none" stroke="#e9c56b" stroke-width="3"/></svg>'},
  {key:'nameplate',title:'FAMILY NAMEPLATE',detail:'',icon:'✧'},
  {key:'flag',title:'FAMILY FLAG',detail:'',icon:'⚑'}
 ];
 const payload=JSON.stringify({levels,selectedLevel,familyName,total:Number(total||0).toLocaleString('en-IN'),target:target==null?'Not set':Number(target).toLocaleString('en-IN'),nextLevel,progress:Math.max(0,Math.min(1,Number(progress||0)))*100,items}).replace(/</g,'\\u003c');
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><style>
*{box-sizing:border-box}html,body{margin:0;width:100%;background:transparent;font-family:Arial,sans-serif;color:#fff}.wrap{background:${p.bg};padding:14px 16px 9px}.rail{position:relative;display:flex;justify-content:space-between;gap:2px}.rail:before{content:"";position:absolute;left:9%;right:9%;top:25px;height:3px;background:linear-gradient(90deg,#8d672d,#ffe7a0,#8d672d);box-shadow:0 0 7px #f4d37a}.tier{position:relative;z-index:1;width:20%;border:0;background:transparent;color:#ddd;text-align:center;padding:0 1px;font-size:10px;font-weight:900}.gem{margin:auto;width:49px;height:49px;border-radius:15px;border:1px solid #b99a50;background:#102318;display:flex;align-items:center;justify-content:center;font-size:22px;color:#f5dfa0;box-shadow:0 3px 8px #0008}.tier.active .gem{width:54px;height:54px;border:2px solid #fff0b0;background:${p.deep};color:${p.accent};box-shadow:0 0 13px ${p.accent}}.tier.active{color:#fff0a8}.tier span:last-child{display:block;margin-top:7px}.family{display:inline-block;margin-top:15px;padding:6px 12px;border-radius:6px;background:${p.accent};border:1px solid #ffe9a1;font-size:12px;font-weight:900;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.exp{margin:10px 20px 20px;padding:17px;border-radius:17px;background:${p.light};color:${p.text};position:relative}.info{position:absolute;right:12px;top:12px;width:23px;height:23px;border:1.5px solid ${p.text};border-radius:50%;background:transparent;color:${p.text};font-weight:900}.amount{font-size:21px;font-weight:900}.need{font-size:14px;font-weight:800;line-height:1.35;margin-top:7px;padding-right:10px}.track{height:12px;border-radius:10px;background:#fff;margin-top:13px;overflow:hidden}.fill{height:100%;border-radius:10px;background:${p.accent}}.nums{display:flex;justify-content:space-between;margin-top:5px;font-size:10px;font-weight:800}
.priv{position:relative;margin:30px 16px 24px;padding:30px 12px 16px;border-radius:18px;border:1px solid ${p.accent};background:${p.deep}}.ptitle{position:absolute;top:-17px;left:22%;right:22%;height:40px;border:2px solid ${p.accent};border-radius:10px;background:${p.bg};display:flex;align-items:center;justify-content:center;color:#ffe7a2;font-size:17px;font-weight:900}.cards{display:grid;grid-template-columns:1fr 1fr;gap:6px}.item{min-height:128px;text-align:center;padding:8px 3px}.art{width:82px;height:82px;margin:auto;border-radius:23px;border:2px solid #e7c96c;background:linear-gradient(145deg,${p.accent},${p.deep});box-shadow:inset 0 0 0 4px #ffffff20,0 5px 12px #0006;display:flex;align-items:center;justify-content:center;font-size:43px;color:#fff1bd;text-shadow:0 2px 5px #0008}.label{font-size:11px;color:#fff1c2;font-weight:900;letter-spacing:.7px;margin-top:8px}.detail{font-size:10px;color:#e6e7ed;margin-top:3px;font-weight:600}
</style></head><body><div id="root"></div><script>
const d=${payload};function send(type,value){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({type,value}))}
const root=document.getElementById('root');
if('${variant}'==='header'){
 root.innerHTML='<div class="wrap"><div class="rail">'+d.levels.map((v)=>'<button class="tier '+(v===d.selectedLevel.split(" ")[0]?'active':'')+'" data-tier="'+v+'"><span class="gem">'+({Bronze:'✦',Silver:'♛',Amethyst:'◆',Gold:'★',Obsidian:'⬟'}[v])+'</span><span>'+v+'</span></button>').join('')+'</div><div class="family">'+(d.familyName||'Family')+'</div></div>';
 root.querySelectorAll('[data-tier]').forEach(b=>b.addEventListener('click',()=>send('SELECT',b.dataset.tier+' I')));
}else{
 const next=d.nextLevel?'Experience needed for the '+d.nextLevel+' level':'Maximum family level reached';
 const need=d.target==='Not set'?'Experience needed for the next level is awaiting the confirmed target':next;
 root.innerHTML='<section class="exp"><button class="info" id="info">?</button><div class="amount">EXP: '+d.total+'</div><div class="need">'+need+'</div><div class="track"><div class="fill" style="width:'+d.progress+'%"></div></div><div class="nums"><span>'+d.total+'</span><span>'+d.target+'</span></div></section><section class="priv"><div class="ptitle">✦ PRIVILEGES ✦</div><div class="cards">'+d.items.map(i=>'<div class="item"><div class="art">'+i.icon+'</div><div class="label">'+i.title+'</div>'+(i.detail?'<div class="detail">'+i.detail+'</div>':'')+'</div>').join('')+'</div></section>';
 document.getElementById('info').addEventListener('click',()=>send('INFO',''));
}
</script></body></html>`,[payload,variant,p.bg,p.deep,p.accent,p.light,p.text]);
 const onMessage=e=>{try{const m=JSON.parse(e.nativeEvent.data||'{}');if(m.type==='SELECT')onSelectLevel?.(m.value);if(m.type==='INFO')onInfo?.()}catch(_){}};
 return <View style={{width:'100%',backgroundColor:variant==='header'?p.bg:'transparent',height:variant==='header'?115:390}}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled onMessage={onMessage} scrollEnabled={false} bounces={false} style={{flex:1,backgroundColor:'transparent'}}/></View>;
}
