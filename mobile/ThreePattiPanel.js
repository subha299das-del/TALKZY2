import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, SafeAreaView, StatusBar, View, Text, Dimensions, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';

// Uses the server-authoritative round result; no local result generation.
const HTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
*{box-sizing:border-box}html,body{margin:0;height:100%;overflow:hidden;background:#100a1d;color:#fff;font:14px Arial}button{font:inherit}.app{height:100%;display:flex;flex-direction:column;background:radial-gradient(ellipse at 50% 80%,#45205d,#160c27 72%)}header{height:43px;display:flex;align-items:center;justify-content:space-between;padding:0 9px}.logo{font:bold 25px Georgia;color:#ffe08a;text-shadow:0 3px 8px #000}.sq{background:linear-gradient(#a9194d,#500b2c);border:1px solid #d77b9d;border-radius:7px;color:white;padding:6px 10px;font-size:17px}.top{padding:0 10px 4px}.today{display:inline-block;background:#190d2c;border:1px solid #65457c;border-radius:7px;padding:5px;font-size:11px}.today b{color:#ffe05d}.toplabel{text-align:center;font-size:11px;margin:3px}.winners{display:flex;justify-content:space-around;height:55px}.winner{text-align:center;font-size:9px;min-width:30%}.medal{width:37px;height:37px;border-radius:50%;padding:3px;background:conic-gradient(#ffd56d,#a54b1b,#fff0a5,#b46a25,#ffd56d);box-shadow:0 0 0 2px #ffe3a1;margin:auto}.avatar{height:100%;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle,#ffdf90,#b02d4b 60%,#321035);font-size:19px;overflow:hidden}.avatar img{width:100%;height:100%;object-fit:cover}.winner strong{display:block;background:linear-gradient(#ffb43f,#e75b18);padding:2px 7px;border-radius:3px;margin:2px auto}.online{text-align:right;color:#cdbbe3;font-size:10px}.timerbar{height:4px;background:#38234a;margin:0 10px 4px;border-radius:8px}.timerbar i{display:block;height:100%;background:#ffe45b;width:100%;transform-origin:left}.tablewrap{flex:1;min-height:190px;display:flex;align-items:center}.table{width:100%;height:100%;max-height:340px;min-height:210px;position:relative;border-radius:48%/23%;background:radial-gradient(ellipse,#12c18b,#07835f 55%,#004b3a);border:7px solid #130d22;box-shadow:inset 0 0 0 3px #38efbd,0 0 0 2px #9b59b5,0 10px 20px #000;margin:0 -5px}.center{position:absolute;top:7%;left:50%;transform:translateX(-50%);text-align:center;background:radial-gradient(circle,#8c35d8,#3b087d);border:4px solid #ffe45b;border-radius:50%;width:63px;height:63px;display:flex;flex-direction:column;align-items:center;justify-content:center;z-index:3;box-shadow:0 0 12px #ffe45b}.center b{color:#ffe68a;font-size:23px}.center small{font-size:8px}.seat{position:absolute;width:31%;height:94%;top:3%;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:8px}.a{left:1%}.b{left:34.5%}.c{right:1%}.cards{height:61px;display:flex;justify-content:center;position:absolute;top:7px;perspective:400px}.card{height:54px;width:35px;margin:0 -5px;border:2px solid #f7d5dc;border-radius:5px;background:repeating-linear-gradient(45deg,#a51c42 0 5px,#d34b68 5px 8px);box-shadow:0 2px 5px #002c20;display:grid;place-items:center;font:bold 17px Georgia}.card.face{background:#fff;color:#111;animation:flip .4s}.card.red{color:#d21d37}.cards.loser{opacity:.24;filter:grayscale(1) brightness(.55);transform:scale(.94);transition:all .45s}.cards.winner{filter:drop-shadow(0 0 9px #ffe45b);transform:scale(1.08);transition:all .35s}.cards.winner:after{content:'WINNER';position:absolute;top:57px;left:50%;transform:translateX(-50%);background:linear-gradient(#ffe78a,#d58b17);color:#351300;font:bold 10px Arial;padding:3px 8px;border-radius:10px;white-space:nowrap}.chair{height:60px;width:60px;display:grid;place-items:center;margin-bottom:3px;position:relative}.chair div{width:50px;height:52px;border:4px solid #ff7ee5;border-radius:20px 20px 10px 10px;background:linear-gradient(135deg,#ff3bd1,#8c00ad 65%,#43005d);box-shadow:0 0 12px #ff5add}.b .chair div{border-color:#8deaff;background:linear-gradient(135deg,#31e8ff,#1768d8 65%,#12317a)}.c .chair div{border-color:#ffb58b;background:linear-gradient(135deg,#ff6683,#be143e 65%,#640c2e)}.chair b{position:absolute;font:bold 22px Georgia}.pot{font-size:10px;background:#004b38dd;border:1px solid #6be3b7;border-radius:7px;padding:4px;width:90%;text-align:center}.betbtn{margin-top:4px;background:linear-gradient(#ff5365,#a90028);border:2px solid #ffca3b;border-radius:7px;padding:6px 2px;width:90%;font-weight:bold;color:white;font-size:10px}.betbtn:disabled{opacity:.4}.controls{min-height:68px;background:linear-gradient(#2c1747,#160d27);border:1px solid #61427c;border-radius:13px 13px 0 0;margin:0 7px;padding:6px;display:flex;align-items:center;justify-content:space-between;gap:3px}.balance{background:#160d2b;border:1px solid #75528f;border-radius:8px;padding:7px 4px;font-size:10px;white-space:nowrap}.chips{display:flex;gap:3px}.chip{border:2px dashed #b9f9ff;border-radius:50%;width:36px;height:36px;display:grid;place-items:center;font-weight:bold;font-size:9px;color:white;padding:0}.chip.sel{outline:3px solid #ffe45b}.c100{background:#0878a5}.c1k{background:#168d38}.c10k{background:#0753ae}.c50k{background:#d45b12}.c100k{background:#a40028}.overlay{position:absolute;inset:0;background:#000c;display:none;align-items:center;justify-content:center;padding:16px;z-index:10}.overlay.show{display:flex}.modal{width:100%;max-height:88%;overflow:auto;border:2px solid #d9a84e;border-radius:14px;background:linear-gradient(#32194d,#150d26);padding:14px;text-align:center}.modal h2{color:#ffe08a;margin:4px 0 10px}.action{border:1px solid #d7a84e;border-radius:7px;background:linear-gradient(#58306f,#27143c);color:white;padding:8px;font-weight:bold}.primary{background:linear-gradient(#ffcf59,#c46b15);color:#321600}.historyrow{font-size:11px;border-bottom:1px solid #6a4a7c;padding:7px 0;text-align:left}.error{color:#ff9cae;font-size:11px;text-align:center;padding:3px}@keyframes flip{from{transform:rotateY(90deg)}to{transform:rotateY(0)}}@media(max-height:650px){.winners{height:45px}.medal{width:31px;height:31px}.table{min-height:180px}.card{height:45px;width:30px}.controls{min-height:60px}.chip{width:31px;height:31px;font-size:8px}}
</style></head><body><div class="app">
<header><button class="sq" onclick="requestHistory()">▤</button><div class="logo">3 PATTI</div><button class="sq" onclick="showInfo('RULES','Automatic 3 Patti. Choose a chip, then tap seat A, B or C to place a bet. Betting closes after 30 seconds. All three hands reveal after 2.5 seconds. Exactly one seat wins. Payout is 2.9x.')">ⓘ</button><button class="sq" onclick="post({type:'close'})">×</button></header>
<div class="top"><div class="today">🏆 Today’s Win <b id="today">0</b></div><div class="toplabel">TOP 3 BOOT LIST</div><div class="winners" id="winners"><div class="winner">Loading…</div></div><div class="online">● Online <span id="online">0</span></div></div>
<div class="timerbar"><i id="bar"></i></div>
<div class="tablewrap"><div class="table"><div class="center"><small id="phase">CONNECTING</small><b id="timer">--</b></div>
<div class="seat a"><div class="cards" id="cardsA"><i class="card"></i><i class="card"></i><i class="card"></i></div><div class="chair"><div></div><b>A</b></div><div class="pot" id="potA">My Bet 0</div><button class="betbtn" id="betA" onclick="bet('A')">BET AMOUNT</button></div>
<div class="seat b"><div class="cards" id="cardsB"><i class="card"></i><i class="card"></i><i class="card"></i></div><div class="chair"><div></div><b>B</b></div><div class="pot" id="potB">My Bet 0</div><button class="betbtn" id="betB" onclick="bet('B')">BET AMOUNT</button></div>
<div class="seat c"><div class="cards" id="cardsC"><i class="card"></i><i class="card"></i><i class="card"></i></div><div class="chair"><div></div><b>C</b></div><div class="pot" id="potC">My Bet 0</div><button class="betbtn" id="betC" onclick="bet('C')">BET AMOUNT</button></div>
</div></div>
<div class="controls"><div class="balance">🪙 <b id="coins">--</b><br><small>My Coins</small></div><div class="chips"><button class="chip c100 sel" onclick="selectChip(100,this)">100</button><button class="chip c1k" onclick="selectChip(1000,this)">1K</button><button class="chip c10k" onclick="selectChip(10000,this)">10K</button><button class="chip c50k" onclick="selectChip(50000,this)">50K</button><button class="chip c100k" onclick="selectChip(100000,this)">100K</button></div></div>
<div id="err" class="error"></div><div class="overlay" id="overlay"><div class="modal"><h2 id="modalTitle"></h2><div id="modalText"></div><br><button class="action primary" onclick="closeInfo()">CLOSE</button></div></div></div>
<script>
let chip=100,phase='connecting',currentRound=null,shownRound=null,shownWinner=null,currentHands=null,currentWinner=null,localTimer=null,popupTimer=null;
const $=id=>document.getElementById(id),fmt=n=>Number(n||0).toLocaleString('en-IN');
function post(o){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(o))}
function selectChip(n,el){chip=n;document.querySelectorAll('.chip').forEach(x=>x.classList.remove('sel'));el.classList.add('sel')}
function bet(seat){if(phase!=='betting')return;post({type:'bet',seat,amount:chip})}
function showInfo(t,m){$('modalTitle').textContent=t;$('modalText').textContent=m;$('overlay').classList.add('show')}
function showHistory(rows){$('modalTitle').textContent='BET HISTORY';$('modalText').innerHTML=rows.length?rows.map(r=>{const round=r.talkzy_three_patti_rounds||{};return '<div class="historyrow">Round '+(round.daily_round_number||'-')+' · Seat '+r.seat+' · '+fmt(r.amount)+' · '+(round.winning_seat?'Winner '+round.winning_seat:'Pending')+'</div>'}).join(''):'No bets recorded yet.';$('overlay').classList.add('show')}
function closeInfo(){$('overlay').classList.remove('show')}
function requestHistory(){post({type:'history'})}
function cardText(card){const ranks={14:'A',13:'K',12:'Q',11:'J'};const suits={1:'♠',2:'♥',3:'♦',4:'♣'};const r=Number(card.rank);return (ranks[r]||String(r))+(suits[Number(card.suit)]||'♠')}
function renderHands(hands,winner){if(!hands)return;['A','B','C'].forEach(k=>{const list=hands[k]||[];$('cards'+k).innerHTML=list.map(c=>{const t=cardText(c),red=t.includes('♥')||t.includes('♦');return '<i class="card face '+(red?'red':'')+'">'+t+'</i>'}).join('');$('cards'+k).className='cards '+(winner?(k===winner?'winner':'loser'):'')})}
function renderLeaders(items){$('winners').innerHTML='';const medals=['🥇','🥈','🥉'];for(let i=0;i<3;i++){const item=items&&items[i];const div=document.createElement('div');div.className='winner';if(item){const avatar=item.avatar_url?'<img src="'+String(item.avatar_url).replace(/"/g,'&quot;')+'">':medals[i];div.innerHTML='<div class="medal"><div class="avatar">'+avatar+'</div></div><strong>🔥 '+Number(item.consecutive_wins||0)+' WINS</strong>'+String(item.display_name||'Player').replace(/[<>&"]/g,'')}</div>'}else{div.innerHTML='<div class="medal"><div class="avatar">'+medals[i]+'</div></div><strong>TOP '+(i+1)+'</strong>—'}$('winners').appendChild(div)}}
function renderState(data){const r=data.round||{};currentRound=r;phase=r.phase||'connecting';$('coins').textContent=fmt(data.balance);$('today').textContent=fmt(data.today_winning||0);$('online').textContent=fmt(data.total_online);renderLeaders(data.top_winners||[]);const my=data.my_bets||{};['A','B','C'].forEach(k=>{$('pot'+k).textContent='My Bet '+fmt(my[k]||0);$('bet'+k).disabled=phase!=='betting'});const start=Date.parse(r.started_at||'');let elapsed=Number.isFinite(start)?Math.max(0,(Date.now()-start)/1000):0;let left=Math.max(0,30-elapsed);$('timer').textContent=phase==='betting'?String(Math.ceil(left)):phase==='revealing'?'2.5':phase==='highlight'?'1':'0';$('phase').textContent=String(phase).toUpperCase();$('bar').style.transform='scaleX('+Math.max(0,Math.min(1,left/30))+')';
const roundKey=String(r.round_id||r.daily_round_number||'');if(roundKey&&roundKey!==shownRound){shownRound=roundKey;shownWinner=null;if(popupTimer){clearTimeout(popupTimer);popupTimer=null}closeInfo();currentHands=null;currentWinner=null;['A','B','C'].forEach(k=>{$('cards'+k).className='cards';$('cards'+k).innerHTML='<i class="card"></i><i class="card"></i><i class="card"></i>'})}
if(data.hands&&data.winning_seat){currentHands=data.hands;currentWinner=data.winning_seat;renderHands(data.hands,data.winning_seat)}}
function localTick(){if(!currentRound)return;const start=Date.parse(currentRound.started_at||'');if(!Number.isFinite(start))return;const elapsed=Math.max(0,(Date.now()-start)/1000);if(phase==='betting'){$('timer').textContent=String(Math.ceil(Math.max(0,30-elapsed)));$('bar').style.transform='scaleX('+Math.max(0,Math.min(1,(30-elapsed)/30))+')'}const roundKey=String(currentRound.round_id||currentRound.daily_round_number||'');if(elapsed>=33.4&&currentWinner&&shownWinner!==roundKey){shownWinner=roundKey;showInfo('SEAT '+currentWinner+' WINS!','Winning hand: '+(currentHands[currentWinner]||[]).map(cardText).join(' ')+'\\nPayout: 2.9x');if(popupTimer)clearTimeout(popupTimer);popupTimer=setTimeout(()=>{if(shownWinner===roundKey)closeInfo()},5000)}}
function receive(o){if(!o)return;if(o.type==='state')renderState(o.data);if(o.type==='error')$('err').textContent=o.message||'Could not connect.';if(o.type==='history')showHistory(o.rows||[]);if(o.type==='betResult'){$('err').textContent=o.message||'Bet placed';if(o.data)renderState(o.data)}}
window.talkzyReceive=receive;setInterval(localTick,200);
post({type:'ready'});
</script></body></html>`;

export default function ThreePattiPanel({ visible, onClose, balance = 0, api }) {
  const webRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const lastStateRef = useRef(null);
  const busyRef = useRef(false);
  const webReadyRef = useRef(false);
  const pendingPayloadRef = useRef(null);

  const sendToWeb = useCallback((payload) => {
    if (!webReadyRef.current || !webRef.current) {
      pendingPayloadRef.current = payload;
      return;
    }
    const encoded = JSON.stringify(payload).replace(/</g, '\\u003c');
    webRef.current.injectJavaScript(`if (window.talkzyReceive) { window.talkzyReceive(${encoded}); } true;`);
  }, []);

  const flushPendingToWeb = useCallback(() => {
    webReadyRef.current = true;
    const pending = pendingPayloadRef.current;
    pendingPayloadRef.current = null;
    if (pending) sendToWeb(pending);
    else if (lastStateRef.current) sendToWeb({ type: 'state', data: lastStateRef.current });
  }, [sendToWeb]);

  const loadState = useCallback(async () => {
    if (!api || busyRef.current) return;
    busyRef.current = true;
    try {
      const data = await api('/api/games/three-patti/state');
      lastStateRef.current = data;
      setError('');
      sendToWeb({ type: 'state', data });
    } catch (e) {
      setError(e?.message || '3 Patti connection failed.');
      sendToWeb({ type: 'error', message: e?.message || '3 Patti connection failed.' });
    } finally {
      busyRef.current = false;
    }
  }, [api, sendToWeb]);

  useEffect(() => {
    if (!visible) { setLoaded(false); webReadyRef.current = false; pendingPayloadRef.current = null; return; }
    loadState();
    const id = setInterval(loadState, 750);
    return () => clearInterval(id);
  }, [visible, loadState]);

  const handleMessage = useCallback(async (event) => {
    let message;
    try { message = JSON.parse(event.nativeEvent.data); } catch { return; }
    if (message.type === 'close') { onClose?.(); return; }
    if (message.type === 'ready') {
      setLoaded(true);
      flushPendingToWeb();
      loadState();
      return;
    }
    if (message.type === 'bet') {
      try {
        const data = await api('/api/games/three-patti/bet', {
          method: 'POST',
          body: JSON.stringify({
            seat: message.seat,
            amount: message.amount,
            requestKey: '3p-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12)
          })
        });
        sendToWeb({ type: 'betResult', message: 'Bet placed successfully.', data: { ...lastStateRef.current, ...(data.state || {}), balance: data.balance ?? lastStateRef.current?.balance } });
        await loadState();
      } catch (e) {
        sendToWeb({ type: 'error', message: e?.message || 'Bet could not be placed.' });
        await loadState();
      }
      return;
    }
    if (message.type === 'history') {
      try {
        const data = await api('/api/games/three-patti/history?limit=50');
        sendToWeb({ type: 'history', rows: data.history || [] });
      } catch (e) {
        sendToWeb({ type: 'error', message: e?.message || 'History unavailable.' });
      }
    }
  }, [api, flushPendingToWeb, loadState, onClose, sendToWeb]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <SafeAreaView style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.38)', alignItems: 'center', justifyContent: 'flex-end' }}>
        <StatusBar barStyle="light-content" backgroundColor="#160c27" />
        <View style={{ width: '96%', height: Dimensions.get('window').height * 0.70, overflow: 'hidden', borderTopLeftRadius: 18, borderTopRightRadius: 18, borderBottomLeftRadius: 0, borderBottomRightRadius: 0, borderWidth: 1.5, borderColor: '#d9a84e', backgroundColor: '#160c27', elevation: 18 }}>
          <WebView ref={webRef} source={{ html: HTML }} originWhitelist={['*']} javaScriptEnabled domStorageEnabled scrollEnabled={false} bounces={false} onLoadEnd={() => { setLoaded(true); flushPendingToWeb(); loadState(); }} onMessage={handleMessage} onError={(event) => { setError(event.nativeEvent?.description || '3 Patti panel failed to load.'); setLoaded(true); }} />
          {!loaded && <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: '#160c27', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color="#ffe08a" /><Text style={{ color: '#fff', marginTop: 8 }}>Connecting to 3 Patti…</Text></View>}
          {!!error && <Text style={{ position: 'absolute', bottom: 2, left: 5, right: 5, color: '#ff9cae', fontSize: 10, textAlign: 'center' }}>{error}</Text>}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
