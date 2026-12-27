import React,{useEffect,useMemo,useRef,useState} from 'react';
import {View} from 'react-native';
import {WebView} from 'react-native-webview';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>Number(v||0).toLocaleString('en-IN');
export default function HtmlRubyJackpotInfo({page='rules',history=[],topWinners=[],loading=false,error='',onBack}){
 const ref=useRef(null),[loaded,setLoaded]=useState(false);
 const data=useMemo(()=>{
  const payload={
   page,loading,error,
   history:(history||[]).map((x,i)=>({
    round:x.round||i+1,
    result:x.result||'Result',
    bets:Array.isArray(x.bets)?x.bets.map(b=>({symbol:b.symbol,amount:b.amount})):[],
    bet:x.bet,
    win:x.win,
    date:x.created_at?new Date(x.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',hour12:true}):''
   })),
   top:(topWinners||[]).slice(0,30).map((x,i)=>({
    rank:x.rank||i+1,
    name:x.display_name||'Player',
    id:x.talkzy_id||'—',
    coins:x.coins
   }))
  };
  return JSON.stringify(payload).replace(/</g,'\\u003c');
 },[page,history,topWinners,loading,error]);
 const doc=String.raw`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent;color:#fff0d0;font-family:Arial}#root{height:100%;overflow:auto;padding:12px}.head{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #9a6738;padding:0 2px 10px;margin-bottom:10px}.title{font-size:14px;font-weight:900;color:#ffe45f}.back{border:1px solid #c69a52;border-radius:7px;background:#3b1425;color:#f4d88e;padding:8px 12px;font-size:11px;font-weight:900}.card{padding:11px;margin-bottom:8px;border:1px solid #9a6738;border-radius:10px;background:#4c122cb8}.line{font-size:12px;line-height:1.5;margin:3px 0}.muted{font-size:11px;color:#d7b77b;margin-top:4px}.winner{display:flex;align-items:center;gap:9px;padding:10px;margin-bottom:8px;border:1px solid #9a6738;border-radius:10px;background:#4c122cb8}.rank{width:28px;color:#ffd66e;font-size:14px;font-weight:900}.identity{flex:1;min-width:0}.name{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.id{font-size:10px;color:#d7b77b;margin-top:3px}.coins{font-size:12px;color:#ffe19a;font-weight:900;white-space:nowrap}.empty{padding:25px;text-align:center;font-size:12px;color:#d7b77b}</style></head><body><main id="root"></main><script>
 let d={};const root=document.getElementById('root'),fmt=n=>Number(n||0).toLocaleString('en-IN'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function render(){let title=d.page==='rules'?'RUBY JACKPOT RULES':d.page==='history'?'GAME RECORDS':'TODAY’S TOP 30 WINNERS',body='';if(d.page==='rules'){body='<section class="card"><p class="line">• Select a coin amount before placing a bet.</p><p class="line">• Select Watermelon or Mango (only one fruit per round). You may combine that one fruit with Lucky 77, or select Lucky 77 alone.</p><p class="line">• Watermelon and Mango show ×2; Lucky 77 shows ×7 in this panel reference.</p><p class="line">• Bets close when the round timer ends. The wheel then spins and displays the result.</p><p class="line">• The server selects and records one shared result for every player in the same round. Winning bets are paid automatically: ×2 for either fruit and ×7 for Lucky 77.</p></section>'}else if(d.loading){body='<div class="empty">Loading…</div>'}else if(d.error){body='<div class="empty">'+esc(d.error)+'</div>'}else if(d.page==='history'){body=d.history?.length?d.history.map(x=>'<section class="card"><b class="line">Round '+esc(x.round)+' · '+esc(x.result)+'</b><div class="muted">'+(x.bets.length?'Bets: '+x.bets.map(b=>esc(b.symbol)+' '+fmt(b.amount)).join(' · '):'Your bets')+'</div><div class="muted">Total bet '+fmt(x.bet)+' · Won '+fmt(x.win)+'</div><div class="muted">'+esc(x.date)+' IST</div></section>').join(''):'<div class="empty">No game records yet.</div>'}else{body=d.top?.length?d.top.map(x=>'<section class="winner"><b class="rank">#'+esc(x.rank)+'</b><div class="identity"><div class="name">'+esc(x.name)+'</div><div class="id">TALKZY ID: '+esc(x.id)+'</div></div><b class="coins">'+fmt(x.coins)+' coins</b></section>').join(''):'<div class="empty">No winners yet today.</div>'}root.innerHTML='<header class="head"><b class="title">'+title+'</b><button class="back" data-action="back">BACK</button></header>'+body}
 root.addEventListener('click',e=>{if(e.target.closest('[data-action="back"]'))window.ReactNativeWebView?.postMessage('BACK')});window.updateData=x=>{d=x||{};render()};window.updateData(__DATA__);
 </script></body></html>`;
 const html=useMemo(()=>doc.replace('__DATA__',data),[doc,data]);
 useEffect(()=>{if(loaded)ref.current?.injectJavaScript('window.updateData&&window.updateData('+data+');true;')},[loaded,data]);
 return <View style={{flex:1,width:'100%'}}><WebView ref={ref} source={{html}} onLoadEnd={()=>setLoaded(true)} onMessage={e=>{if(e.nativeEvent.data==='BACK')onBack?.()}} originWhitelist={['*']} javaScriptEnabled scrollEnabled bounces={false} style={{flex:1,backgroundColor:'transparent'}} containerStyle={{backgroundColor:'transparent'}}/></View>;
}
