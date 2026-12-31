import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';

const escapeJson = value => JSON.stringify(value ?? '').replace(/</g, '\\u003c');

function buildProfileHtml(initial) {
  const data = escapeJson(initial);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><meta name="theme-color" content="#080B18"><style>
:root{color-scheme:dark;--bg:#080b18;--panel:#111a30;--line:#35416a;--text:#f5f6ff;--muted:#9ca9c9;--purple:#9366ff;--teal:#43dcc5}*{box-sizing:border-box}body{margin:0;padding:22px 17px 35px;background:var(--bg);color:var(--text);font-family:Inter,system-ui,sans-serif}.wrap{max-width:560px;margin:auto}.top{padding:8px 2px 20px}.brand{font-size:24px;font-weight:1000;letter-spacing:2px}.brand span{color:var(--purple)}.sub{color:var(--muted);font-size:13px;line-height:1.5;margin-top:8px}.panel{border:1px solid var(--line);border-radius:22px;padding:18px;background:linear-gradient(145deg,#151e36,#0e1528);box-shadow:0 16px 45px #0006}.avatar{display:flex;flex-direction:column;align-items:center;padding:7px 0 19px}.avatar img,.placeholder{width:100px;height:100px;border-radius:50%;object-fit:cover;border:2px solid var(--purple);background:#202b45}.placeholder{display:grid;place-items:center;font-size:35px}.avatar button{margin-top:10px;border:0;background:none;color:#bba8ff;font-weight:900}.field{margin:13px 0}.field label{display:block;font-size:12px;font-weight:800;margin-bottom:7px;color:#dfe4ff}.field input,.field textarea{width:100%;border:1px solid #34415f;border-radius:11px;background:#0a1122;color:white;padding:13px;font-size:14px;outline:none}.field input{height:48px}.field textarea{min-height:82px;resize:vertical}.field input:focus,.field textarea:focus{border-color:var(--purple)}.choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.choice{padding:12px 8px;border:1px solid #34415f;border-radius:10px;background:#0a1122;color:#cbd4ed;font-size:12px;font-weight:800}.choice.active{border-color:var(--purple);background:#7653e933;color:white}.primary{width:100%;height:51px;border:0;border-radius:12px;background:linear-gradient(100deg,#7653e9,#a17cff);color:white;font-size:14px;font-weight:900;margin-top:12px}.note{text-align:center;color:#7785a5;font-size:10px;margin-top:15px}
</style></head><body><main class="wrap"><header class="top"><div class="brand">TALK<span>ZY</span></div><div class="sub">Complete your details before entering TALKZY.</div></header><section class="panel"><form id="profile"><div class="avatar"><img id="avatar" hidden><div id="placeholder" class="placeholder">📷</div><button type="button" id="pick">ADD PROFILE PICTURE</button></div>
<div class="field"><label for="name">Display Name</label><input id="name" maxlength="40" placeholder="Enter your name" required></div>
<div class="field"><label>Gender</label><div class="choices" id="genders"></div></div>
<div class="field"><label for="dob">Date of Birth</label><input id="dob" type="date" required></div>
<div class="field"><label for="country">Country</label><input id="country" placeholder="Enter your country" required></div>
<div class="field"><label for="language">Language</label><input id="language" placeholder="Select your language" required></div>
<div class="field"><label for="bio">Bio</label><textarea id="bio" maxlength="250" placeholder="Tell us about yourself"></textarea></div>
<button class="primary" id="submit" type="submit">Complete Profile</button></form></section><div class="note">Your profile details are saved securely to TALKZY.</div></main>
<script>
const initial=${data};const $=id=>document.getElementById(id);let gender=initial.gender||'Male';const options=['Male','Female','Other','Prefer not to say'];$('name').value=initial.displayName||'';$('dob').value=initial.dateOfBirth||'';$('country').value=initial.country||'India';$('language').value=initial.language||'English';$('bio').value=initial.bio||'';$('dob').max=new Date().toISOString().slice(0,10);
function drawGender(){ $('genders').innerHTML='';options.forEach(item=>{const b=document.createElement('button');b.type='button';b.className='choice'+(gender===item?' active':'');b.textContent=item;b.addEventListener('click',()=>{gender=item;drawGender()});$('genders').appendChild(b)})}drawGender();
function setAvatar(uri){if(uri){$('avatar').src=uri;$('avatar').hidden=false;$('placeholder').hidden=true}else{$('avatar').hidden=true;$('placeholder').hidden=false}}
setAvatar(initial.avatarUri);
$('pick').addEventListener('click',()=>send({type:'PICK_AVATAR'}));
function send(value){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(value))}
$('profile').addEventListener('submit',e=>{e.preventDefault();send({type:'SAVE_PROFILE',displayName:$('name').value.trim(),gender,dateOfBirth:$('dob').value,country:$('country').value.trim(),language:$('language').value.trim(),bio:$('bio').value.trim()})});
window.setTalkzyAvatar=setAvatar;
</script></body></html>`;
}

export default function HtmlProfileSetupScreen({ profile, avatarUri, onPickAvatar, onComplete, saving=false }) {
  const web=useRef(null);
  const initial=useMemo(()=>({
    displayName:profile?.display_name||'',
    gender:profile?.gender||'Male',
    dateOfBirth:String(profile?.date_of_birth||'').trim().slice(0,10),
    country:profile?.country||'India',
    language:profile?.language||'English',
    bio:profile?.bio||'',
    avatarUri:avatarUri||profile?.avatar_url||''
  }),[profile?.id,profile?.display_name,profile?.gender,profile?.date_of_birth,profile?.country,profile?.language,profile?.bio,profile?.avatar_url,avatarUri]);
  const handleMessage=useCallback(async event=>{
    let msg;try{msg=JSON.parse(event.nativeEvent.data)}catch{return}
    if(msg.type==='PICK_AVATAR'){await onPickAvatar?.();return}
    if(msg.type==='SAVE_PROFILE')await onComplete?.(msg);
  },[onPickAvatar,onComplete]);
  useEffect(()=>{
    if(!web.current||!avatarUri)return;
    const uri=JSON.stringify(avatarUri).replace(/</g,'\\u003c');
    web.current.injectJavaScript(`window.setTalkzyAvatar && window.setTalkzyAvatar(${uri}); true;`);
  },[avatarUri]);
  const html=useMemo(()=>buildProfileHtml(initial),[initial]);
  return <View style={{flex:1,backgroundColor:'#080B18'}}>
    <WebView ref={web} source={{html,baseUrl:'https://talkzy.local/'}} originWhitelist={['https://talkzy.local','about:blank']} onMessage={handleMessage} javaScriptEnabled domStorageEnabled setSupportMultipleWindows={false} keyboardDisplayRequiresUserAction={false} hideKeyboardAccessoryView showsVerticalScrollIndicator={false} bounces={false} style={{flex:1,backgroundColor:'#080B18'}} renderLoading={()=><ActivityIndicator color="#9366FF"/>} startInLoadingState/>
    {saving?<View pointerEvents="none" style={{position:'absolute',top:0,right:0,padding:9}}><ActivityIndicator color="#43DCC5"/></View>:null}
  </View>;
}
