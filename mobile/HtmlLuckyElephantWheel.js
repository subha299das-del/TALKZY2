import React,{useEffect,useMemo,useRef,useState} from 'react';
import {View,useWindowDimensions} from 'react-native';
import {WebView} from 'react-native-webview';
import {Asset} from 'expo-asset';
import * as FileSystem from 'expo-file-system/legacy';
const loadBundledImage=async moduleId=>{const asset=Asset.fromModule(moduleId);await asset.downloadAsync();const uri=asset.localUri||asset.uri;if(!uri)throw new Error('Bundled image could not be resolved');const base64=await FileSystem.readAsStringAsync(uri,{encoding:FileSystem.EncodingType.Base64});const ext=(asset.type||'png').toLowerCase();const mime=ext==='jpg'||ext==='jpeg'?'image/jpeg':'image/png';return 'data:'+mime+';base64,'+base64;};
const foods=[['Chicken','🍗',45],['Apple','🍎',5],['Lemon','🍋',5],['Strawberry','🍓',5],['Mango','🥭',5],['Fish','🐟',10],['Burger','🍔',15],['Pizza','🍕',25]];
const enc=x=>JSON.stringify(x??null).replace(/</g,'\\u003c');
export default function HtmlLuckyElephantWheel({countdown,roundNumber,phase,bets,stake,drawingIndex,accountBalance,todayWins,recentWinningSymbols,onBet,onStake,onWallet,onMenu,onSound,onClose}) {
 const ref=useRef(null),[loaded,setLoaded]=useState(false),[assets,setAssets]=useState(null),[assetError,setAssetError]=useState(false);const {width,height}=useWindowDimensions();const panelHeight=Math.max(250,height-150);const wheel=Math.max(150,Math.min(width-16,panelHeight-270));
 useEffect(()=>{let active=true;(async()=>{const modules={bg:require('./assets/greedy elephant background.jpg'),elephant:require('./assets/baby elephant face.png'),basket:require('./assets/fruit_basket-removebg-preview.png'),biryani:require('./assets/chicken-biryani-isoalated-on-transparent-background-png-removebg-preview.png')};const entries=await Promise.all(Object.entries(modules).map(async([key,moduleId])=>{try{return [key,await loadBundledImage(moduleId)]}catch(error){console.warn('Lucky Elephant artwork failed ('+key+'):',error?.message||error);return [key,'']}}));if(active){const loaded=Object.fromEntries(entries);setAssets(loaded);if(!loaded.bg)setAssetError(true);}})();return()=>{active=false;};},[]);
 const data=enc({countdown,roundNumber,phase,bets,stake,drawingIndex,accountBalance,todayWins,recentWinningSymbols,assets:assets||{},foods});
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
 *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;min-height:0;overflow:hidden;background-color:transparent;background-image:var(--bg);background-size:cover;background-position:center center;background-repeat:no-repeat;background-attachment:fixed;color:#fff;font-family:Arial,sans-serif}#root{height:100%;min-height:0;overflow:hidden;background:transparent;padding:0 0 8px;overscroll-behavior:contain;display:flex;flex-direction:column;justify-content:flex-start;gap:4px}
 button{font:900 13px Arial;border:0;color:#fff;cursor:pointer}.head{height:125px;background:rgba(39,23,65,.38);text-align:center;position:relative;padding-top:13px}.brand{font:italic 42px Georgia;color:#dcc5ff;text-shadow:0 2px 9px #6e4a9b}.name{font:bold 19px Georgia;color:#f5d38b}.round{font-size:10px;letter-spacing:2px;color:#e2d1ff;margin-top:5px}.tools{position:absolute;right:12px;top:12px;display:flex;gap:6px}.tools button{width:40px;height:40px;border-radius:12px;background:#4a285b;border:1px solid #dcc5ff;font-size:18px}
 .wheelwrap{display:flex;justify-content:center;margin-top:0;flex:0 0 auto;min-height:auto;align-items:center;padding:2px 0}.wheel{width:${wheel}px;max-width:calc(100vw - 16px);aspect-ratio:1;flex-shrink:1;position:relative;border-radius:50%;background:radial-gradient(circle,#382455 0 38%,#7046a5 39% 45%,#9c78cb 46% 49%,#f2ddf4 50% 100%);border:3px solid #b99be8;box-shadow:0 0 20px #f3ce69;overflow:hidden}
 .wheel:before{content:"";position:absolute;inset:5%;border:5px dotted #dccbfa;border-radius:50%;opacity:.9}
 .cabin{position:absolute;width:23.5%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 30% 20%,#fff3b8,#f4c542 48%,#d69b18 78%);border:3px solid #f7d56b;box-shadow:0 4px 14px #ffd84d99;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#713a35;font-weight:900}
 .cabin:disabled{cursor:default}.cabin{transition:opacity 280ms ease,border-color 260ms ease,box-shadow 300ms ease,transform 300ms cubic-bezier(.2,.8,.2,1);transform:translateZ(0);backface-visibility:hidden;will-change:opacity,transform,box-shadow}.cabin.sel{border:4px solid white;box-shadow:0 0 22px #fff}.cabin.dim{opacity:.24}.cabin.drawing{animation:drawPulse 720ms ease-in-out infinite;z-index:3}.cabin .emoji{font-size:clamp(25px,8vw,55px);line-height:1}.cabin small{font-size:clamp(9px,2.5vw,14px)}.amt{position:absolute;top:1px;right:1px;border-radius:8px;background:#54205f;color:#fff;padding:2px 4px;font-size:9px;max-width:85%;overflow:hidden}
 .center{position:absolute;left:33%;top:33%;width:34%;aspect-ratio:1;border-radius:50%;background:rgba(56,36,85,.42);border:7px solid #b99be8;box-shadow:0 0 16px #ffd978;display:flex;flex-direction:column;align-items:center;justify-content:center}.center-mascot{display:block;position:absolute;inset:5%;width:90%;height:90%;opacity:.98;z-index:1;animation:elephantFloat 3.2s ease-in-out infinite;transform:translateZ(0);will-change:transform}.center-mascot img,.special-art img{display:block;width:100%;height:100%;object-fit:contain;object-position:center}.timer{position:relative;z-index:2;min-width:54%;text-align:center;transition:transform 180ms ease,box-shadow 180ms ease;background:linear-gradient(180deg,rgba(20,12,30,.94),rgba(12,10,20,.92));border:2px solid #f0c75e;border-radius:12px;padding:4px 12px;color:#fff4c6;font-size:clamp(19px,6vw,32px);font-weight:900;line-height:1.05;text-shadow:0 1px 5px #000;box-shadow:0 2px 10px #0009}
 .specials{display:flex;justify-content:space-between;margin:0px 12px 2px;gap:8px;flex:0 0 auto}.special{width:96px;height:106px;border:1px solid #d6b36b;border-radius:13px;background:rgba(43,26,73,.48);display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding:5px 3px 6px;gap:2px;color:#f4d58a;font-size:10px;font-weight:900;text-align:center}.special-art{width:75px;height:70px;flex:0 0 70px;display:block}.special span{display:block;line-height:13px}
 .stats{display:flex;margin:1px 12px;gap:0;flex:0 0 auto}.stat{flex:1;min-width:0;border:1px solid #8e6ab8;background:rgba(43,26,73,.48);padding:7px 4px;text-align:center;border-radius:10px;color:#c4a9e8;font-size:9px;font-weight:900}.stat b{display:block;color:#e2d1ff;font-size:clamp(13px,4vw,19px);margin-top:3px}
 .stakes{margin:1px 10px;padding:4px;flex:0 0 auto;border:1px solid #a987d2;background:rgba(43,26,73,.48);border-radius:12px;display:flex;gap:5px}.stakes button{flex:1;background:#4a285b;border:1px solid #a987d2;border-radius:8px;height:34px;font-size:14px}.stakes button.on{background:#956bcb;border:2px solid #e7d4ff}
 .recent{margin:1px 12px;padding:5px;flex:0 0 auto;border:1px solid #8e6ab8;background:rgba(43,26,73,.48);border-radius:14px}.label{font-size:10px;color:#e2d1ff;font-weight:900;letter-spacing:1px;margin-bottom:5px}.symbols{display:flex;justify-content:space-between;align-items:center}.symbols span{font-size:clamp(19px,6vw,28px);width:12%;text-align:center}
 .phase{margin:-5px auto 0;text-align:center;flex:0 0 auto;color:#ffe29a;font-size:11px;font-weight:900;letter-spacing:1px}
 @keyframes drawPulse{0%,100%{transform:translateZ(0) scale(1);box-shadow:0 0 12px rgba(255,255,255,.65)}50%{transform:translateZ(0) scale(1.055);box-shadow:0 0 28px rgba(255,255,255,.98)}}@keyframes elephantFloat{0%,100%{transform:translate3d(0,0,0) scale(1)}50%{transform:translate3d(0,-3px,0) scale(1.015)}}@media(prefers-reduced-motion:reduce){.cabin,.center-mascot{animation:none!important;transition:none!important}}
 </style></head><body><main id="root"></main><script>
 let d={},ready=false;const root=document.getElementById('root'),send=x=>window.ReactNativeWebView?.postMessage(x),fmt=n=>Number(n||0).toLocaleString('en-IN');
 function build(){
  const wheel='<div class="wheelwrap"><div class="wheel">'+d.foods.map((f,i)=>{const a=2*Math.PI*i/8-Math.PI/2,r=.375,left=50+Math.cos(a)*r*100-11.75,top=50+Math.sin(a)*r*100-11.75;return '<button class="cabin" style="left:'+left+'%;top:'+top+'%" data-food="'+f[0]+'" aria-label="Bet on '+f[0]+' at '+f[2]+' times"><span class="emoji">'+f[1]+'</span><small>×'+f[2]+'</small><span class="amt" hidden></span></button>'}).join('')+'<div class="center"><div class="center-mascot"><img id="elephantImage" alt="Baby elephant mascot" /></div><div class="timer" id="timer"></div></div></div></div>';
  const specials='<div class="specials"><div class="special"><div class="special-art"><img id="basketImage" alt="Fruit basket" /></div><span>FRUIT BASKET</span></div><div class="special"><div class="special-art"><img id="biryaniImage" alt="Chicken biryani" /></div><span>CHICKEN BIRYANI</span></div></div>';
  const stake=[100,500,1000,5000].map(v=>'<button data-stake="'+v+'">'+(v>=1000?v/1000+'K':v)+'</button>').join('');
  root.innerHTML=wheel+'<div class="phase" id="phase"></div>'+specials+'<div class="stats"><button class="stat" data-a="wallet">TOTAL COINS<b id="balance"></b></button><div class="stat">TODAY’S WINNING<b id="wins"></b></div></div><div class="stakes">'+stake+'</div><section class="recent"><div class="label">RECENT WINNING SYMBOLS</div><div class="symbols" id="recent"></div></section>';
  ready=true;
 }
 function render(){
  if(!d||!d.assets||!d.assets.bg||!d.foods)return;
  if(!ready)build();
  const bg='url("'+d.assets.bg+'")';root.style.setProperty('--bg',bg);document.body.style.setProperty('--bg',bg);const assetUrl=x=>String(x||'').replace(/ /g,'%20');if(d.assets.elephant)document.getElementById('elephantImage').src=assetUrl(d.assets.elephant);if(d.assets.basket)document.getElementById('basketImage').src=assetUrl(d.assets.basket);if(d.assets.biryani)document.getElementById('biryaniImage').src=assetUrl(d.assets.biryani);
  document.getElementById('timer').textContent=fmt(d.countdown);
  document.getElementById('phase').textContent=d.phase==='betting'?'':d.phase==='drawing'?'DRAWING RESULT':'ROUND RESULT';
  document.getElementById('balance').textContent=fmt(d.accountBalance);
  document.getElementById('wins').textContent=fmt(d.todayWins);
  root.querySelectorAll('[data-food]').forEach((button,i)=>{
   const f=d.foods[i],amount=Number(d.bets?.[f[0]]||0);
   button.classList.toggle('sel',amount>0||(d.phase==='drawing'&&d.drawingIndex===i));
   button.classList.toggle('dim',d.phase==='drawing'&&d.drawingIndex!==i);
   button.classList.toggle('drawing',d.phase==='drawing'&&d.drawingIndex===i);
   button.disabled=d.phase!=='betting';
   const badge=button.querySelector('.amt');badge.hidden=amount<=0;badge.textContent=amount>0?'🪙 '+fmt(amount):'';
  });
  root.querySelectorAll('[data-stake]').forEach(button=>button.classList.toggle('on',Number(button.dataset.stake)===Number(d.stake)));
  const recent=(d.recentWinningSymbols||[]).slice(0,8).map(x=>x.special==='fruit_basket'?'🧺':x.special==='chicken_biryani'?'🍛':x.emoji||'•');
  const recentNode=document.getElementById('recent'),recentKey=recent.join('|');
  if(recentNode.dataset.key!==recentKey){recentNode.dataset.key=recentKey;recentNode.textContent='';(recent.length?recent:['—']).forEach(symbol=>{const span=document.createElement('span');span.textContent=symbol;recentNode.appendChild(span);});}
 }
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.food)send('BET:'+b.dataset.food);else if(b.dataset.stake)send('STAKE:'+b.dataset.stake);else if(b.dataset.a)send(b.dataset.a.toUpperCase())});
 window.updateData=x=>{d=x||{};render()};
</script></body></html>`,[]);
 useEffect(()=>{if(loaded)ref.current?.injectJavaScript('window.updateData&&window.updateData('+data+');true;')},[loaded,data]);
 if(!assets?.bg)return <View style={{flex:1,minHeight:0,width:'100%',backgroundColor:'transparent'}} />;
 return <View style={{flex:1,minHeight:0,width:'100%',position:'relative'}}>
  <WebView ref={ref} source={{html,baseUrl:'file:///android_asset/'}} onLoadEnd={()=>setLoaded(true)} onError={()=>setLoaded(false)} originWhitelist={['*']} javaScriptEnabled domStorageEnabled allowFileAccess={true} allowFileAccessFromFileURLs={true} allowUniversalAccessFromFileURLs={true} mixedContentMode="always" scrollEnabled={false} bounces={false} androidLayerType="hardware" onMessage={e=>{const m=String(e.nativeEvent.data||'');if(m.startsWith('BET:'))onBet?.(m.slice(4));else if(m.startsWith('STAKE:'))onStake?.(Number(m.slice(6)));else if(m==='WALLET')onWallet?.();else if(m==='MENU')onMenu?.();else if(m==='SOUND')onSound?.();else if(m==='CLOSE')onClose?.();}} style={{flex:1,backgroundColor:'transparent'}}/>
 </View>;
}
