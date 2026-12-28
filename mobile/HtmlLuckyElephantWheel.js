import React,{useEffect,useMemo,useRef,useState} from 'react';
import {View,Image,useWindowDimensions} from 'react-native';
import {WebView} from 'react-native-webview';
const A={
 bg:Image.resolveAssetSource(require('./assets/baby elephant face.png')).uri,
 elephant:Image.resolveAssetSource(require('./assets/baby elephant face.png')).uri,
 basket:Image.resolveAssetSource(require('./assets/fruit_basket-removebg-preview.png')).uri,
 biryani:Image.resolveAssetSource(require('./assets/chicken-biryani-isoalated-on-transparent-background-png-removebg-preview.png')).uri
};
const foods=[['Chicken','🍗',45],['Apple','🍎',5],['Lemon','🍋',5],['Strawberry','🍓',5],['Mango','🥭',5],['Fish','🐟',10],['Burger','🍔',15],['Pizza','🍕',25]];
const enc=x=>JSON.stringify(x??null).replace(/</g,'\\u003c');
export default function HtmlLuckyElephantWheel({countdown,roundNumber,phase,bets,stake,drawingIndex,accountBalance,todayWins,recentWinningSymbols,onBet,onStake,onWallet,onMenu,onSound,onClose}) {
 const ref=useRef(null),[loaded,setLoaded]=useState(false);const {width}=useWindowDimensions();const wheel=Math.min(width-16,700);const panelHeight=wheel+215;
 const data=enc({countdown,roundNumber,phase,bets,stake,drawingIndex,accountBalance,todayWins,recentWinningSymbols,assets:A,foods});
 const html=useMemo(()=>`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
 *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#211338;color:#fff;font-family:Arial,sans-serif}#root{height:100%;overflow:auto;background:linear-gradient(#26153b55,#170d2b66),var(--bg);background-size:cover;background-position:center;padding-bottom:14px}
 button{font:900 13px Arial;border:0;color:#fff;cursor:pointer}.head{height:125px;background:#271741c9;text-align:center;position:relative;padding-top:13px}.brand{font:italic 42px Georgia;color:#dcc5ff;text-shadow:0 2px 9px #6e4a9b}.name{font:bold 19px Georgia;color:#f5d38b}.round{font-size:10px;letter-spacing:2px;color:#e2d1ff;margin-top:5px}.tools{position:absolute;right:12px;top:12px;display:flex;gap:6px}.tools button{width:40px;height:40px;border-radius:12px;background:#4a285b;border:1px solid #dcc5ff;font-size:18px}
 .wheelwrap{display:flex;justify-content:center;margin-top:0}.wheel{width:min(calc(100vw - 16px),700px);aspect-ratio:1;position:relative;border-radius:50%;background:radial-gradient(circle,#382455 0 38%,#7046a5 39% 45%,#9c78cb 46% 49%,#f2ddf4 50% 100%);border:3px solid #b99be8;box-shadow:0 0 20px #f3ce69;overflow:hidden}
 .wheel:before{content:"";position:absolute;inset:5%;border:5px dotted #dccbfa;border-radius:50%;opacity:.9}
 .cabin{position:absolute;width:23.5%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 30% 20%,#fff3b8,#f4c542 48%,#d69b18 78%);border:3px solid #f7d56b;box-shadow:0 4px 14px #ffd84d99;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#713a35;font-weight:900}
 .cabin.sel{border:4px solid white;box-shadow:0 0 22px #fff}.cabin.dim{opacity:.24}.cabin .emoji{font-size:clamp(25px,8vw,55px);line-height:1}.cabin small{font-size:clamp(9px,2.5vw,14px)}.amt{position:absolute;top:1px;right:1px;border-radius:8px;background:#54205f;color:#fff;padding:2px 4px;font-size:9px;max-width:85%;overflow:hidden}
 .center{position:absolute;left:33%;top:33%;width:34%;aspect-ratio:1;border-radius:50%;background:#382455;border:7px solid #b99be8;box-shadow:0 0 16px #ffd978;display:flex;flex-direction:column;align-items:center;justify-content:center}.center img{width:82%;height:70%;object-fit:contain}.timer{background:#101018;border:2px solid #f0c75e;border-radius:12px;padding:3px 15px;color:#fff4c6;font-size:clamp(19px,6vw,32px);font-weight:900}
 .specials{display:flex;justify-content:space-between;margin:4px 12px 5px;gap:8px}.special{width:96px;height:92px;border:1px solid #d6b36b;border-radius:13px;background:#2b1a49;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f4d58a;font-size:10px;font-weight:900}.special img{width:75px;height:65px;object-fit:contain}
 .stats{display:flex;margin:4px 12px;gap:0}.stat{flex:1;min-width:0;border:1px solid #8e6ab8;background:#2b1a49;padding:7px 4px;text-align:center;border-radius:10px;color:#c4a9e8;font-size:9px;font-weight:900}.stat b{display:block;color:#e2d1ff;font-size:clamp(13px,4vw,19px);margin-top:3px}
 .stakes{margin:4px 10px;padding:6px;border:1px solid #a987d2;background:#2b1a49;border-radius:12px;display:flex;gap:5px}.stakes button{flex:1;background:#4a285b;border:1px solid #a987d2;border-radius:8px;height:34px;font-size:14px}.stakes button.on{background:#956bcb;border:2px solid #e7d4ff}
 .recent{margin:4px 12px;padding:8px;border:1px solid #8e6ab8;background:#2b1a49;border-radius:14px}.label{font-size:10px;color:#e2d1ff;font-weight:900;letter-spacing:1px;margin-bottom:5px}.symbols{display:flex;justify-content:space-between;align-items:center}.symbols span{font-size:clamp(19px,6vw,28px);width:12%;text-align:center}
 .phase{margin:5px auto;text-align:center;color:#ffe29a;font-size:11px;font-weight:900;letter-spacing:1px}
 </style></head><body><main id="root"></main><script>
 let d={};const root=document.getElementById('root'),send=x=>window.ReactNativeWebView?.postMessage(x),fmt=n=>Number(n||0).toLocaleString('en-IN');
 function render(){root.style.setProperty('--bg','url("'+d.assets.bg+'")');const wheel='<div class="wheelwrap"><div class="wheel">'+d.foods.map((f,i)=>{const a=2*Math.PI*i/8-Math.PI/2,r=.375,left=50+Math.cos(a)*r*100-11.75,top=50+Math.sin(a)*r*100-11.75,amount=Number(d.bets?.[f[0]]||0),cl=(amount?'sel ':'')+(d.phase==='drawing'?(d.drawingIndex===i?'sel':'dim'):'');return '<button class="cabin '+cl+'" style="left:'+left+'%;top:'+top+'%" data-food="'+f[0]+'"><span class="emoji">'+f[1]+'</span><small>×'+f[2]+'</small>'+(amount?'<span class="amt">🪙 '+fmt(amount)+'</span>':'')+'</button>'}).join('')+'<div class="center"><img src="'+d.assets.elephant+'"><div class="timer">'+fmt(d.countdown)+'</div></div></div></div>';
 const specials='<div class="specials"><div class="special"><img src="'+d.assets.basket+'">FRUIT BASKET</div><div class="special"><img src="'+d.assets.biryani+'">CHICKEN BIRYANI</div></div>';
 const stake=[100,500,1000,5000].map(v=>'<button class="'+(d.stake===v?'on':'')+'" data-stake="'+v+'">'+(v>=1000?v/1000+'K':v)+'</button>').join('');
 const recent=(d.recentWinningSymbols||[]).slice(0,8).map(x=>'<span>'+(x.special==='fruit_basket'?'🧺':x.special==='chicken_biryani'?'🍛':x.emoji||'•')+'</span>').join('');
 root.innerHTML=wheel+'<div class="phase">'+(d.phase==='betting'?'PLACE YOUR BETS':d.phase==='drawing'?'DRAWING RESULT':'ROUND RESULT')+'</div>'+specials+'<div class="stats"><button class="stat" data-a="wallet">TOTAL COINS<b>'+fmt(d.accountBalance)+'</b></button><div class="stat">TODAY’S WINNING<b>'+fmt(d.todayWins)+'</b></div></div><div class="stakes">'+stake+'</div><section class="recent"><div class="label">RECENT WINNING SYMBOLS</div><div class="symbols">'+(recent||'<span>—</span>')+'</div></section>';
 }
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.food)send('BET:'+b.dataset.food);else if(b.dataset.stake)send('STAKE:'+b.dataset.stake);else if(b.dataset.a)send(b.dataset.a.toUpperCase())});
 window.updateData=x=>{d=x||{};render()};
 </script></body></html>`,[]);
 useEffect(()=>{if(loaded)ref.current?.injectJavaScript('window.updateData&&window.updateData('+data+');true;')},[loaded,data]);
 return <View style={{height:panelHeight,width:'100%'}}><WebView ref={ref} source={{html}} onLoadEnd={()=>setLoaded(true)} originWhitelist={['*']} javaScriptEnabled allowFileAccess={true} allowFileAccessFromFileURLs={true} scrollEnabled={true} bounces={false} androidLayerType="software" onMessage={e=>{const m=String(e.nativeEvent.data||'');if(m.startsWith('BET:'))onBet?.(m.slice(4));else if(m.startsWith('STAKE:'))onStake?.(Number(m.slice(6)));else if(m==='WALLET')onWallet?.();else if(m==='MENU')onMenu?.();else if(m==='SOUND')onSound?.();else if(m==='CLOSE')onClose?.();}} style={{flex:1,backgroundColor:'transparent'}}/></View>;
}
