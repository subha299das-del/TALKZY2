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
      const art=g=>{const m=esc(g.mark);if(g.art==='ludo')return '<span style="font-size:26px">🎲</span>';if(g.art==='carrom')return '<span style="font-size:28px">◉</span>';if(g.art==='cards'||g.art==='jackaroo')return '<span style="font-size:21px">🂡</span>';if(g.art==='uno')return '<span style="font-size:25px">✦</span>';if(g.art==='monster')return '<span style="font-size:26px">👾</span>';if(g.art==='truth')return '<span style="font-size:29px">?</span>';if(g.art==='snake')return '<span style="font-size:27px">🐍</span>';if(g.art==='brain')return '<span style="font-size:28px">Ψ</span>';return '<span style="font-size:21px">'+m+'</span>'};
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
