import React, { useEffect, useRef, useState } from 'react';
import { Modal, SafeAreaView, View, Text, TouchableOpacity, ScrollView, StatusBar, Animated, Easing, useWindowDimensions, Image } from 'react-native';

const GOLD = '#FFE17A';
const SYMBOLS = [
  { id: 'J', label: 'J', multiplier: 4, letter: true },
  { id: 'Q', label: 'Q', multiplier: 8, letter: true },
  { id: 'K', label: 'K', multiplier: 15, letter: true },
  { id: 'A', label: 'A', multiplier: 25, letter: true },
  { id: 'E', label: '🦅', multiplier: 40 },
  { id: 'T', label: '🐅', multiplier: 100 },
  { id: 'W', label: '🦁', multiplier: 200 },
  { id: 'C', label: '🧰', multiplier: 0 },
  { id: 'F', label: '🎟️', multiplier: 0 },
  { id: 'P', label: '🏆', multiplier: 0 }
];

// Uploaded Billionaire 9 symbol artwork.
const SYMBOL_ART = {
  J: require('./assets/J.png'),
  Q: require('./assets/Q.png'),
  K: require('./assets/K.png'),
  A: require('./assets/A.png'),
  E: require('./assets/Eagle.png'),
  T: require('./assets/tiger.png'),
  W: require('./assets/lion.png'),
  C: require('./assets/Chest.png'),
  F: require('./assets/Free.png'),
  P: require('./assets/Jackpot.png')
};
// 27 selected paylines: each line takes one symbol from each of the 3 columns.
// Order: start at top row (1-9), middle row (10-18), then bottom row (19-27).
const LINES = Array.from({ length: 27 }, (_, index) => {
  const startRow = Math.floor(index / 9);
  const secondColumnRow = Math.floor((index % 9) / 3);
  const thirdColumnRow = index % 3;
  return [[startRow, 0], [secondColumnRow, 1], [thirdColumnRow, 2]];
});
const money = n => Number(n || 0).toLocaleString('en-IN');
const randomSymbol = () => {
  const r = Math.random();
  return r < .17 ? 'J' : r < .32 ? 'Q' : r < .46 ? 'K' : r < .58 ? 'A' : r < .70 ? 'E' : r < .81 ? 'T' : r < .88 ? 'W' : r < .93 ? 'C' : r < .98 ? 'F' : 'P';
};
const randomGrid = () => Array.from({length:3}, () => Array.from({length:3}, randomSymbol));

export default function Billionaire9Panel({ visible, onClose, api }) {
  const { width, height } = useWindowDimensions();
  const [grid, setGrid] = useState([['J','Q','K'],['A','E','T'],['W','C','F']]);
  const [lineBet, setLineBet] = useState(20);
  const [balance, setBalance] = useState(null);
  const [todayWins, setTodayWins] = useState(null);
  const [pool] = useState(2006718474);
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(false);
  const [page, setPage] = useState('game');
  const [history, setHistory] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [message, setMessage] = useState('Select bet · 27 paylines');
  const [winningCells, setWinningCells] = useState([]);
  const roll = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);
  const compact = height < 760;
  const cellSize = Math.min((width - 74) / 3, (height - 440) / 3, 150);

  useEffect(() => {
    if (!visible) {
      setPage('game'); setBusy(false); setAuto(false); setWinningCells([]);
      roll.stopAnimation(); if (timerRef.current) clearInterval(timerRef.current);
      return;
    }
    let active = true;
    const refreshGameState = () => api('/api/games/billionaire9/state').then(data => {
      if (!active) return;
      if (Number.isFinite(Number(data?.balance))) setBalance(Number(data.balance));
      if (Number.isFinite(Number(data?.today_wins))) setTodayWins(Number(data.today_wins));
      if (Array.isArray(data?.top_winners)) setLeaderboard(data.top_winners);
    }).catch(() => {});
    refreshGameState();
    const refreshTimer = setInterval(refreshGameState, 30000);
    return () => { active = false; clearInterval(refreshTimer); };
  }, [visible]);

  useEffect(() => () => {
    roll.stopAnimation();
    if (timerRef.current) clearInterval(timerRef.current);
  }, []);

  const spin = async () => {
    if (busy) return;
    if (typeof api !== 'function') {
      setMessage('Secure game connection unavailable');
      return;
    }
    setBusy(true); setWinningCells([]); setMessage('Connecting to server…');
    try {
      const result = await api('/api/games/billionaire9/spin', {
        method: 'POST',
        body: JSON.stringify({
          lineBet,
          requestKey: 'billionaire9-' + Date.now() + '-' + Math.random().toString(36).slice(2, 14)
        })
      });
      const finalGrid = Array.isArray(result?.grid) ? result.grid : null;
      if (!finalGrid || finalGrid.length !== 3 || finalGrid.some(row => !Array.isArray(row) || row.length !== 3)) {
        throw new Error('The server returned an invalid 3×3 result.');
      }
      setMessage('Spinning…');
      roll.setValue(0);
      Animated.timing(roll, { toValue: 1, duration: 1700, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
      timerRef.current = setInterval(() => setGrid(randomGrid()), 85);
      setTimeout(() => {
        if (timerRef.current) clearInterval(timerRef.current);
        setGrid(finalGrid);
        setWinningCells(Array.isArray(result.winning_cells) ? result.winning_cells : []);
        const win = Number(result.payout || 0);
        setMessage(win > 0 ? 'WIN ' + money(win) : 'No win');
        setBalance(Number(result.balance || 0));
        setTodayWins(Number(result.today_wins || 0));
        setBusy(false);
        if (win > 0) {
          api('/api/games/billionaire9/state').then(state => {
            if (Number.isFinite(Number(state?.balance))) setBalance(Number(state.balance));
            if (Number.isFinite(Number(state?.today_wins))) setTodayWins(Number(state.today_wins));
            if (Array.isArray(state?.top_winners)) setLeaderboard(state.top_winners);
          }).catch(() => {});
        }
      }, 1750);
    } catch (error) {
      if (timerRef.current) clearInterval(timerRef.current);
      setBusy(false);
      setMessage(error?.message || 'Spin failed');
      try {
        const state = await api('/api/games/billionaire9/state');
        setBalance(Number(state?.balance || 0));
        setTodayWins(Number(state?.today_wins || 0));
        if (Array.isArray(state?.top_winners)) setLeaderboard(state.top_winners);
      } catch (_) {}
    }
  };

  const toggleAuto = () => {
    const next = !auto; setAuto(next);
    if (next && !busy) spin();
  };

  const closePage = () => setPage('game');
  const openInfoPage = async name => {
    setPage(name);
    if (name === 'history') {
      try { const data = await api('/api/games/billionaire9/history?limit=30&offset=0'); setHistory(Array.isArray(data?.history) ? data.history : []); } catch (_) { setHistory([]); }
    }
    if (name === 'leaderboard') {
      try { const data = await api('/api/games/billionaire9/top-winners'); setLeaderboard(Array.isArray(data?.winners) ? data.winners : []); } catch (_) { setLeaderboard([]); }
    }
  };
  const panelPadding = compact ? 7 : 9;
  const symbolSize = Math.max(34, Math.min(62, cellSize * .48));

  return (
    <Modal visible={visible} animationType="fade" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={{flex:1,backgroundColor:'#21001F'}}>
        <StatusBar barStyle="light-content" backgroundColor="#350018"/>
        <View style={{flex:1,padding:6,backgroundColor:'#30002F'}}>
          <View style={{height:compact?50:62,alignItems:'center',justifyContent:'center',borderBottomWidth:1,borderBottomColor:'#A87935',marginHorizontal:8}}>
            <View style={{alignItems:'center'}}>
              <Text adjustsFontSizeToFit numberOfLines={1} style={{fontSize:compact?25:34,fontWeight:'1000',color:'#FFE52A',textShadowColor:'#4A001B',textShadowRadius:9,textShadowOffset:{width:1,height:4}}}>JACKPOT <Text style={{color:'#FFF1A0',fontSize:compact?17:23}}>SLOTS</Text></Text>
              <Text style={{color:'#FFD85A',fontSize:10,fontWeight:'900',letterSpacing:3}}>✦ BILLIONAIRE 9 ✦</Text>
            </View>
            <TouchableOpacity onPress={()=>setPage('menu')} accessibilityLabel="Open game menu" style={{position:'absolute',right:2,top:compact?3:6,width:36,height:38,alignItems:'center',justifyContent:'center',borderRadius:11,borderWidth:1.5,borderColor:'#E8C36A',backgroundColor:'#4B155F'}}>
              <Text style={{color:'#FFE99A',fontSize:27,fontWeight:'900',lineHeight:30}}>⋮</Text>
            </TouchableOpacity>
          </View>
          <View style={{flexDirection:'row',gap:7,marginTop:4,marginBottom:6}}>
            <View style={{flex:1,minWidth:0,height:compact?38:44,borderRadius:13,borderWidth:2,borderColor:'#E8C36A',elevation:5,shadowColor:'#E6B84B',shadowOffset:{width:0,height:2},shadowOpacity:0.35,shadowRadius:4,backgroundColor:'#4A001A',alignItems:'center',justifyContent:'center',paddingHorizontal:7}}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'#FFE76D',fontSize:compact?16:20,fontWeight:'1000'}}>🪙 {balance===null?'—':money(balance)}</Text>
            </View>
            <View style={{flex:1,minWidth:0,height:compact?38:44,borderRadius:13,borderWidth:2,borderColor:'#C58AE8',elevation:5,shadowColor:'#C58AE8',shadowOffset:{width:0,height:2},shadowOpacity:0.3,shadowRadius:4,backgroundColor:'#3E0758',alignItems:'center',justifyContent:'center',paddingHorizontal:7}}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'#FFE76D',fontSize:compact?16:20,fontWeight:'1000'}}>🏆 {todayWins===null?'—':money(todayWins)}</Text>
            </View>
          </View>
          <View style={{flexDirection:'row',alignItems:'center',marginBottom:6}}>
            <View style={{backgroundColor:'#4B001A',borderWidth:2,borderColor:'#E7C36B',borderRadius:13,elevation:5,paddingHorizontal:9,paddingVertical:4}}><Text style={{color:'#FFE99A',fontSize:10,fontWeight:'900'}}>🏆 RANK · JACKPOT</Text><Text style={{color:'#FFF2A0',fontSize:compact?15:18,fontWeight:'1000'}}>3,375,737</Text></View>
            <View style={{flex:1,marginLeft:6,backgroundColor:'#6D001B',borderWidth:3,borderColor:'#F3D27A',borderRadius:24,elevation:12,shadowColor:'#F0B83E',shadowOffset:{width:0,height:3},shadowOpacity:0.55,shadowRadius:7,paddingVertical:compact?7:10,alignItems:'center',elevation:8}}><Text adjustsFontSizeToFit numberOfLines={1} style={{color:'#FFE82B',fontSize:compact?21:28,fontWeight:'1000'}}>{money(pool)}</Text></View>
            <View style={{marginLeft:6,width:40,height:40,borderRadius:12,backgroundColor:'#5A1748',borderWidth:2,borderColor:'#E8C36A',elevation:6,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:24}}>🌳</Text></View>
          </View>
          <View style={{width:'100%',alignSelf:'center',aspectRatio:1,maxHeight:width-18,borderWidth:5,borderColor:'#E8C36A',borderRadius:20,padding:6,backgroundColor:'#26002E',elevation:16,shadowColor:'#E9B84F',shadowOffset:{width:0,height:4},shadowOpacity:0.5,shadowRadius:8,justifyContent:'center'}}>
            <View style={{flex:1,justifyContent:'center',gap:4}}>
              {grid.map((row,r)=><View key={'row-'+r} style={{flex:1,flexDirection:'row',gap:4}}>
                {row.map((id,col)=>{
                  const sym=SYMBOLS.find(x=>x.id===id), win=winningCells.some(([rr,cc])=>rr===r&&cc===col);
                  const animal=['W','T','E'].includes(id);
                  const art=SYMBOL_ART[id];
                  return <View key={r+'-'+col} style={{flex:1,minWidth:0,borderWidth:3,borderColor:win?'#FFF3A0':animal?'#E8B84E':'#A86CC7',borderRadius:12,backgroundColor:animal?'#075B35':'#76500B',alignItems:'center',justifyContent:'center',overflow:'hidden',elevation:win?9:4}}>
                    <View pointerEvents="none" style={{position:'absolute',top:3,left:3,right:3,bottom:3,borderWidth:1.5,borderColor:'#E9C879',borderRadius:8}}/>
                    <Image source={art} resizeMode="contain" style={{width:'94%',height:'88%'}}/>
                    {id==='W'&&<Text numberOfLines={1} adjustsFontSizeToFit style={{position:'absolute',bottom:2,left:0,right:0,width:'100%',textAlign:'center',includeFontPadding:false,color:'#FFE65A',fontSize:compact?12:15,lineHeight:compact?13:16,fontWeight:'900',textShadowColor:'#5A1700',textShadowRadius:4}}>WILD</Text>}
                  </View>;
                })}
              </View>)}
            </View>
          </View>
          <View style={{height:compact?47:57,flexDirection:'row',gap:5,marginTop:6}}>
            {[['spin line','27'],['total spin coin',money(lineBet*27)],['win',message.startsWith('WIN ')?message.slice(4):'0']].map(([a,b])=><View key={a} style={s.stat}><Text style={{color:'#F1A4FF',fontSize:compact?10:12,fontWeight:'900'}}>{a}</Text><Text adjustsFontSizeToFit numberOfLines={1} style={{color:'#FFE52A',fontSize:compact?16:21,fontWeight:'1000'}}>{b}</Text></View>)}
          </View>
          <View style={{height:compact?53:65,marginTop:5,borderWidth:2.5,borderColor:'#E6C36C',borderRadius:19,backgroundColor:'#390044',elevation:8,shadowColor:'#D5A64A',shadowOffset:{width:0,height:3},shadowOpacity:0.35,shadowRadius:6,flexDirection:'row',alignItems:'center',justifyContent:'space-around'}}>
            <TouchableOpacity disabled={busy} onPress={()=>setLineBet(v=>Math.max(1,v-10))} style={s.betAdjust}><Text style={s.betAdjustText}>−</Text></TouchableOpacity>
            <Text style={{color:'#E6A4FF',fontSize:compact?27:35,fontWeight:'1000'}}>{money(lineBet*27)}</Text>
            <TouchableOpacity disabled={busy} onPress={()=>setLineBet(v=>Math.min(100000,v+10))} style={s.betAdjust}><Text style={s.betAdjustText}>+</Text></TouchableOpacity>
          </View>
          <View style={{flexDirection:'row',gap:8,marginTop:7}}>
            <TouchableOpacity disabled={busy} onPress={toggleAuto} style={s.autoButton}><Text style={s.actionText}>{auto?'STOP':'AUTO'}</Text></TouchableOpacity>
            <TouchableOpacity disabled={busy} onPress={spin} style={[s.spinButton,{opacity:busy?.7:1}]}><Text style={s.actionText}>{busy?'SPINNING':'SPIN'}</Text></TouchableOpacity>
          </View>
          {page!=='game'&&<View style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(5,0,20,.92)',alignItems:'center',justifyContent:'center',padding:12}}>
            <View style={{width:'100%',maxHeight:'94%',borderWidth:4,borderColor:'#E8C36A',borderRadius:20,elevation:16,shadowColor:'#E8B84F',shadowOffset:{width:0,height:4},shadowOpacity:0.5,shadowRadius:8,backgroundColor:'#2D0038',padding:14}}>
              <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
                <Text style={{color:'#FFF16C',fontSize:20,fontWeight:'900'}}>{page==='menu'?'GAME MENU':page==='rules'?'BILLIONAIRE 9 · RULES':page==='history'?'GAME HISTORY':'TODAY’S TOP 30 WINNERS'}</Text>
                <TouchableOpacity onPress={closePage}><Text style={{color:'#FFF',fontSize:27}}>×</Text></TouchableOpacity>
              </View>
              {page==='menu'?<View style={{gap:10}}>
                {[[ 'rules','📜  Rules' ],[ 'history','🕘  History' ],[ 'leaderboard','🏆  Highest Winners Today · Top 30' ]].map(([key,label])=><TouchableOpacity key={key} onPress={()=>openInfoPage(key)} style={{padding:15,borderRadius:13,borderWidth:1.5,borderColor:'#DDBB6A',backgroundColor:'#4B155F'}}><Text style={{color:'#FFF1A0',fontSize:16,fontWeight:'900'}}>{label}</Text></TouchableOpacity>)}
              </View>:<ScrollView showsVerticalScrollIndicator>
                {page==='rules'?<>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginBottom:5}}>1. HOW TO PLAY</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21}}>The game uses a 3-column × 3-row symbol grid. A winning line contains 3 matching paying symbols, one selected symbol from each column.</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21,marginTop:7}}>There are 27 paylines. Each line is checked independently, and more than one line can win on the same spin.</Text>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>2. BETTING</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21}}>The selected line bet is the stake for each individual payline. Total spin bet = selected line bet × 27 active paylines.</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21,marginTop:6}}>Example: if the line bet is 20 coins, the displayed total spin bet is 540 coins.</Text>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>3. PAYTABLE</Text>
                  {[['J','×4'],['Q','×8'],['K','×15'],['A','×25'],['🦅 Eagle','×40'],['🐅 Tiger','×100'],['🦁 Lion · WILD','×200']].map(([name,mult])=><View key={name} style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:5,borderBottomWidth:1,borderBottomColor:'#9B55B7'}}><Text style={{color:'#FFF',fontSize:14,fontWeight:'800'}}>{name} · 3 on a line</Text><Text style={{color:'#FFE66B',fontSize:14,fontWeight:'900'}}>{mult}</Text></View>)}
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>4. HOW WINNINGS ARE CALCULATED</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21}}>For each winning line: line bet × that symbol's multiplier. All winning-line rewards are added together to calculate the spin's total win.</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21,marginTop:6}}>Example: with a 20-coin line bet, three Q symbols pay 160 coins on that line (20 × 8). If two separate lines win, both line rewards are added.</Text>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>5. WILD SYMBOL</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21}}>The Lion 🦁 is Wild. It can stand in for J, Q, K, A, Eagle or Tiger to complete a three-symbol winning line. Three Lions form a Wild line and use the ×200 multiplier.</Text>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>6. SPECIAL SYMBOL STATUS</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21}}>🧰 Treasure Chest, 🎟️ FREE and 🏆 Jackpot symbols may appear in the grid, but their bonus/mini-game/free-spin/jackpot features are not active in this current build. They do not pay a line multiplier here.</Text>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>7. SPIN & AUTO</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21}}>Tap SPIN to play one round. AUTO starts the next preview spin; tap STOP to turn Auto off. The result is shown after the reels finish.</Text>
                  <Text style={{color:'#FFCF75',fontSize:12,lineHeight:18,marginTop:14,fontStyle:'italic'}}>Important: These rules describe the current in-app code. Special-symbol bonuses, wallet stake deduction and jackpot distribution must be implemented and tested before they can be advertised as active features.</Text>
                </>:page==='history'?(history.length?history.map((h,i)=><View key={h.id||i} style={{paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#B77AD5'}}><Text style={{color:'#FFF',fontSize:13,fontWeight:'800'}}>{h.created_at||h.time||'Spin'} · Bet {money(h.bet_amount??h.bet??0)} · Win {money(h.win_amount??h.win??0)}</Text></View>):<Text style={{color:'#FFF',fontSize:14}}>No game history available.</Text>):(leaderboard.length?leaderboard.slice(0,30).map((w,i)=><View key={w.user_id||w.id||i} style={{flexDirection:'row',alignItems:'center',paddingVertical:9,borderBottomWidth:1,borderBottomColor:'#B77AD5',gap:10}}><Text style={{width:30,color:'#FFE17A',fontWeight:'900',fontSize:15}}>#{i+1}</Text><View style={{flex:1}}><Text numberOfLines={1} style={{color:'#FFF',fontSize:14,fontWeight:'900'}}>{w.display_name||w.user_name||w.name||w.username||'Talkzy User'}</Text><Text style={{color:'#DDBBFF',fontSize:11}}>{w.talkzy_id||w.user_code||''}</Text></View><Text style={{color:'#FFE66B',fontWeight:'900'}}>{money(w.coins??w.total_wins??w.total_win??w.winnings??w.amount??0)}</Text></View>):<Text style={{color:'#FFF',fontSize:14}}>No winners recorded today yet.</Text>)}
              </ScrollView>}
            </View>
          </View>}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const s={
  goldIcon:{width:38,height:38,borderRadius:22,borderWidth:2,borderColor:'#FFE36B',backgroundColor:'#C77A00',alignItems:'center',justifyContent:'center'},
  goldIconText:{fontSize:22,color:'#5B1600',fontWeight:'1000'},
  stat:{flex:1,borderWidth:2.5,borderColor:'#DDBB6A',borderRadius:12,backgroundColor:'#3E0758',elevation:5,shadowColor:'#D7A94A',shadowOffset:{width:0,height:2},shadowOpacity:0.3,shadowRadius:4,alignItems:'center',justifyContent:'center'},
  betAdjust:{width:50,height:50,borderRadius:25,borderWidth:2.5,borderColor:'#FFE58A',backgroundColor:'#8B20B8',alignItems:'center',justifyContent:'center',elevation:10,shadowColor:'#F5B8FF',shadowOffset:{width:0,height:3},shadowOpacity:0.75,shadowRadius:5},
  betAdjustText:{fontSize:35,color:'#FFF4B0',fontWeight:'900',lineHeight:39,textShadowColor:'#4B075F',textShadowOffset:{width:0,height:2},textShadowRadius:3},
  autoButton:{flex:1,paddingVertical:13,borderRadius:18,borderWidth:2.5,borderColor:'#E8C36A',backgroundColor:'#4B155F',alignItems:'center',justifyContent:'center',elevation:9,shadowColor:'#D9A94E',shadowOffset:{width:0,height:3},shadowOpacity:0.45,shadowRadius:5},
  spinButton:{flex:1,paddingVertical:13,borderRadius:18,borderWidth:3,borderColor:'#FFF0A6',backgroundColor:'#A56A12',alignItems:'center',justifyContent:'center',elevation:11,shadowColor:'#F6D46C',shadowOffset:{width:0,height:3},shadowOpacity:0.55,shadowRadius:6},
  actionText:{color:'#FFF4C2',fontSize:25,fontWeight:'1000',letterSpacing:1.2,textShadowColor:'#3B0017',textShadowOffset:{width:0,height:2},textShadowRadius:4},
};
