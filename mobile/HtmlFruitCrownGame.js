import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeJson = value => JSON.stringify(value ?? null).replace(/</g, '\\u003c');

export default function HtmlFruitCrownGame({
  activeSection, setActiveSection, balance, todayWins, roundNumber, timer, phase,
  selectedFruit, highlightedFruitIndex, fruitBetTotals, stake, setStake,
  recent, onBet, onOpenWallet, onClose, winningFruit, winningAmount, roundWinners,
  history, historyLoading, historyError, historyHasMore, onLoadMore, onReloadHistory, topWinners, topWinnersLoading, topWinnersError, onRefreshTop,
  money, formatHistoryDate, compactScreen
}) {
  const webRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const data = safeJson({
    activeSection, balance, todayWins, roundNumber, timer, phase, selectedFruit,
    highlightedFruitIndex, fruitBetTotals, stake, recent,
    winningFruit, winningAmount, roundWinners, history, historyLoading, historyHasMore,
    topWinners, topWinnersLoading, topWinnersError, historyError, compactScreen
  });
  const html = useMemo(() => {
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#080503;color:#f3ebdd;font-family:Arial,sans-serif}
      body{background:radial-gradient(ellipse at 15% 0%,#32170d 0,transparent 38%),radial-gradient(ellipse at 100% 65%,#241008 0,transparent 42%),#080503}
      #app{height:100%;overflow:auto;padding:8px 13px 24px;scrollbar-width:none}#app::-webkit-scrollbar{display:none}
      .hero{text-align:center;padding:8px 5px 10px;margin:2px 0 10px;border:1px solid #956a3b;border-radius:20px;background:linear-gradient(145deg,#442519,#21100a);box-shadow:0 7px 18px #d9963633}
      .hero h1{margin:0;color:#fff0b5;font:900 clamp(24px,7vw,34px) Georgia,serif;letter-spacing:1.4px;text-shadow:0 3px 8px #8c4d16}.hero h2{margin:0;color:#ffe1a0;font:900 clamp(26px,8vw,38px) Georgia,serif;letter-spacing:1.4px;text-shadow:0 3px 8px #8c4d16}.brand{margin-top:2px;color:#e8c78d;font-size:9px;font-weight:900;letter-spacing:3px;text-transform:uppercase}.round{font-size:10px;font-weight:900;letter-spacing:1.5px;color:#d8b77c;margin-top:6px}
      .tabs{display:flex;gap:5px;margin-bottom:9px}.tab{flex:1;min-width:0;border:1px solid #956a3b;border-radius:10px;padding:10px 2px;background:#321b13;color:#e8c78d;font-size:9px;font-weight:900}.tab.active{background:linear-gradient(#ffe7a7,#d9ad5e);color:#35190d;border-color:#fff0b4}
      .stats{display:flex;gap:7px;margin-bottom:9px}.stat{flex:1;min-width:0;border:1px solid #ddb05f;border-radius:12px;background:#321b13;text-align:center;padding:9px 4px;color:#ffe3a3;font-size:clamp(13px,4vw,18px);font-weight:900}.stat small{display:block;font-size:8px;color:#d8b77c;letter-spacing:1px;margin-bottom:4px}
      .board{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;padding:8px;border:2px solid #f0c66f;border-radius:20px;background:linear-gradient(145deg,#63391d,#32170d);box-shadow:0 7px 20px #f4b84f55}
      .fruit{position:relative;min-width:0;aspect-ratio:1.12;border-radius:14px;border:1.5px solid #e7b969;background:radial-gradient(circle at 50% 15%,#a56a38,#63301a 70%);display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff0b5;box-shadow:inset 0 2px 10px #fff3,0 4px 9px #0008;overflow:hidden}
      .fruit.selected{border:2px solid #fff0b4;background:linear-gradient(145deg,#b27637,#693414)}.fruit.win{border:3px solid #fff9d9;background:radial-gradient(circle,#fff0a8,#a96d21 55%,#44205b);box-shadow:0 0 18px 5px #ffe17b;animation:shine .6s infinite alternate}
      .fruit:after{content:'';position:absolute;top:-40%;left:-60%;width:30%;height:180%;transform:rotate(25deg);background:#fff7;filter:blur(6px);animation:glint 2.6s infinite}
      .emoji{font-size:clamp(31px,10vw,50px);line-height:1.1;filter:drop-shadow(0 4px 2px #160803)}.mult{font-size:15px;font-weight:900;color:#fff0b5;margin-top:3px;text-shadow:0 2px 3px #8b4a1c}
      .bet{position:absolute;top:4px;right:4px;padding:3px 5px;border-radius:8px;background:#f5d27d;color:#32170b;font-size:9px;font-weight:900;max-width:88%;white-space:nowrap;overflow:hidden}
      .clock{border:2px solid #ffe08a;background:radial-gradient(circle,#93602c,#512b19);box-shadow:0 0 16px #fff0a6;animation:pulse .45s infinite alternate}
      .clock strong{font-size:clamp(25px,8vw,36px);color:#fff2b8;text-shadow:0 0 12px white}.clock small{font-size:9px;color:#ffe3a3}
      .stake-wrap{margin:9px 0;padding:8px 7px 7px;border:1px solid #e5b963;border-radius:14px;background:#4a2819}.stake-title{font-size:10px;font-weight:900;letter-spacing:1px;text-align:center;color:#ffe3a3;margin:0 0 7px}.stakes{display:flex;gap:6px}.stake{flex:1;border:1px solid #b98743;border-radius:9px;background:#60331e;color:#ffe3a3;font-weight:900;padding:9px 2px;font-size:12px}.stake.active{background:#ffe29a;color:#35190d}
      .recent{border:1px solid #d6a957;border-radius:15px;background:#321b13;padding:10px;margin:8px 0}.recent h3{font-size:10px;color:#ddbb80;letter-spacing:1px;margin:0 0 7px}.last-result{display:flex;align-items:center;gap:8px;color:#ffe3a3;font-size:10px;font-weight:900;margin:0 0 7px}.fruits{display:flex;justify-content:space-between;font-size:23px}
      .close{display:block;border:0;background:transparent;color:#c9a36c;font-size:11px;font-weight:900;margin:6px auto;padding:8px 20px}
      .section{border:1px solid #b98743;border-radius:14px;background:#321b13;padding:12px;margin:0 0 9px}.section h3{margin:0 0 10px;color:#ffe3a3;font-size:15px}.rule{font-size:12px;line-height:1.5;margin:8px 0;color:#f3ebdd}.payout{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #75502f;padding:7px 0;font-size:12px}
      .row{display:flex;align-items:center;gap:9px;border:1px solid #75502f;border-radius:12px;padding:9px;margin:7px 0;background:#21100a}.row .avatar{width:38px;height:38px;border-radius:50%;background:#ddbB80;color:#321b13;display:grid;place-items:center;font-weight:900;flex:none;overflow:hidden}.row .avatar img{width:100%;height:100%;object-fit:cover}.row .info{flex:1;min-width:0}.row b{font-size:12px}.muted{font-size:9px;color:#c9a982;margin-top:3px}.coins{font-size:11px;font-weight:900;color:#ffe3a3;text-align:right}
      .empty{color:#c9a982;text-align:center;padding:25px 8px;font-size:12px}.action{border:1px solid #b98743;border-radius:10px;background:#321b13;color:#ffe3a3;padding:10px 20px;font-weight:900;font-size:11px;display:block;margin:10px auto}
      .overlay{position:fixed;inset:0;background:#000d;display:flex;align-items:center;justify-content:center;padding:16px}.result{width:100%;max-width:500px;border:3px solid #ffe09a;border-radius:24px;background:linear-gradient(145deg,#512b19,#1d0d09);padding:20px 14px;text-align:center;box-shadow:0 0 30px #f8c95e}.result h2{color:#ffe8a6;font:900 24px Georgia}.result-brand{color:#e8c78d;font-size:10px;font-weight:900;letter-spacing:2px;text-transform:uppercase}.result-kicker{margin-top:8px;color:#d8b77c;font-size:11px;font-weight:900;letter-spacing:3px}.result-round{margin:4px 0 8px;color:#d8b77c;font-size:10px;font-weight:900;letter-spacing:1px}.result .winner{font-size:65px}.podium{display:flex;gap:5px;margin:12px 0}.pod{flex:1;min-width:0;border:1px solid #8e6339;border-radius:10px;background:#1d0d09;padding:9px 2px}.pod b{display:block;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pod small{font-size:10px;color:#efd18c}
      @keyframes pulse{to{filter:brightness(1.5);transform:scale(1.03)}}@keyframes shine{to{filter:brightness(1.5)}}@keyframes glint{0%,70%{left:-60%}100%{left:130%}}
    </style></head><body><main id="app"><header class="hero"><h1>ROYAL FRUIT</h1><h2>CROWN</h2><div class="brand">TALKZY</div><div class="round">LOADING GAME…</div></header><nav class="tabs"><span class="tab active">GAME</span><span class="tab">RULES</span><span class="tab">HISTORY</span><span class="tab">TOP WINNER</span></nav><div class="stats"><div class="stat"><small>TOTAL BALANCE</small>🪙 —</div><div class="stat"><small>TOTAL WINNING</small>🪙 —</div></div><section class="board"><div class="fruit"><span class="emoji">🍎</span><span class="mult">5×</span></div><div class="fruit"><span class="emoji">🥭</span><span class="mult">5×</span></div><div class="fruit"><span class="emoji">🍊</span><span class="mult">5×</span></div><div class="fruit"><span class="emoji">🍇</span><span class="mult">40×</span></div><div class="fruit clock"><strong>37s</strong><small>BETTING</small></div><div class="fruit"><span class="emoji">🍉</span><span class="mult">5×</span></div><div class="fruit"><span class="emoji">🍒</span><span class="mult">25×</span></div><div class="fruit"><span class="emoji">🍍</span><span class="mult">15×</span></div><div class="fruit"><span class="emoji">🍓</span><span class="mult">10×</span></div></section><section class="stake-wrap"><div class="stake-title">BET AMOUNT</div><div class="stakes"><span class="stake">100</span><span class="stake">500</span><span class="stake">1,000</span><span class="stake">5,000</span></div></section></main><script>
      window.onerror=(message)=>{const root=document.getElementById('app');if(root)root.innerHTML='<section class="section"><h3>Game display error</h3><p class="rule">'+String(message).replace(/[&<>]/g,' ')+'</p></section>';};

      let d={}, fruits=[['Apple','🍎',5],['Mango','🥭',5],['Orange','🍊',5],['Grapes','🍇',40],['Watermelon','🍉',5],['Cherries','🍒',25],['Pineapple','🍍',15],['Strawberry','🍓',10]], stakes=[100,500,1000,5000];
      const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const money=n=>Number(n||0).toLocaleString('en-IN');
      const send=(type,value)=>window.ReactNativeWebView?.postMessage(JSON.stringify({type,value}));
      const app=document.getElementById('app');
      const tabs=[['game','GAME'],['rules','RULES'],['history','HISTORY'],['top','TOP WINNER']];
      const header=()=>'<header class="hero"><h1>ROYAL FRUIT</h1><h2>CROWN</h2><div class="brand">TALKZY</div><div class="round">ROUND '+esc(d.roundNumber)+'</div></header><nav class="tabs">'+tabs.map(([k,v])=>'<button class="tab '+(d.activeSection===k?'active':'')+'" data-tab="'+k+'">'+v+'</button>').join('')+'</nav>';
      const game=()=>'<div class="stats"><button class="stat" data-action="wallet"><small>TOTAL BALANCE</small>🪙 '+money(d.balance)+'</button><div class="stat"><small>TOTAL WINNING</small><span style="color:#62d89a">🪙 '+money(d.todayWins)+'</span></div></div><section class="board">'+fruits.slice(0,4).map(f=>tile(f)).join('')+'<div class="fruit clock"><strong>'+esc(d.timer)+'s</strong><small>'+String(d.phase||'').toUpperCase()+'</small></div>'+fruits.slice(4).map(f=>tile(f)).join('')+'</section><section class="stake-wrap"><div class="stake-title">BET AMOUNT</div><div class="stakes">'+stakes.map(n=>'<button class="stake '+(Number(d.stake)===n?'active':'')+'" data-stake="'+n+'">'+money(n)+'</button>').join('')+'</div></section><section class="recent"><h3>RECENT RESULTS</h3><div class="last-result">LAST: <span>'+(d.recent?.[0]||'—')+'</span></div><div class="fruits">'+Array.from({length:8},(_,i)=>'<span>'+(d.recent?.[i]||'·')+'</span>').join('')+'</div></section><button class="close" data-action="close">CLOSE GAME</button>';
      const tile=f=>{const bet=Number(d.fruitBetTotals?.[f[0].toLowerCase()]||0),idx=fruits.findIndex(x=>x[0]===f[0]),win=d.phase==='result'&&Number(d.highlightedFruitIndex)===idx;return '<button class="fruit '+(d.selectedFruit===f[0]?'selected ':'')+(win?'win':'')+'" data-fruit="'+f[0]+'" '+(d.phase!=='betting'?'disabled':'')+'><span class="emoji">'+f[1]+'</span><span class="mult">'+f[2]+'×</span>'+(bet?'<span class="bet">🪙 '+money(bet)+'</span>':'')+'</button>'};
      const rules=()=>'<section class="section"><h3>ROYAL FRUIT CROWN RULES</h3>'+['Each round has 37 seconds for betting.','You can bet on any or all eight fruits.','You can place multiple bets, including repeated bets on the same fruit.','Each accepted bet is deducted immediately from your main TALKZY wallet.','After betting closes, a 10-second result animation runs.','The winning fruit and round winners are shown for 5 seconds.','The next round starts automatically.','Winning payout includes the original stake.'].map((v,i)=>'<p class="rule">'+(i+1)+'. '+v+'</p>').join('')+'<hr style="border-color:#75502f"><h3>FRUIT PAYOUTS</h3>'+fruits.map(f=>'<div class="payout"><span>'+f[1]+' '+f[0]+'</span><b>'+f[2]+'×</b></div>').join('')+'</section>';
      const history=()=>'<section><h3 style="color:#ffe3a3">MY GAME HISTORY</h3>'+(d.history||[]).map(item=>'<article class="section"><div style="display:flex;justify-content:space-between"><b>ROUND NO. '+esc(item.round_number)+'</b><small class="muted">'+esc(item.played_at||'')+'</small></div><hr style="border-color:#75502f">'+(Array.isArray(item.bets)?item.bets:[]).map(b=>'<div class="payout"><span>'+esc(b.fruit)+'</span><b>'+money(b.amount)+' coins</b></div>').join('')+'<div class="payout"><span>WINNING FRUIT</span><b>'+esc(item.winning_fruit||'—')+'</b></div>'+(Number(item.winning_amount)>0?'<div class="payout"><span>WINNING AMOUNT</span><b style="color:#62d89a">'+money(item.winning_amount)+' coins</b></div>':'')+'</article>').join('')+(d.historyLoading?'<p class="empty">Loading…</p>':d.historyError?'<p class="empty">History could not load: '+esc(d.historyError)+'</p><button class="action" data-action="history-retry">RETRY</button>':!(d.history||[]).length?'<p class="empty">No history yet</p>':'')+(d.historyHasMore?'<button class="action" data-action="more">LOAD MORE</button>':'')+'</section>';
      const top=()=>'<section><h3 style="text-align:center;color:#ffe3a3">TODAY’S TOP WINNERS</h3><p class="muted" style="text-align:center">DAILY RANKING · RESETS AT 00:00 IST</p>'+(d.topWinners||[]).map((w,i)=>'<article class="row"><div class="coins">'+esc(w.rank||i+1)+'</div><div class="avatar">'+(w.avatar_url?'<img src="'+esc(w.avatar_url)+'">':esc(String(w.display_name||'P').slice(0,2).toUpperCase()))+'</div><div class="info"><b>'+esc(w.display_name||'Player')+'</b><div class="muted">ID: '+esc(w.talkzy_id||'—')+'</div></div><div class="coins">'+money(w.coins)+' coins</div></article>').join('')+(d.topWinnersLoading?'<p class="empty">Loading…</p>':d.topWinnersError?'<p class="empty">Leaderboard could not load: '+esc(d.topWinnersError)+'</p>':!(d.topWinners||[]).length?'<p class="empty">No winners yet today</p>':'')+'<button class="action" data-action="refresh">REFRESH</button></section>';
      const result=()=>{if(!(d.activeSection==='game'&&d.phase==='winner'&&d.winningFruit))return '';return '<div class="overlay"><div class="result"><div class="result-brand">ROYAL FRUIT CROWN</div><div class="result-kicker">RESULT</div><h2>👑 WINNER</h2><div class="result-round">ROUND '+esc(d.roundNumber)+'</div><div class="winner">'+esc(d.winningFruit.emoji)+'</div><b>'+esc(d.winningFruit.name)+' wins at '+esc(d.winningFruit.multiplier)+'×</b>'+(d.winningAmount!==null?'<p>Winning amount: '+money(d.winningAmount)+' coins</p>':'')+(d.roundWinners?.length?'<h3>TOP 3 WINNERS THIS ROUND</h3><div class="podium">'+d.roundWinners.slice(0,3).map(w=>'<div class="pod"><b>'+esc(w.name)+'</b><small>🪙 '+money(w.payout)+'</small></div>').join('')+'</div>':'<p>NO ONE WINS IN THIS ROUND</p>')+'<p>Next round starts automatically in '+esc(d.timer)+' seconds</p></div></div>'};
      const render=()=>{const y=app.scrollTop;app.innerHTML=header()+(d.activeSection==='game'?game():d.activeSection==='rules'?rules():d.activeSection==='history'?history():top())+result();app.scrollTop=y};
      window.updateData=next=>{d=next||{};render()};render();
      app.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;if(t.dataset.tab)send('TAB',t.dataset.tab);if(t.dataset.stake)send('STAKE',Number(t.dataset.stake));if(t.dataset.fruit)send('BET',t.dataset.fruit);if(t.dataset.action)send(t.dataset.action.toUpperCase())});
    </script></body></html>`;
  }, []);

  useEffect(() => {
    if (!loaded) return;
    webRef.current?.injectJavaScript(`window.updateData && window.updateData(${data}); true;`);
  }, [data, loaded]);

  return <View style={{ flex: 1, minHeight: 0, backgroundColor: 'transparent' }}>
    <WebView ref={webRef} source={{ html, baseUrl: 'https://talkzy.local/' }} onLoadEnd={() => setLoaded(true)} onError={event => console.log('Royal Fruit Crown WebView load error:', event.nativeEvent?.description || event.nativeEvent?.code)} onHttpError={event => console.log('Royal Fruit Crown WebView HTTP error:', event.nativeEvent?.statusCode)} originWhitelist={['*']} javaScriptEnabled domStorageEnabled allowFileAccess allowFileAccessFromFileURLs scrollEnabled
      showsVerticalScrollIndicator={false} overScrollMode="never" bounces={false}
      onMessage={event => {
        try {
          const message = JSON.parse(event.nativeEvent.data);
          if (message.type === 'TAB') setActiveSection(message.value);
          else if (message.type === 'STAKE') setStake(message.value);
          else if (message.type === 'BET') onBet(message.value);
          else if (message.type === 'WALLET') onOpenWallet?.();
          else if (message.type === 'CLOSE') onClose?.();
          else if (message.type === 'MORE') onLoadMore?.();
          else if (message.type === 'HISTORY-RETRY') onReloadHistory?.();
          else if (message.type === 'REFRESH') onRefreshTop?.();
        } catch {}
      }}
      style={{ flex: 1, backgroundColor: '#080503', opacity: 1 }} androidLayerType="hardware" />
  </View>;
}
