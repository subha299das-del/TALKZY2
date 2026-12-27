import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Image } from 'react-native';
import { WebView } from 'react-native-webview';

const ASSETS={
 background:Image.resolveAssetSource(require('./assets/lucky 777 background.png')).uri,
 SEVEN:Image.resolveAssetSource(require('./assets/7. lucky 777.png')).uri,
 BELL:Image.resolveAssetSource(require('./assets/bell.png')).uri,
 DIAMOND:Image.resolveAssetSource(require('./assets/diamond.png')).uri,
 WATERMELON:Image.resolveAssetSource(require('./assets/watermelon.png')).uri,
 GRAPES:Image.resolveAssetSource(require('./assets/grapes.png')).uri,
 MANGO:Image.resolveAssetSource(require('./assets/mango.png')).uri,
 CHERRY:Image.resolveAssetSource(require('./assets/cherry.png')).uri
};
const BET_OPTIONS=[1000,5000,10000,50000,100000,500000,1000000,5000000];
const safe=value=>JSON.stringify(value??null).replace(/</g,'\\u003c');

export default function HtmlLucky777Game({balance,todayWin,topWinners,activePlayers,win,bet,grid,spinning,auto,history,help,historyOpen,muted,reelResult,winningLines,coinBurst,onSpin,onToggleAuto,onChangeBet,onOpenWallet,onHistory,onToggleMute,onHelp,onClose,onCloseHistory,onCloseHelp}) {
 const ref=useRef(null);const [loaded,setLoaded]=useState(false);
 const data=safe({balance,todayWin,topWinners,activePlayers,win,bet,grid,spinning,auto,history,help,historyOpen,muted,reelResult,winningLines,coinBurst,assets:ASSETS});
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
 *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#001f0d;color:#fff;font-family:Arial,sans-serif}
 #game{height:100%;width:100%;position:relative;overflow:hidden;background-image:var(--bg);background-size:100% 100%;background-position:center}
 button{border:0;cursor:pointer;font-family:Arial,sans-serif;color:#fff;font-weight:900}
 .balance{position:absolute;left:16.7%;top:15.1%;width:26.4%;height:4.2%;border:2px solid #c99b35;border-radius:30px;background:#00431f;color:#fff4b0;font-size:clamp(11px,3.2vw,20px);display:flex;align-items:center;justify-content:center}
 .winners{position:absolute;left:25.4%;top:20.8%;width:67.7%;height:12%;background:#00351d;border-radius:12px;z-index:5;padding:1%;display:flex;flex-direction:column}
 .winhead{display:flex;justify-content:space-between;align-items:center;color:#ffe7a0;font-size:clamp(8px,2.3vw,15px);font-weight:900}
 .players{flex:1;display:flex;justify-content:space-evenly;align-items:center;min-height:0}.player{width:31%;display:flex;flex-direction:column;align-items:center;min-width:0}.avatar{width:min(15vw,58px);height:min(15vw,58px);border-radius:50%;border:2px solid #c99b45;background:#15512d;object-fit:cover}.pname{font-size:clamp(8px,2.1vw,14px);font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:95%;margin-top:3px}
 .tools{position:absolute;top:14%;height:6%;display:flex;z-index:8}.tools button{flex:1;background:transparent;color:#fff;font-size:clamp(15px,5vw,25px)}
 .reels{position:absolute;left:11.2%;top:35.2%;width:77.7%;height:35.2%;border:5px solid #d9a83d;border-radius:16px;background:#052f20;overflow:hidden;display:grid;grid-template-columns:repeat(3,1fr);gap:2px;box-shadow:0 0 12px #f9d66b}
 .reel{display:grid;grid-template-rows:repeat(3,1fr);gap:2px;min-width:0;background:#fffdf5;padding:2px}
 .cell{display:flex;align-items:center;justify-content:center;overflow:hidden;border:1px solid #c89a43;background:#fffdf5;min-height:0}
 .cell img{width:94%;height:94%;object-fit:contain}
 .reels.spinning .cell img{animation:reelSpin .13s linear infinite;filter:blur(1px) brightness(1.2)}
 .reels.spinning .reel:nth-child(1) .cell img{animation-delay:0ms}.reels.spinning .reel:nth-child(2) .cell img{animation-delay:25ms}.reels.spinning .reel:nth-child(3) .cell img{animation-delay:50ms}
 @keyframes reelSpin{0%{transform:translateY(-14%);opacity:.6}100%{transform:translateY(14%);opacity:1}}
 .stats{position:absolute;left:7%;top:75.8%;width:87%;height:5.5%;display:grid;grid-template-columns:repeat(3,1fr);gap:2%}
 .stat{border:2px solid #b88a2b;border-radius:9px;background:#00351d;display:flex;align-items:center;justify-content:center;color:#fff4b0;font-weight:900;font-size:clamp(10px,3vw,18px);white-space:nowrap;overflow:hidden}
 .bet{position:absolute;left:6%;top:81.8%;width:44%;height:11%;display:flex;align-items:center;justify-content:space-around;color:#fff1a0;font-size:clamp(13px,4vw,24px);font-weight:900}
 .bet button{height:42%;width:30%;border:2px solid #d5b75e;border-radius:20px;background:#075b31;font-size:clamp(17px,5vw,25px)}button:disabled{opacity:.35}
 .actions{position:absolute;right:5%;top:82%;width:47%;height:11%;display:flex;gap:3%;align-items:center}
 .actions button{height:58%;flex:1;border:2px solid #f6d987;border-radius:14px;background:linear-gradient(#167441,#00401f);font-size:clamp(11px,3vw,17px);box-shadow:0 3px 7px #0007}
 .actions .spin{background:linear-gradient(#f0c64f,#9d6511);color:#351e00}
 .burst{position:absolute;left:76%;top:75%;z-index:20;animation:fly .9s ease-in forwards;font-size:22px;pointer-events:none}
 @keyframes fly{to{transform:translate(-55vw,-55vh) scale(.3);opacity:0}}
 .overlay{position:absolute;inset:8% 3%;z-index:50;border:2px solid #ffd94f;border-radius:17px;background:#004d25;padding:14px;display:flex;flex-direction:column;box-shadow:0 8px 25px #0009}
 .overlay h2{margin:0 34px 12px 0;text-align:center;color:#fff3a0;font-size:18px}
 .close{position:absolute;right:7px;top:5px;width:34px;height:34px;border-radius:50%;background:#8b1e1e;border:1px solid #ffd94f;font-size:23px}
 .scroll{overflow:auto;min-height:0;flex:1}.entry{background:#075b31;border-radius:9px;padding:10px;margin-bottom:7px;font-size:12px}
 .entry .line{display:flex;justify-content:space-between;margin-top:5px}
 .ruleline{display:flex;align-items:center;justify-content:space-between;background:#075b31;border-radius:10px;padding:8px;margin-bottom:7px;font-size:11px}
 .cells{display:flex;gap:3px}.dot{width:clamp(14px,5vw,23px);height:clamp(14px,5vw,23px);border-radius:4px;background:#123f2a;border:1px solid #6e9a76;display:grid;place-items:center}.dot.on{background:#ffd94f;border-color:#fff1a3;color:#4a2600}
 .pay{display:flex;align-items:center;background:#075b31;border-radius:9px;padding:6px 10px;margin-bottom:5px;font-size:12px}.pay img{width:34px;height:30px;object-fit:contain;margin-right:10px}.pay b{margin-left:auto;color:#ffd94f;font-size:14px}
 .muted{opacity:.4}
 </style></head><body><main id="game"></main><script>
 let d={};const root=document.getElementById('game');const send=a=>window.ReactNativeWebView?.postMessage(a);const fmt=n=>Number(n||0).toLocaleString('en-IN');
 const symbols=['SEVEN','BELL','DIAMOND','WATERMELON','GRAPES','MANGO','CHERRY'];
 const names={SEVEN:'777',BELL:'BELL',DIAMOND:'DIAMOND',WATERMELON:'WATERMELON',GRAPES:'GRAPES',MANGO:'MANGO',CHERRY:'CHERRY'};
 const render=()=>{const g=d.reelResult||d.grid||[['GRAPES','BELL','DIAMOND'],['CHERRY','CHERRY','CHERRY'],['WATERMELON','MANGO','SEVEN']];const safeGrid=Array.isArray(g)&&g.length===3?g:[['SEVEN','BELL','DIAMOND'],['CHERRY','CHERRY','CHERRY'],['WATERMELON','MANGO','GRAPES']];
 root.style.setProperty('--bg','url("'+d.assets.background+'")');
 const lineSvg=(d.winningLines||[]).map(entry=>{const n=String(entry?.line||'');const paths={top:'M 10 16 L 290 16',middle:'M 10 50 L 290 50',bottom:'M 10 84 L 290 84',diagonal_down:'M 10 10 L 290 90',diagonal_up:'M 10 90 L 290 10'};return paths[n]?'<path d=\"'+paths[n]+'\"/>':''}).join('');const reels='<section class="reels '+(d.spinning?'spinning':'')+'">'+[0,1,2].map(c=>'<div class="reel">'+[0,1,2].map(r=>'<div class="cell"><img src="'+(d.assets[safeGrid[r]?.[c]]||d.assets.SEVEN)+'"></div>').join('')+'</div>').join('')+(lineSvg?'<svg viewBox=\"0 0 300 100\" preserveAspectRatio=\"none\" style=\"position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5;overflow:visible\"><g fill=\"none\" stroke=\"#fff13a\" stroke-width=\"2.3\" stroke-linecap=\"round\" style=\"filter:drop-shadow(0 0 4px #fff13a)\">'+lineSvg+'</g></svg>':'')+'</section>';
 const winners='<section class="winners"><div class="winhead"><span>TOP 3 WINNERS</span><span>PLAYING NOW: '+fmt(d.activePlayers)+'</span></div><div class="players">'+[0,1,2].map(i=>{const p=d.topWinners?.[i],name=p?.display_name||p?.name||'—',avatar=p?.avatar_url||p?.dp_url||p?.avatar;const img=avatar&&/^https?:\/\//i.test(avatar)?'<img class="avatar" src="'+avatar+'">':'<div class="avatar" style="display:grid;place-items:center;color:#fff1b0;font-size:20px">'+(p?String(name).slice(0,1).toUpperCase():'—')+'</div>';return '<div class="player">'+img+'<span class="pname">'+String(name).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</span></div>'}).join('')+'</div></section>';
 const disabled=d.spinning||d.auto?'disabled':'';
 root.innerHTML='<button class="balance" data-a="wallet">'+fmt(d.balance)+'  ◉</button>'+winners+'<div class="tools" style="left:59%;width:39%"><button data-a="history" '+(d.auto?'disabled':'')+'>◷</button><button data-a="mute" '+(d.auto?'disabled':'')+'>'+(d.muted?'◖':'◖))')+'</button><button data-a="help" '+(d.auto?'disabled':'')+'>ⓘ</button><button data-a="close">×</button></div>'+reels+'<div class="stats"><div class="stat">LINES 5</div><div class="stat">TODAY '+fmt(d.todayWin)+'</div><div class="stat">WIN '+fmt(d.win)+'</div></div><div class="bet"><button data-a="minus" '+disabled+'>−</button><span>'+fmt(d.bet)+'</span><button data-a="plus" '+disabled+'>＋</button></div><div class="actions"><button data-a="auto">'+(d.auto?'STOP AUTO':'AUTO')+'</button><button class="spin" data-a="spin" '+(d.spinning?'disabled':'')+'>'+(d.spinning?'SPINNING':'SPIN')+'</button></div>'+(d.coinBurst?Array.from({length:6},(_,i)=>'<span class="burst" style="animation-delay:'+i*80+'ms">🪙</span>').join(''):'')+(d.historyOpen?historyHtml():'')+(d.help?helpHtml():'');
 };
 const historyHtml=()=>'<section class="overlay"><button class="close" data-a="history-close">×</button><h2>Lucky 777 History</h2><div class="scroll">'+(d.history?.length?d.history.slice(0,50).map(h=>'<div class="entry">'+String(h.created_at||h.date||'Spin')+'<div class="line"><span>Bet: '+fmt(h.amount||h.bet)+'</span><b>Win: '+fmt(h.payout||h.win)+'</b></div></div>').join(''):'<p style="text-align:center">No spins recorded yet.</p>')+'</div></section>';
 const helpHtml=()=>{const lines=[['Line 1 · Top',[0,1,2]],['Line 2 · Middle',[3,4,5]],['Line 3 · Bottom',[6,7,8]],['Line 4 · Diagonal ↘',[0,4,8]],['Line 5 · Diagonal ↗',[6,4,2]]];const pays=[['SEVEN','777','200×'],['BELL','3 Bells','60×'],['DIAMOND','3 Diamonds','20×'],['WATERMELON','3 Watermelons','10×'],['GRAPES','3 Grapes','6×'],['MANGO','3 Mangoes','3×'],['CHERRY','3 Cherries','1×'],['CHERRY','2 Cherries + ANY','0.6×']];return '<section class="overlay"><button class="close" data-a="help-close">×</button><h2>Lucky 777 Rules</h2><div class="scroll"><h3 style="color:#fff3a0">LINE DIAGRAMS</h3>'+lines.map(([n,idx])=>'<div class="ruleline"><b>'+n+'</b><div class="cells">'+Array.from({length:9},(_,i)=>'<span class="dot '+(idx.includes(i)?'on':'')+'">'+(idx.includes(i)?'●':'·')+'</span>').join('')+'</div></div>').join('')+'<h3 style="color:#fff3a0;margin-top:12px">SYMBOL — MULTIPLIER</h3>'+pays.map(([sym,label,m])=>'<div class="pay"><img src="'+d.assets[sym]+'"><span>'+label+'</span><b>'+m+'</b></div>').join('')+'<p style="font-size:12px;line-height:1.5">Each winning payline uses the full spin bet. If multiple paylines win, add their payouts together. Three Cherries pays 1× and takes precedence over the two Cherries + ANY rule. All results and payouts are confirmed by the secure game service.</p><p style="font-size:12px;line-height:1.5">Spin animation lasts 10 seconds. Left reel stops first, then middle, then right. The symbols shown when the reels stop remain unchanged during the win announcement.</p></div></section>'};
 root.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const a=b.dataset.a;if(a==='minus')send('BET:-1');else if(a==='plus')send('BET:1');else send(a.toUpperCase())});
 window.updateData=next=>{d=next||{};render()};
 </script></body></html>`,[]);
 useEffect(()=>{if(loaded)ref.current?.injectJavaScript(`window.updateData&&window.updateData(${data});true;`);},[data,loaded]);
 return <View style={{flex:1,minHeight:0}}><WebView ref={ref} source={{html}} onLoadEnd={()=>setLoaded(true)} originWhitelist={['*']} javaScriptEnabled domStorageEnabled scrollEnabled={false} bounces={false} allowFileAccess androidLayerType="software" onMessage={e=>{const m=String(e.nativeEvent.data||'');if(m==='WALLET')onOpenWallet?.();else if(m==='AUTO')onToggleAuto?.();else if(m==='SPIN')onSpin?.();else if(m==='HISTORY')onHistory?.();else if(m==='MUTE')onToggleMute?.();else if(m==='HELP')onHelp?.();else if(m==='CLOSE')onClose?.();else if(m==='HISTORY-CLOSE')onCloseHistory?.();else if(m==='HELP-CLOSE')onCloseHelp?.();else if(m.startsWith('BET:'))onChangeBet?.(Number(m.slice(4)));}} style={{flex:1,backgroundColor:'transparent'}} /></View>;
}
