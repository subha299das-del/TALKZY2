import React, { useCallback, useRef } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { WebView } from 'react-native-webview';

const LOGIN_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<meta name="theme-color" content="#080B18">
<style>
:root{color-scheme:dark;--bg:#080b18;--panel:#111a30;--line:#35416a;--text:#f5f6ff;--muted:#9ca9c9;--purple:#9366ff;--teal:#43dcc5}
*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:var(--bg);color:var(--text);font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif}body{padding:18px 17px 30px}.wrap{max-width:520px;margin:auto;min-height:94vh;display:flex;flex-direction:column;justify-content:center}.brand{text-align:center;font-size:34px;font-weight:1000;letter-spacing:3px;margin-bottom:10px}.brand span{color:var(--purple)}.tag{text-align:center;color:var(--teal);font-size:10px;font-weight:900;letter-spacing:2.6px;margin:0 0 22px}.panel{border:1px solid var(--line);border-radius:25px;padding:22px;background:radial-gradient(ellipse at 100% 0%,#7955d92b,transparent 44%),linear-gradient(145deg,#141d35,#0e1528);box-shadow:0 18px 50px #0007}.accent{width:44px;height:4px;border-radius:8px;background:var(--teal);margin-bottom:18px}.eyebrow{font-size:11px;color:#b8a9ff;font-weight:900;letter-spacing:1.5px}.title{font-size:27px;font-weight:900;margin:7px 0 8px}.desc{font-size:13px;color:var(--muted);line-height:1.6;margin:0 0 21px}.field{margin:15px 0}.field label{display:block;font-size:12px;font-weight:800;margin-bottom:8px;color:#dfe4ff}.field input{width:100%;height:50px;border:1px solid #34415f;border-radius:12px;background:#0a1122;color:white;padding:0 14px;font-size:15px;outline:none}.field input:focus{border-color:var(--purple);box-shadow:0 0 0 3px #9366ff25}.actions{display:grid;gap:11px;margin-top:20px}.btn{height:50px;border:0;border-radius:12px;font-size:14px;font-weight:900;cursor:pointer}.primary{background:linear-gradient(100deg,#7653e9,#a17cff);color:white;box-shadow:0 8px 20px #7955d944}.google{background:#1b2742;border:1px solid #405071;color:#f5f6ff}.switch{display:block;margin:21px auto 0;background:none;border:0;color:#b9a7ff;font-weight:800;font-size:13px;padding:8px}.foot{text-align:center;color:#697896;font-size:10px;margin-top:20px}.btn:disabled{opacity:.55}
</style></head><body><main class="wrap"><div class="brand">TALK<span>ZY</span></div><div class="tag">A WORLD OF VOICES</div><section class="panel"><div class="accent"></div><div class="eyebrow">TALK. CONNECT. BELONG.</div><h1 class="title" id="title">Welcome Back!</h1><p class="desc" id="desc">Your conversations, communities and favourite rooms are waiting.</p><form id="authForm"><div class="field"><label for="email">Email Address</label><input id="email" type="email" autocomplete="email" placeholder="Enter your email" required></div><div class="field"><label for="password">Password</label><input id="password" type="password" autocomplete="current-password" placeholder="Enter your password" required></div><div class="field" id="confirmWrap" hidden><label for="confirm">Confirm Password</label><input id="confirm" type="password" autocomplete="new-password" placeholder="Confirm your password"></div><div class="actions"><button class="btn primary" id="submit" type="submit">Login</button><button class="btn google" type="button" id="google">Continue with Google</button></div></form><button class="switch" id="switch" type="button">Don't have an account? Sign Up</button></section><div class="foot">Secure account access powered by Appwrite</div></main>
<script>
let mode='login';const $=id=>document.getElementById(id);function setMode(next){mode=next;$('title').textContent=mode==='login'?'Welcome Back!':'Create Account';$('desc').textContent=mode==='login'?'Your conversations, communities and favourite rooms are waiting.':'Find your people, join the conversation and make every moment count.';$('submit').textContent=mode==='login'?'Login':'Create Account';$('confirmWrap').hidden=mode==='login';$('confirm').required=mode==='signup';$('password').autocomplete=mode==='login'?'current-password':'new-password';$('switch').textContent=mode==='login'?"Don't have an account? Sign Up":'Already have an account? Login';}function send(data){if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(JSON.stringify(data));}
$('switch').addEventListener('click',()=>{setMode(mode==='login'?'signup':'login');$('password').value='';$('confirm').value='';});
$('authForm').addEventListener('submit',e=>{e.preventDefault();const email=$('email').value.trim().toLowerCase(),password=$('password').value,confirmPassword=$('confirm').value;if(!email||!password)return;if(mode==='signup'&&password!==confirmPassword){$('confirm').setCustomValidity('Passwords do not match');$('confirm').reportValidity();$('confirm').setCustomValidity('');return;}if(mode==='signup'&&password.length<8){$('password').setCustomValidity('Use at least 8 characters');$('password').reportValidity();$('password').setCustomValidity('');return;}send({type:mode==='login'?'LOGIN':'SIGNUP',email,password,confirmPassword});});
$('google').addEventListener('click',()=>send({type:'GOOGLE'}));
</script></body></html>`;

export default function HtmlAuthScreen({ onLogin, onSignup, onGoogle, saving = false }) {
  const web = useRef(null);
  const handleMessage = useCallback(async event => {
    let message;
    try { message = JSON.parse(event.nativeEvent.data); } catch { return; }
    if (message.type === 'LOGIN') await onLogin?.(message.email, message.password);
    if (message.type === 'SIGNUP') await onSignup?.(message.email, message.password, message.confirmPassword);
    if (message.type === 'GOOGLE') await onGoogle?.();
  }, [onLogin, onSignup, onGoogle]);
  return <View style={{ flex: 1, backgroundColor: '#080B18' }}>
    <WebView
      ref={web}
      source={{ html: LOGIN_HTML, baseUrl: 'https://talkzy.local/' }}
      originWhitelist={['https://talkzy.local', 'about:blank']}
      onMessage={handleMessage}
      javaScriptEnabled
      domStorageEnabled
      sharedCookiesEnabled
      thirdPartyCookiesEnabled
      setSupportMultipleWindows={false}
      keyboardDisplayRequiresUserAction={false}
      hideKeyboardAccessoryView
      showsVerticalScrollIndicator={false}
      bounces={false}
      style={{ flex: 1, backgroundColor: '#080B18' }}
      renderLoading={() => <ActivityIndicator color="#9366FF" />}
      startInLoadingState
    />
    {saving ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, right: 0, padding: 8 }}><ActivityIndicator color="#43DCC5" /></View> : null}
  </View>;
}
