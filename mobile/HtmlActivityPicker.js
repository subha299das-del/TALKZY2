import React,{useMemo} from 'react';
import {Modal,View} from 'react-native';
import {WebView} from 'react-native-webview';

export default function HtmlActivityPicker({visible,mode,value,onSelect,onClose}){
 const html=useMemo(()=>{
  const dateMode=mode==='date';
  const items=dateMode?Array.from({length:120},(_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()+i);const v=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return {value:v,label:d.toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'long',year:'numeric'})};}):Array.from({length:48},(_,i)=>{const h=Math.floor(i/2),m=i%2?30:0,v=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');return {value:v,label:v};});
  const safe=JSON.stringify({mode,value:value||''}).replace(/</g,'\\u003c');
  const rows=items.map(x=>'<button class="option '+(x.value===value?'active':'')+'" data-value="'+x.value+'">'+x.label+(x.value===value?' ✓':'')+'</button>').join('');
  return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
  *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#141b2b;color:#f5f7ff;font-family:Arial,sans-serif}body{display:flex;flex-direction:column;padding:16px}.head{display:flex;align-items:center;justify-content:space-between;padding-bottom:14px;border-bottom:1px solid #34415a}.title{font-size:17px;font-weight:900}.close{border:0;background:#283650;color:#c5b7ff;border-radius:9px;padding:9px 12px;font-weight:900}.hint{font-size:11px;color:#9ba8c4;padding:12px 2px}.list{overflow:auto;flex:1}.option{display:block;width:100%;border:1px solid transparent;background:#1b2540;color:#e7ebf5;text-align:left;padding:14px 12px;border-radius:10px;margin:0 0 7px;font-size:13px;font-weight:700}.option.active{background:#33285f;border-color:#9b83ff;color:#fff}
  </style></head><body><header class="head"><div class="title">${dateMode?'Select Activity Date':'Select Start Time'}</div><button class="close" onclick="send('close')">CLOSE</button></header><div class="hint">${dateMode?'Choose a date for your room activity.':'Choose the activity start time.'}</div><main class="list">${rows}</main><script>const d=${safe};function send(action,value){window.ReactNativeWebView?.postMessage(JSON.stringify({action,value}))}document.querySelectorAll('[data-value]').forEach(b=>b.addEventListener('click',()=>send('select',b.dataset.value)));const active=document.querySelector('.active');if(active)active.scrollIntoView({block:'center'});</script></body></html>`;
 },[mode,value]);
 if(!visible)return null;
 return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}><View style={{flex:1,backgroundColor:'rgba(0,0,0,.68)',justifyContent:'flex-end'}}><View style={{height:'72%',backgroundColor:'#141b2b',borderTopLeftRadius:20,borderTopRightRadius:20,overflow:'hidden'}}><WebView originWhitelist={['*']} source={{html}} javaScriptEnabled onMessage={e=>{let m;try{m=JSON.parse(e.nativeEvent.data)}catch{return}if(m.action==='close')onClose?.();if(m.action==='select')onSelect?.(m.value);}} style={{flex:1,backgroundColor:'#141b2b'}} /></View></View></Modal>;
}
