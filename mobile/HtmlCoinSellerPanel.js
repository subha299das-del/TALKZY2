import React, { useEffect, useRef, useState } from 'react';
import { Alert, View } from 'react-native';
import { WebView } from 'react-native-webview';

function newRequestId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => {
    const r = Math.random() * 16 | 0;
    return (ch === 'x' ? r : (r & 3 | 8)).toString(16);
  });
}

const HTML = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#090d18;color:#fff;font-family:Arial,sans-serif}body{overflow:auto}.page{min-height:100%;padding-bottom:28px;background:radial-gradient(ellipse at top,#18223a,#090d18 62%)}.head{height:60px;display:flex;align-items:center;padding:0 17px;gap:12px}.back{border:0;background:transparent;color:#fff;font-size:30px;width:30px;text-align:left}.title{font-size:19px;font-weight:900}.content{padding:10px 16px 24px}.card{background:#141b2b;border:1px solid #34405d;border-radius:16px;padding:16px;margin-bottom:13px}.eyebrow{font-size:11px;font-weight:900;letter-spacing:1px;color:#ffd27a}.intro{font-size:13px;line-height:20px;color:#f5f6ff;margin-top:8px}.balance{color:#ffd27a;font-size:12px;font-weight:800;margin-top:10px}.label{font-size:12px;font-weight:800;color:#e9edfa;margin:0 0 8px}.field{width:100%;border:1px solid #35415d;border-radius:11px;background:#0d1423;padding:14px;color:#fff;font-size:16px;outline:none}.field:focus{border-color:#c69a4c}.field::placeholder{color:#7d89a4}.field.id{letter-spacing:2px}.field.amount{margin-top:0}.second{margin-top:18px}.send{width:100%;border:0;border-radius:12px;padding:15px;margin-top:20px;background:#9b7736;color:#fff;font-size:14px;font-weight:900}.send:disabled{background:#5a5260}.note{font-size:11px;line-height:17px;color:#7f8ba5;padding:0 2px}.state{min-height:65vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:25px;text-align:center}.spinner{width:28px;height:28px;border:3px solid #34405d;border-top-color:#ffd27a;border-radius:50%;animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.state h2{font-size:20px;margin:20px 0 8px}.state p{font-size:13px;line-height:20px;color:#aab4ca;margin:0}.hidden{display:none!important}
</style></head><body><div class="page" id="page"><header class="head"><button class="back" onclick="send('CLOSE')">‹</button><div class="title">Coin Selling Panel</div></header><main class="content"><section class="card"><div class="eyebrow">MANUAL GOLD COIN TRANSFER</div><div class="intro">Send coins directly from your Coin Seller wallet to a user’s TALKZY account. The receiver is notified automatically.</div><div class="balance hidden" id="balance"></div></section><section class="card"><div class="label">RECEIVER TALKZY ID</div><input id="receiver" class="field id" inputmode="numeric" maxlength="7" placeholder="Enter 7-digit TALKZY ID" oninput="this.value=this.value.replace(/\\D/g,'').slice(0,7);changed()"><div class="label second">GOLD COINS TO SEND</div><input id="amount" class="field amount" inputmode="numeric" type="number" min="1" step="1" placeholder="Enter coin amount" oninput="changed()"><button id="send" class="send" onclick="submitTransfer()">Send Gold Coins</button></section><div class="note">Every transfer requires confirmation. Sending the same amount again is allowed; accidental retries of the same request cannot credit coins twice.</div></main></div><div class="state hidden" id="checking"><div class="spinner"></div><p style="margin-top:12px">Checking Coin Seller access…</p></div><div class="state hidden" id="denied"><button class="back" onclick="send('CLOSE')">‹ Back</button><h2>Coin Seller access required</h2><p>This panel is available only to accounts designated as active Coin Sellers by TALKZY.</p></div><script>
function send(type,data){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(Object.assign({type:type},data||{})))}
function changed(){send('INPUT_CHANGED')}
function submitTransfer(){send('SEND',{receiver:document.getElementById('receiver').value,amount:document.getElementById('amount').value})}
window.__setState=function(s){document.getElementById('checking').classList.toggle('hidden',!s.checking);document.getElementById('denied').classList.toggle('hidden',!s.denied);document.getElementById('page').classList.toggle('hidden',s.checking||s.denied);var b=document.getElementById('balance');b.classList.toggle('hidden',s.balance===null||s.balance===undefined);if(s.balance!==null&&s.balance!==undefined)b.textContent='Seller balance after last transfer: '+Number(s.balance).toLocaleString('en-IN')+' coins';var btn=document.getElementById('send');btn.disabled=!!s.sending;btn.textContent=s.sending?'Please wait…':'Send Gold Coins'};
window.__transferDone=function(balance){document.getElementById('receiver').value='';document.getElementById('amount').value='';window.__setState({balance:balance,sending:false})};
</script></body></html>`;

export default function HtmlCoinSellerPanel({ api, onClose }) {
  const webRef = useRef(null);
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [sending, setSending] = useState(false);
  const [balance, setBalance] = useState(null);
  const [requestId, setRequestId] = useState('');
  const sendingRef = useRef(false);

  const sync = () => {
    webRef.current?.injectJavaScript('window.__setState && window.__setState(' + JSON.stringify({ checking, denied: !checking && !allowed, sending, balance }) + ');true;');
  };
  useEffect(() => { sync(); }, [checking, allowed, sending, balance]);
  useEffect(() => {
    let active = true;
    api('/api/coin-seller/status').then(result => {
      if (active) setAllowed(!!result?.is_coin_seller);
    }).catch(error => {
      if (active) Alert.alert('Coin Seller', error.message || 'Could not verify seller access.');
    }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [api]);

  async function executeTransfer(receiver, amount) {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    const stableRequestId = requestId || newRequestId();
    if (!requestId) setRequestId(stableRequestId);
    try {
      const result = await api('/api/coin-seller/transfers', {
        method: 'POST',
        body: JSON.stringify({ recipient_talkzy_id: receiver, coins: amount, request_id: stableRequestId })
      });
      const nextBalance = Number(result.seller_balance);
      setBalance(nextBalance);
      setRequestId('');
      webRef.current?.injectJavaScript('window.__transferDone && window.__transferDone(' + JSON.stringify(nextBalance) + ');true;');
      Alert.alert('Coins sent successfully', amount.toLocaleString('en-IN') + ' Gold Coins sent to ' + receiver + '. The receiver has been notified.');
    } catch (error) {
      Alert.alert('Transfer failed', error.message || 'Please try again.');
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  return <View style={{ flex: 1, backgroundColor: '#090D18', marginHorizontal: -15 }}>
    <WebView
      ref={webRef}
      source={{ html: HTML }}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      keyboardDisplayRequiresUserAction={false}
      onLoad={sync}
      onMessage={event => {
        try {
          const message = JSON.parse(event.nativeEvent.data || '{}');
          if (message.type === 'CLOSE') onClose?.();
          if (message.type === 'INPUT_CHANGED') setRequestId('');
          if (message.type === 'SEND') {
            const receiver = String(message.receiver || '').trim();
            const amount = Number(String(message.amount || '').replace(/,/g, '').trim());
            if (!/^\d{7}$/.test(receiver)) { Alert.alert('Invalid TALKZY ID', 'Enter the receiver’s 7-digit TALKZY ID.'); return; }
            if (!Number.isSafeInteger(amount) || amount <= 0) { Alert.alert('Invalid amount', 'Enter a positive whole number of Gold Coins.'); return; }
            if (sending) return;
            Alert.alert('Confirm Coin Transfer', 'Receiver TALKZY ID: ' + receiver + '\n\nGold Coins: ' + amount.toLocaleString('en-IN') + '\n\nAre you sure you want to send these coins?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Confirm & Send', onPress: () => executeTransfer(receiver, amount) }
            ]);
          }
        } catch (_) {}
      }}
      style={{ flex: 1, backgroundColor: '#090D18' }}
    />
  </View>;
}
