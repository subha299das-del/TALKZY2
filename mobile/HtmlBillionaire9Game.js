import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Image } from 'react-native';
import { WebView } from 'react-native-webview';

const ART={
 J:Image.resolveAssetSource(require('./assets/J.png')).uri,
 Q:Image.resolveAssetSource(require('./assets/Q.png')).uri,
 K:Image.resolveAssetSource(require('./assets/K.png')).uri,
 A:Image.resolveAssetSource(require('./assets/A.png')).uri,
 E:Image.resolveAssetSource(require('./assets/Eagle.png')).uri,
 T:Image.resolveAssetSource(require('./assets/tiger.png')).uri,
 W:Image.resolveAssetSource(require('./assets/lion.png')).uri,
 C:Image.resolveAssetSource(require('./assets/Chest.png')).uri,
 F:Image.resolveAssetSource(require('./assets/Free.png')).uri,
 P:Image.resolveAssetSource(require('./assets/Jackpot.png')).uri
};
const SYMBOLS={J:'J',Q:'Q',K:'K',A:'A',E:'EAGLE',T:'TIGER',W:'LION · WILD',C:'CHEST',F:'FREE',P:'JACKPOT'};
const money=n=>Number(n||0).toLocaleString('en-IN');
const safe=value=>JSON.stringify(value??null).replace(/</g,'\\u003c');

export default function HtmlBillionaire9Game({grid,lineBet,balance,todayWins,busy,auto,message,winningCells,reelsSpinning,reelResult,compact,onSpin,onToggleAuto,onChangeBet,onOpenWallet,onMenu,freeSpinsRemaining=0}) {
 const ref=useRef(null);const [loaded,setLoaded]=useState(false);
 const data=safe({grid,lineBet,balance,todayWins,busy,auto,message,winningCells,reelsSpinning,reelResult,compact,freeSpinsRemaining,art:ART,symbols:SYMBOLS});
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
 *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#5a102b;color:#fff;font-family:Arial,sans-serif}
 body{background:radial-gradient(ellipse at 50% 10%,#a34b69 0,#6b1735 48%,#350818 100%)}
 #app{height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:4px 8px 10px;overflow:hidden}
 .top{height:62px;min-height:50px;display:flex;align-items:center;justify-content:center;position:relative;border-bottom:1px solid #e7a9bf}
 .eyebrow{font-family:Georgia,serif;font-size:9px;letter-spacing:4px;color:#e7c5a0;text-align:center}.brand{font:900 clamp(25px,7vw,36px) Georgia,serif;letter-spacing:1.5px;color:#ffe39a;text-shadow:0 3px 9px #4a001b}
 button{font-family:Arial,sans-serif;cursor:pointer}
 .menu{position:absolute;right:1px;top:6px;width:36px;height:38px;border:1.5px solid #d7e0e8;border-radius:11px;background:#7d2443;color:#ffe99a;font-size:26px;font-weight:900}
 .balances{display:flex;gap:7px;margin:5px 0 7px}.balance{height:42px;flex:1;min-width:0;border:2px solid #d7e0e8;border-radius:13px;background:#7b1c3c;display:flex;align-items:center;justify-content:center;color:#f5f8fb;font-size:clamp(14px,4vw,20px);font-weight:900;box-shadow:0 4px 10px #0004}.wins{background:#842548;border-color:#aab8c5}
 .reelFrame{width:min(100%,calc(100vw - 18px),calc(100vh - 340px));aspect-ratio:1;max-height:100%;min-height:0;align-self:center;border:5px solid #ffd700;border-radius:20px;padding:6px;background:linear-gradient(145deg,#55152c,#310617);box-shadow:0 8px 22px #dce8f266;display:flex;gap:4px;position:relative;overflow:hidden}
 .reelFrame:before{content:'';position:absolute;top:3px;left:10px;right:10px;height:14px;border-radius:12px;background:#ffffff2e;z-index:2;pointer-events:none}
 .col{flex:1;min-width:0;display:grid;grid-template-rows:repeat(3,minmax(0,1fr));gap:4px;overflow:hidden}
 .cell{position:relative;min-height:0;border:3px solid #f1a6c1;border-radius:12px;background:linear-gradient(145deg,#811c42,#4a0d25);display:flex;align-items:center;justify-content:center;padding:4px;overflow:hidden;box-shadow:inset 0 0 0 1px #e9c87988,0 3px 6px #0006}
 .cell.animal{border-color:#e8b84e;background:linear-gradient(145deg,#087147,#06452f)}.cell img{width:94%;height:88%;object-fit:contain;filter:drop-shadow(0 3px 3px #0006)}
 .cell.wild:after{content:'WILD';position:absolute;bottom:1px;left:0;right:0;text-align:center;color:#ffe65a;font-size:clamp(8px,2.6vw,14px);font-weight:900;text-shadow:0 2px 4px #5a1700}
 .cell.win{border-color:#fff2a0;box-shadow:0 0 15px #ffd700,inset 0 0 10px #ffd70088;animation:winPulse .42s ease-in-out infinite alternate}
 .spinning .cell img{animation:reelBlur .18s linear infinite alternate;filter:blur(1px) brightness(1.25)}
 .stats{height:54px;min-height:43px;display:flex;gap:5px;margin-top:7px}.stat{flex:1;min-width:0;border:2px solid #e7bfd0;border-radius:12px;background:#842548;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 4px 9px #0004}.stat small{font-size:clamp(7px,2.3vw,9px);font-weight:900;color:#d4dee7}.stat b{font-size:clamp(14px,4.8vw,21px);color:#f4f8fc;white-space:nowrap}
 .bet{height:43px;min-height:38px;margin-top:5px;border:2px solid #ffd4a0;border-radius:14px;background:#842548;display:flex;align-items:center;justify-content:space-around;box-shadow:0 4px 10px #0004}.bet button{width:38px;height:34px;border:2px solid #f3c5d5;border-radius:18px;background:#a63a5c;color:#fff;font-size:24px;font-weight:900}.bet strong{font-size:clamp(19px,6vw,27px);color:#fff0a8}
 .actions{display:flex;gap:8px;margin-top:6px;margin-bottom:8px}.actions button{flex:1;height:43px;border:2px solid #d7e0e8;border-radius:12px;background:#8a294a;color:#fff4c2;font-size:14px;font-weight:900;letter-spacing:.8px;box-shadow:0 5px 10px #0005}.actions .spin{background:linear-gradient(#d76a88,#a82e57);border-color:#fff0c5}.actions button:disabled{opacity:.48}
 .message{height:18px;min-height:15px;text-align:center;color:#ffdf8d;font-size:11px;font-weight:900;letter-spacing:.5px;overflow:hidden}
 @keyframes winPulse{to{transform:scale(1.035);filter:brightness(1.3)}}@keyframes reelBlur{to{transform:translateY(3px);opacity:.75}}
 </style></head><body><main id="app"></main><script>
 let d={};const app=document.getElementById('app');const send=(action,value)=>window.ReactNativeWebView?.postMessage(JSON.stringify({action,value}));
 const fmt=n=>Number(n||0).toLocaleString('en-IN');
 const cell=(id,r,c)=>'<div class="cell '+(['E','T','W'].includes(id)?'animal ':'')+(id==='W'?'wild ':'')+((d.winningCells||[]).some(p=>Number(p[0])===r&&Number(p[1])===c)?'win':'')+'"><img src="'+(d.art[id]||'')+'" alt="'+(d.symbols[id]||id)+'">'+(id==='W'?'<small style="position:absolute;bottom:1px;color:#ffe65a;font-weight:900;font-size:9px">WILD</small>':'')+'</div>';
 const render=()=>{const matrix=d.reelResult||d.grid||[['J','Q','K'],['A','E','T'],['W','C','F']];app.innerHTML='<header class="top"><div><div class="eyebrow">JACKPOT SLOTS</div><div class="brand">✦ BILLIONAIRE 9 ✦</div></div><button class="menu" data-a="menu">⋮</button></header><div class="balances"><button class="balance" data-a="wallet">🪙 '+(d.balance===null?'—':fmt(d.balance))+'</button><div class="balance wins">🏆 '+(d.todayWins===null?'—':fmt(d.todayWins))+'</div></div><section class="reelFrame '+(d.reelsSpinning?'spinning':'')+'">'+[0,1,2].map(c=>'<div class="col">'+[0,1,2].map(r=>cell(matrix[r][c],r,c)).join('')+'</div>').join('')+'</section><div class="stats"><div class="stat"><small>PAYLINES</small><b>27</b></div><div class="stat"><small>TOTAL SPIN COST</small><b>'+(Number(d.freeSpinsRemaining||0)>0?'FREE':fmt(Number(d.lineBet||0)*27))+'</b></div><div class="stat"><small>WIN</small><b>'+(String(d.message||'').startsWith('WIN ')?d.message.slice(4):'0')+'</b></div></div><div class="bet"><button data-a="minus" '+(d.busy||Number(d.freeSpinsRemaining||0)>0?'disabled':'')+'>−</button><strong>'+fmt(d.lineBet)+'</strong><button data-a="plus" '+(d.busy||Number(d.freeSpinsRemaining||0)>0?'disabled':'')+'>＋</button></div><div class="message">'+String((Number(d.freeSpinsRemaining||0)>0?'🎟️ FREE SPINS LEFT: '+d.freeSpinsRemaining+' · ':'')+(d.message||'')).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</div><div class="actions"><button data-a="auto" '+(d.busy&&!d.auto?'disabled':'')+'>'+(d.auto?'STOP AUTO':'AUTO')+'</button><button class="spin" data-a="spin" '+(d.busy?'disabled':'')+'>'+(d.busy?'SPINNING':'SPIN')+'</button></div>';};
 window.updateData=next=>{d=next||{};render()};app.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const a=b.dataset.a;if(a==='minus')send('BET',-10);else if(a==='plus')send('BET',10);else send(a.toUpperCase())});
 </script></body></html>`,[]);
 useEffect(()=>{if(loaded)ref.current?.injectJavaScript(`window.updateData&&window.updateData(${data});true;`);},[data,loaded]);
 return <View style={{flex:1,minHeight:0}}><WebView ref={ref} source={{html}} onLoadEnd={()=>setLoaded(true)} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false} bounces={false} allowFileAccess allowFileAccessFromFileURLs androidLayerType="software" showsVerticalScrollIndicator={false} onMessage={e=>{try{const m=JSON.parse(e.nativeEvent.data);if(m.action==='WALLET')onOpenWallet?.();else if(m.action==='MENU')onMenu?.();else if(m.action==='AUTO')onToggleAuto?.();else if(m.action==='SPIN')onSpin?.();else if(m.action==='BET')onChangeBet?.(m.value);}catch{}}} style={{flex:1,backgroundColor:'transparent'}} /></View>;
}
