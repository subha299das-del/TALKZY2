import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const safeUrl = value => { const url = String(value || ''); return (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('file://')) ? url.replace(/&/g,'&amp;').replace(/\"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/'/g,'&#39;') : ''; };

export default function HtmlActivityPosterTools({ mode='options', poster, onBack, onBrowseTemplates, onUpload, onChoosePoster, onUsePoster }) {
  const html = useMemo(() => {
    const image = safeUrl(poster);
    const back = mode === 'editor' ? 'BACK_OPTIONS' : mode === 'templates' ? 'BACK_OPTIONS_LIST' : 'BACK_CREATE';
    const body = mode === 'options'
      ? '<main><article class="choice" data-action="TEMPLATES"><div class="emoji">🎉</div><b>App Provided Posters</b><p>Choose from TALKZY’s ready-made party poster collection.</p><strong>Browse Posters →</strong></article><article class="choice" data-action="UPLOAD"><div class="emoji">🎨</div><b>Upload My Own Poster</b><p>Upload a poster from your mobile gallery for this party only. Upload it again if you want to use it for another party.</p><strong>Choose from Gallery →</strong></article></main>'
      : mode === 'templates'
        ? '<main class="empty"><div class="emoji">🎉</div><b>No Official Posters Available Yet</b><p>Official TALKZY poster themes will appear here when they are uploaded by the Main Owner or Assistant.</p></main>'
        : '<main><button class="preview" data-action="CHOOSE">'+(image ? '<img src="'+image+'" alt="Selected activity poster">' : '<span class="emoji">🖼️</span><b>Choose Poster from Gallery</b><small>Select an image from your phone</small>')+'</button>'+(image ? '<button class="again" data-action="CHOOSE">Choose Another Poster</button>' : '')+'<button class="use" data-action="USE">Use This Poster</button><p class="note">This poster will be used for this party only.</p></main>';
    const title = mode === 'options' ? 'Choose Activity Poster' : mode === 'templates' ? 'Official TALKZY Posters' : 'Upload My Own Poster';
    return '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:#090D18;color:#F4F2FA;font-family:Arial,sans-serif}.head{height:60px;display:flex;align-items:center;justify-content:center;position:relative;border-bottom:1px solid #293247;margin:0 16px 20px}.back{position:absolute;left:0;width:40px;height:40px;border:1px solid #4b4568;border-radius:12px;background:#171e30;color:#f7d98b;font-size:25px}.head b{font-size:19px;font-weight:900}.choice{padding:22px;margin:0 0 16px;border:1px solid #303b53;border-radius:18px;background:linear-gradient(145deg,#19243a,#111827);box-shadow:0 8px 22px #0003}.emoji{font-size:38px;margin-bottom:10px}.choice b,.empty b{display:block;font-size:17px;font-weight:900}.choice p,.empty p{font-size:12px;line-height:1.6;color:#aeb8c6;margin:8px 0 13px}.choice strong{font-size:12px;color:#f1ce7a}.empty{min-height:65vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px}.empty .emoji{font-size:55px}.preview{width:100%;height:210px;border:1px solid #39445d;border-radius:16px;background:#171e30;color:#f4d78b;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;overflow:hidden}.preview img{width:100%;height:100%;object-fit:contain}.preview b{font-size:14px}.preview small{color:#aeb8c6}.again{display:block;margin:12px auto 0;border:0;background:transparent;color:#c7adff;font-weight:900;padding:12px}.use{width:100%;margin-top:18px;padding:15px;border:1px solid #d9bc70;border-radius:12px;background:linear-gradient(135deg,#8b6be9,#6844bd);color:#fff;font-size:14px;font-weight:900}.note{text-align:center;color:#aeb8c6;font-size:11px;margin-top:14px}main{padding:0 16px 24px}</style></head><body><header class="head"><button class="back" id="back">‹</button><b>'+title+'</b></header>'+body+'<script>function send(action){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify({action}))}document.getElementById("back").addEventListener("click",()=>send("'+back+'"));document.querySelectorAll("[data-action]").forEach(el=>el.addEventListener("click",()=>send(el.getAttribute("data-action"))));</script></body></html>';
  }, [mode, poster]);

  return <View style={{ flex: 1, minHeight: 0, backgroundColor: '#090D18' }}>
    <WebView
      source={{ html }}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      allowFileAccess
      onMessage={event => {
        try {
          const action = JSON.parse(event.nativeEvent.data || '{}').action;
          if (action === 'BACK_CREATE') onBack?.();
          if (action === 'BACK_OPTIONS') onBack?.();
          if (action === 'BACK_OPTIONS_LIST') onBack?.();
          if (action === 'TEMPLATES') onBrowseTemplates?.();
          if (action === 'UPLOAD') onUpload?.();
          if (action === 'CHOOSE') onChoosePoster?.();
          if (action === 'USE') onUsePoster?.();
        } catch (_) {}
      }}
      style={{ flex: 1, backgroundColor: 'transparent' }}
    />
  </View>;
}
