import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const safe = value => JSON.stringify(value ?? '').replace(/</g, '\\u003c');

export default function HtmlGameWalletHeader({ avatar, balance = 0, onOpenWallet }) {
  const html = useMemo(() => {
    const data = safe({ avatar: avatar || '', balance: Number(balance || 0).toLocaleString('en-IN') });
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;height:100%;background:#e4f8f2;font-family:Arial,sans-serif}.bar{height:62px;padding:8px 12px;display:flex;align-items:center}.avatar{width:42px;height:42px;border-radius:50%;object-fit:cover;background:#26364a;border:1px solid #d5a743}.fallback{display:flex;align-items:center;justify-content:center;color:white;font-size:21px}.wallet{margin-left:auto;display:flex;align-items:center;gap:5px;padding:7px 10px;border-radius:18px;border:1px solid #d5a743;background:#252b3b;color:#fff;font-weight:900;font-size:12px}.plus{color:#c8d0e0;font-size:15px}
    </style></head><body><div class="bar"><div id="avatar"></div><button class="wallet" id="wallet"><span>🪙</span><span id="balance"></span><span class="plus">＋</span></button></div><script>
      const d=${data};const a=document.getElementById('avatar');if(d.avatar){const i=document.createElement('img');i.className='avatar';i.src=d.avatar;a.appendChild(i)}else{a.className='avatar fallback';a.textContent='👤'}document.getElementById('balance').textContent=d.balance;document.getElementById('wallet').onclick=()=>window.ReactNativeWebView?.postMessage('OPEN_WALLET');
    </script></body></html>`;
  }, [avatar, balance]);
  return <View style={{ height: 62, marginHorizontal: -15 }}>
    <WebView source={{ html }} originWhitelist={['*']} javaScriptEnabled scrollEnabled={false}
      onMessage={event => { if (event.nativeEvent.data === 'OPEN_WALLET') onOpenWallet?.(); }}
      style={{ flex: 1, backgroundColor: '#e4f8f2' }} />
  </View>;
}
