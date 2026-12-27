import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';

const GAME_LIST = [
  { title:'Ludo', color:'#168B69', mark:'✦', art:'ludo' },
  { title:'Carrom', color:'#A84B35', mark:'◉', art:'carrom' },
  { title:'Playcards – Breez', color:'#365D9C', mark:'A♠', art:'cards' },
  { title:'UNO', color:'#B72D3B', mark:'✦', art:'uno' },
  { title:'Monster Crush', color:'#7437A8', mark:'◆', art:'monster' },
  { title:'Truth and Dare', color:'#A64E87', mark:'?', art:'truth', soon:true },
  { title:'Snakes and Ladders', color:'#287B9B', mark:'S', art:'snake' },
  { title:'Jackaroo', color:'#477E37', mark:'♠', art:'jackaroo' },
  { title:'Brainstorm', color:'#7956A5', mark:'Ψ', art:'brain', soon:true },
  { title:'29', color:'#A36A2D', mark:'29♥', art:'twentynine' }
];

const safeJson = value => JSON.stringify(value ?? null).replace(/</g, '\\u003c');

export default function HtmlGamesScreen({
  lobbies = [], loading = false, selectedFilter = 'All',
  onFilterChange, onOpenGame, onJoinLobby
}) {
  const html = useMemo(() => {
    const payload = safeJson({ games: GAME_LIST, lobbies, loading, selectedFilter });
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>
      *{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#F3F4F9;color:#303238;font-family:Arial,sans-serif}
      body{overflow:auto;-webkit-overflow-scrolling:touch}.page{padding:10px 15px 22px}.head{display:flex;align-items:center;justify-content:space-between;margin:0 0 13px}
      h2{font-size:19px;margin:0;font-weight:900}.count{font-size:12px;color:#858A95;font-weight:700}
      .games{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
      .game{height:104px;border:1px solid #ffffff66;border-radius:12px;color:white;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px;min-width:0;text-shadow:0 1px 3px #0006}
      .game:active{transform:scale(.97)}.art{width:48px;height:48px;border-radius:24px;background:#140f2350;display:flex;align-items:center;justify-content:center;margin-bottom:5px;font-size:23px;font-weight:900}
      .game small{font-size:10px;line-height:12px;font-weight:900;text-align:center}.soon{font-size:8px;color:#F6E9FF;margin-top:2px;font-weight:700}
      .section{display:flex;align-items:center;justify-content:space-between;margin:18px 0 12px}.filters{display:flex;gap:8px;overflow:auto;padding:0 0 10px;scrollbar-width:none}.filters::-webkit-scrollbar{display:none}
      .filter{border:0;border-radius:9px;padding:10px 13px;background:#E2E5EB;color:#737986;font-size:12px;font-weight:700;white-space:nowrap}
      .filter.active{background:#12B98D;color:#fff}.lobby{width:100%;display:flex;align-items:center;text-align:left;border:1px solid #E2E6EC;background:#fff;border-radius:13px;padding:10px;margin-bottom:9px;color:#252B36}
      .avatar{width:48px;height:48px;border-radius:12px;background:#E9EDF2;display:flex;align-items:center;justify-content:center;font-size:22px;flex:0 0 48px;overflow:hidden}
      .avatar img{width:100%;height:100%;object-fit:cover}.info{min-width:0;flex:1;margin-left:10px}.name{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .sub{font-size:11px;color:#6D7480;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.meta{font-size:10px;color:#8A909B;margin-top:3px}
      .join{background:#12B98D;color:#fff;border-radius:18px;padding:8px 12px;font-size:11px;font-weight:900;margin-left:8px}
      .empty{text-align:center;padding:25px 12px;color:#777E8B;font-size:13px;font-weight:700}.hint{font-size:11px;color:#A0A5AE;font-weight:400;margin-top:5px;line-height:16px}
      button{font-family:inherit;cursor:pointer}
    </style></head><body><main class="page">
      <div class="head"><h2>Games</h2><span class="count">10 games</span></div>
      <div class="games" id="games"></div>
      <div class="section"><h2>Game Rooms</h2></div>
      <div class="filters" id="filters"></div>
      <section id="lobbies"></section>
    </main><script>
      const data=${payload};
      const send=(type,extra={})=>window.ReactNativeWebView?.postMessage(JSON.stringify({type,...extra}));
      const gamesEl=document.getElementById('games'),filtersEl=document.getElementById('filters'),lobbiesEl=document.getElementById('lobbies');
      const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const art=g=>{const common='viewBox="0 0 64 64" width="46" height="46"';const wrap=s=>'<svg '+common+' xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'+s+'</svg>';const gem=(x,y,col)=>'<rect x="'+x+'" y="'+y+'" width="12" height="12" rx="2" transform="rotate(45 '+(x+6)+' '+(y+6)+')" fill="'+col+'" stroke="#f8e4b2" stroke-width="1.5"/>';switch(g.art){case'ludo':return wrap('<rect x="8" y="8" width="48" height="48" rx="9" fill="#21182b" stroke="#e8c477" stroke-width="3"/>'+['#d94b58','#4e91d6','#55b879','#e6b94f'].map((v,i)=>'<circle cx="'+(21+(i%2)*22)+'" cy="'+(21+Math.floor(i/2)*22)+'" r="8" fill="'+v+'" stroke="#f8e4b2" stroke-width="2"/>').join('')+'<path d="M32 24l3 6 7 2-7 3-3 7-3-7-7-3 7-2z" fill="#fff0c7"/>');case'carrom':return wrap('<rect x="7" y="7" width="50" height="50" rx="9" fill="#3a2419" stroke="#e8c477" stroke-width="3"/><circle cx="32" cy="32" r="19" fill="none" stroke="#d6a85b" stroke-width="2"/><circle cx="32" cy="32" r="8" fill="#e8c477" stroke="#fff0c7" stroke-width="2"/><circle cx="19" cy="19" r="4" fill="#171018"/><circle cx="45" cy="45" r="4" fill="#171018"/>');case'cards':case'jackaroo':return wrap('<rect x="8" y="12" width="27" height="39" rx="4" fill="#d9c39a" stroke="#e8c477" stroke-width="2" transform="rotate(-13 21 31)"/><rect x="28" y="10" width="27" height="41" rx="4" fill="#21172c" stroke="#f1d38c" stroke-width="2" transform="rotate(10 41 30)"/><text x="41" y="37" text-anchor="middle" font-size="22" font-weight="900" fill="#e8c477">A</text><text x="41" y="47" text-anchor="middle" font-size="12" fill="#e8c477">♠</text>');case'uno':return wrap('<circle cx="32" cy="32" r="26" fill="#21172c" stroke="#e8c477" stroke-width="3"/>'+gem(24,5,'#d94b58')+gem(42,24,'#4e91d6')+gem(24,42,'#55b879')+gem(5,24,'#e6b94f')+'<text x="32" y="37" text-anchor="middle" font-size="14" font-weight="900" fill="#e8c477">UNO</text>');case'monster':return wrap('<path d="M12 24L19 8l10 12M52 24L45 8 35 20" fill="#e8c477" stroke="#f8e4b2" stroke-width="2"/><rect x="10" y="18" width="44" height="39" rx="14" fill="#4b2a62" stroke="#e8c477" stroke-width="3"/><circle cx="23" cy="34" r="5" fill="#f4e8c9"/><circle cx="41" cy="34" r="5" fill="#f4e8c9"/><path d="M23 46q9 8 18 0" fill="none" stroke="#f4e8c9" stroke-width="3" stroke-linecap="round"/>');case'truth':return wrap('<circle cx="32" cy="32" r="25" fill="#302044" stroke="#e8c477" stroke-width="4"/><circle cx="32" cy="32" r="19" fill="none" stroke="#a9844d"/><text x="32" y="43" text-anchor="middle" font-size="36" font-weight="900" fill="#f6e7c4">?</text>');case'snake':return wrap('<rect x="8" y="8" width="48" height="48" rx="8" fill="#21172c" stroke="#e8c477" stroke-width="3"/><path d="M20 45c24 0 0-26 24-26" fill="none" stroke="#6fc18b" stroke-width="7" stroke-linecap="round"/><circle cx="44" cy="19" r="5" fill="#6fc18b"/><circle cx="46" cy="18" r="1.5" fill="#21172c"/>');case'brain':return wrap('<path d="M31 14c-10-12-24 0-18 12-10 9-2 25 9 24 2 8 11 7 10 0V14zm2 0c10-12 24 0 18 12 10 9 2 25-9 24-2 8-11 7-10 0V14z" fill="#9b78c8" stroke="#e8c477" stroke-width="2"/><path d="M20 25l8 5-7 8m23-13l-8 5 7 8" fill="none" stroke="#fff0c7" stroke-width="2.5" stroke-linecap="round"/>');default:return wrap('<rect x="7" y="7" width="50" height="50" rx="10" fill="#21172c" stroke="#e8c477" stroke-width="3"/><text x="32" y="40" text-anchor="middle" font-size="22" font-weight="900" fill="#e8c477">'+esc(g.mark)+'</text>')}};
      function renderGames(){gamesEl.innerHTML=data.games.map(g=>'<button class="game" data-game="'+esc(g.title)+'" style="background:'+g.color+'"><span class="art">'+art(g)+'</span><small>'+esc(g.title)+'</small>'+(g.soon?'<span class="soon">Coming soon</span>':'')+'</button>').join('');}
      function renderFilters(){const names=['All',...data.games.map(g=>g.title)];filtersEl.innerHTML=names.map(n=>'<button class="filter '+(n===data.selectedFilter?'active':'')+'" data-filter="'+esc(n)+'">'+esc(n)+'</button>').join('');}
      function renderLobbies(){const rows=data.lobbies.filter(x=>data.selectedFilter==='All'||x.game_name===data.selectedFilter);if(data.loading&&!data.lobbies.length){lobbiesEl.innerHTML='<div class="empty">◌<div class="hint">Finding active game rooms…</div></div>';return;}if(!rows.length){lobbiesEl.innerHTML='<div class="empty">♧<div style="margin-top:8px">No active game rooms</div><div class="hint">When someone opens a public game lobby, it will appear here.</div></div>';return;}
        lobbiesEl.innerHTML=rows.map((x,i)=>'<button class="lobby" data-lobby="'+i+'"><span class="avatar">'+(x.room_dp_url?'<img src="'+esc(x.room_dp_url)+'" alt="">':'🎮')+'</span><span class="info"><span class="name">'+esc(x.game_name)+'</span><span class="sub">'+esc(x.room_name||'TALKZY Room')+' · Host: '+esc(x.host_name||'Player')+'</span><span class="meta">'+Number(x.player_count||1)+'/'+Number(x.max_players||4)+' players · '+(Number(x.bet||0)>0?Number(x.bet).toLocaleString('en-IN')+' Gold Coins':'Free play')+'</span></span><span class="join">JOIN</span></button>').join('');}
      gamesEl.addEventListener('click',e=>{const b=e.target.closest('[data-game]');if(b)send('OPEN_GAME',{name:b.dataset.game});});
      filtersEl.addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(b)send('FILTER_GAME',{name:b.dataset.filter});});
      lobbiesEl.addEventListener('click',e=>{const b=e.target.closest('[data-lobby]');if(b){const rows=data.lobbies.filter(x=>data.selectedFilter==='All'||x.game_name===data.selectedFilter);send('JOIN_LOBBY',{lobby:rows[Number(b.dataset.lobby)]});}});
      renderGames();renderFilters();renderLobbies();
    </script></body></html>`;
  }, [lobbies, loading, selectedFilter]);

  return <View style={{ flex:1, backgroundColor:'#F3F4F9' }}>
    <WebView source={{ html }} originWhitelist={['*']} javaScriptEnabled domStorageEnabled
      onMessage={event => { try { const m=JSON.parse(event.nativeEvent.data); if(m.type==='OPEN_GAME') onOpenGame?.(m.name); if(m.type==='FILTER_GAME') onFilterChange?.(m.name); if(m.type==='JOIN_LOBBY'&&m.lobby) onJoinLobby?.(m.lobby); } catch(_){} }}
      style={{ flex:1, backgroundColor:'#F3F4F9' }} />
  </View>;
}
