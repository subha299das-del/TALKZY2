import React, { useEffect, useRef, useState } from 'react';
import { Modal, SafeAreaView, View, Text, TouchableOpacity, ScrollView, StatusBar, Animated, Easing, useWindowDimensions } from 'react-native';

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
const LINES = [
  [[0,0],[0,1],[0,2]], [[1,0],[1,1],[1,2]], [[2,0],[2,1],[2,2]],
  [[0,0],[1,0],[2,0]], [[0,1],[1,1],[2,1]], [[0,2],[1,2],[2,2]],
  [[0,0],[1,1],[2,2]], [[2,0],[1,1],[0,2]]
];
const money = n => Number(n || 0).toLocaleString('en-IN');
const randomSymbol = () => {
  const r = Math.random();
  return r < .17 ? 'J' : r < .32 ? 'Q' : r < .46 ? 'K' : r < .58 ? 'A' : r < .70 ? 'E' : r < .81 ? 'T' : r < .88 ? 'W' : r < .93 ? 'C' : r < .98 ? 'F' : 'P';
};
const randomGrid = () => Array.from({length:3}, () => Array.from({length:3}, randomSymbol));

export default function Billionaire9Panel({ visible, onClose, api }) {
  const { width, height } = useWindowDimensions();
  const [grid, setGrid] = useState(randomGrid);
  const [lineBet, setLineBet] = useState(20);
  const [balance, setBalance] = useState(null);
  const [pool] = useState(2006718474);
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(false);
  const [page, setPage] = useState('game');
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState('Select bet · 8 paylines');
  const [winningCells, setWinningCells] = useState([]);
  const [toast, setToast] = useState('');
  const roll = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);
  const toastRef = useRef(null);
  const compact = height < 760;
  const cellSize = Math.min((width - 74) / 3, (height - 440) / 3, 150);

  useEffect(() => {
    if (!visible) {
      setPage('game'); setBusy(false); setAuto(false); setWinningCells([]);
      roll.stopAnimation(); if (timerRef.current) clearInterval(timerRef.current);
      if (toastRef.current) clearTimeout(toastRef.current);
      return;
    }
    let active = true;
    api('/api/games/ruby-jackpot/wallet-summary').then(data => {
      if (active) setBalance(Number(data?.balance ?? 0));
    }).catch(() => { if (active) setBalance(null); });
    return () => { active = false; };
  }, [visible]);

  useEffect(() => () => {
    roll.stopAnimation();
    if (timerRef.current) clearInterval(timerRef.current);
    if (toastRef.current) clearTimeout(toastRef.current);
  }, []);

  const showToast = text => {
    setToast(text);
    if (toastRef.current) clearTimeout(toastRef.current);
    toastRef.current = setTimeout(() => setToast(''), 2200);
  };

  const evaluate = finalGrid => {
    let total = 0;
    const hits = [];
    for (const line of LINES) {
      const ids = line.map(([r,c]) => finalGrid[r][c]);
      const base = ids.find(id => id !== 'W') || 'W';
      if (ids.every(id => id === base || id === 'W')) {
        const sym = SYMBOLS.find(s => s.id === base);
        if (sym?.multiplier) { total += lineBet * sym.multiplier; hits.push(...line); }
      }
    }
    return { total, hits };
  };

  const spin = () => {
    if (busy) return;
    setBusy(true); setWinningCells([]); setMessage('Spinning…');
    roll.setValue(0);
    Animated.timing(roll, { toValue: 1, duration: 1700, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    timerRef.current = setInterval(() => setGrid(randomGrid()), 85);
    setTimeout(() => {
      if (timerRef.current) clearInterval(timerRef.current);
      const finalGrid = randomGrid();
      const result = evaluate(finalGrid);
      setGrid(finalGrid); setWinningCells(result.hits);
      setMessage(result.total ? 'WIN ' + money(result.total) : 'No win');
      setHistory(old => [{ time: new Date().toLocaleTimeString(), bet: lineBet * 8, win: result.total, grid: finalGrid }, ...old].slice(0,30));
      setBusy(false);
      if (result.total) showToast('WIN · ' + money(result.total));
      else if (auto) showToast('Next preview spin ready');
    }, 1750);
  };

  const toggleAuto = () => {
    const next = !auto; setAuto(next);
    if (next && !busy) spin();
  };

  const closePage = () => setPage('game');
  const panelPadding = compact ? 7 : 9;
  const symbolSize = Math.max(34, Math.min(62, cellSize * .48));

  return (
    <Modal visible={visible} animationType="fade" presentationStyle="fullScreen" onRequestClose={onClose}>
      <SafeAreaView style={{flex:1, backgroundColor:'#080B22'}}>
        <StatusBar barStyle="light-content" backgroundColor="#091638" />
        <View style={{flex:1, paddingHorizontal:panelPadding, paddingTop:4, paddingBottom:4, backgroundColor:'#0A102D'}}>
          <View pointerEvents="none" style={{position:'absolute', top:0,left:0,right:0,bottom:0,opacity:.34,backgroundColor:'#111D4A'}} />
          <View style={{height:48, flexDirection:'row', alignItems:'center', justifyContent:'space-between', paddingHorizontal:7}}>
            <View style={{flexDirection:'row',alignItems:'center',gap:9}}>
              <View style={{width:37,height:37,borderRadius:22,borderWidth:2,borderColor:'#F5D16C',backgroundColor:'#21182A',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:20}}>🦁</Text></View>
              <View><Text style={{color:'#FFF',fontWeight:'900',fontSize:15}}>TALKZY PLAYER</Text><Text style={{color:'#D5D6F3',fontSize:11}}>BILLIONAIRE 9 · GAME 7</Text></View>
            </View>
            <View style={{flexDirection:'row',gap:17,alignItems:'center'}}>
              <Text style={{color:GOLD,fontSize:22}}>⚙</Text><Text style={{color:'#FFF',fontSize:22}}>◖))</Text>
              <TouchableOpacity onPress={onClose} style={{padding:5}}><Text style={{color:'#FFF',fontSize:22}}>×</Text></TouchableOpacity>
            </View>
          </View>

          <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',borderWidth:2,borderColor:'#FFD75E',borderRadius:25,paddingHorizontal:13,paddingVertical:7,backgroundColor:'#791276',marginTop:4,marginBottom:7}}>
            <View><Text style={{color:'#FFE4A0',fontSize:12}}>💰 MY COINS</Text><Text style={{color:GOLD,fontSize:compact?21:25,fontWeight:'900'}}>{balance === null ? '—' : money(balance)}</Text></View>
            <View style={{alignItems:'flex-end'}}><Text style={{color:'#FFE4A0',fontSize:12}}>🏆 JACKPOT POOL</Text><Text style={{color:GOLD,fontSize:compact?21:25,fontWeight:'900'}}>{money(pool)}</Text></View>
          </View>

          <View style={{flex:1,minHeight:0,borderWidth:4,borderColor:'#E9BE4F',borderRadius:22,padding:7,backgroundColor:'#3B075B',shadowColor:'#FFB900',shadowOpacity:.45,shadowRadius:14,elevation:10}}>
            <View style={{height:compact?44:53,borderRadius:14,borderWidth:3,borderColor:'#FFF0A0',alignItems:'center',justifyContent:'center',backgroundColor:'#E58A00',marginBottom:4}}>
              <Text style={{position:'absolute',top:0,color:'#FFF',fontSize:9,letterSpacing:2,fontWeight:'900'}}>✦ ✦ ✦ ROYAL ✦ ✦ ✦</Text>
              <Text adjustsFontSizeToFit numberOfLines={1} style={{color:'#FFF2B0',fontSize:compact?27:32,fontWeight:'1000',letterSpacing:1,textShadowColor:'#7D2100',textShadowRadius:5,textShadowOffset:{width:0,height:3}}}>BILLIONAIRE 9</Text>
            </View>
            <View style={{height:compact?43:54,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:4}}>
              <View style={{flexDirection:'row',alignItems:'center',gap:5,flex:1}}><Text style={{fontSize:25}}>🏆</Text><Text style={{color:'#FFE27D',fontSize:compact?17:20,fontWeight:'900'}}>GRAND{ '\n' }JACKPOT</Text></View>
              <Text adjustsFontSizeToFit numberOfLines={1} style={{color:GOLD,fontSize:compact?21:25,fontWeight:'900',flex:1,textAlign:'right'}}>{money(pool)}</Text><Text style={{fontSize:24,marginLeft:5}}>🪙</Text>
            </View>
            <View style={{flex:1,minHeight:0,borderWidth:3,borderColor:'#F5C74B',borderRadius:13,padding:5,backgroundColor:'#240044'}}>
              <View style={{flex:1,flexDirection:'row',flexWrap:'wrap',gap:4}}>
                {grid.flatMap((row,r)=>row.map((id,c)=>{
                  const sym=SYMBOLS.find(s=>s.id===id);
                  const isWin=winningCells.some(([rr,cc])=>rr===r&&cc===c);
                  return <View key={r+'-'+c} style={{width:'32.5%',flexGrow:1,flexBasis:0,borderWidth:2.5,borderColor:isWin?'#FFF17A':'#DDA4FF',borderRadius:9,backgroundColor:'#21003F',alignItems:'center',justifyContent:'center',shadowColor:isWin?'#FFF000':'#B45CFF',shadowOpacity:isWin?.8:.18,shadowRadius:isWin?12:4,elevation:isWin?8:2}}>
                    <Text adjustsFontSizeToFit numberOfLines={1} style={{fontSize:symbolSize,color:'#FFE17A',fontWeight:'900',fontFamily:sym.letter?'Georgia':undefined,fontStyle:sym.letter?'italic':'normal',textShadowColor:'#FF9D00',textShadowRadius:sym.letter?8:3}}>{sym.label}</Text>
                  </View>;
                }))}
              </View>
            </View>
            <View style={{height:compact?39:46,flexDirection:'row',gap:5,marginTop:6}}>
              {['LINES 8','LINE BET '+lineBet,'TOTAL '+money(lineBet*8)].map((v,i)=><View key={v} style={{flex:1,borderWidth:2,borderColor:'#DCA5FF',borderRadius:8,backgroundColor:'#581080',alignItems:'center',justifyContent:'center'}}><Text adjustsFontSizeToFit numberOfLines={1} style={{color:'#FFF0A6',fontSize:compact?12:14,fontWeight:'900'}}>{v}</Text></View>)}
            </View>
          </View>

          <View style={{borderWidth:2,borderColor:'#DDA7FF',borderRadius:17,backgroundColor:'#551078',padding:compact?7:9,marginTop:8}}>
            <View style={{flexDirection:'row',gap:6,marginBottom:7}}>
              {[20,40,100].map(v=><TouchableOpacity key={v} onPress={()=>!busy&&setLineBet(v)} style={{flex:1,paddingVertical:compact?8:10,borderRadius:10,borderWidth:2,borderColor:lineBet===v?'#FFF':'#F0C66D',backgroundColor:lineBet===v?'#FFB21B':'#4A0B73',alignItems:'center'}}><Text style={{color:lineBet===v?'#5A1600':'#FFE17A',fontWeight:'900',fontSize:compact?14:16}}>{v} / LINE</Text></TouchableOpacity>)}
            </View>
            <View style={{flexDirection:'row',gap:8}}>
              <TouchableOpacity disabled={busy} onPress={toggleAuto} style={{flex:1,paddingVertical:compact?13:16,borderRadius:13,borderWidth:3,borderColor:'#FFECA0',backgroundColor:auto?'#C94A35':'#777',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#FFF',fontWeight:'1000',fontSize:compact?22:26}}>{auto?'STOP AUTO':'AUTO'}</Text></TouchableOpacity>
              <TouchableOpacity disabled={busy} onPress={spin} style={{flex:1,paddingVertical:compact?13:16,borderRadius:13,borderWidth:3,borderColor:'#D5FF9B',backgroundColor:'#00BC36',alignItems:'center',justifyContent:'center',opacity:busy?.7:1}}><Text style={{color:'#FFF',fontWeight:'1000',fontSize:compact?22:26}}>{busy?'SPINNING':'SPIN'}</Text></TouchableOpacity>
            </View>
          </View>
          <View style={{height:34,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:5}}>
            <Text style={{color:'#F8D7FF',fontSize:11}}>{balance===null?'Coins unavailable':money(balance)+' coins'}</Text>
            <Text numberOfLines={1} style={{color:'#F8D7FF',fontSize:10,flex:1,textAlign:'center'}}>{message}</Text>
            <TouchableOpacity onPress={()=>setPage('rules')} style={{paddingHorizontal:7,paddingVertical:5,backgroundColor:'#3C1268',borderRadius:15,borderWidth:1,borderColor:'#C68CFF'}}><Text style={{color:'#FFE98D',fontSize:10,fontWeight:'900'}}>GAME RULE</Text></TouchableOpacity>
            <TouchableOpacity onPress={()=>setPage('history')} style={{paddingHorizontal:7,paddingVertical:5,backgroundColor:'#3C1268',borderRadius:15,borderWidth:1,borderColor:'#C68CFF',marginLeft:4}}><Text style={{color:'#FFE98D',fontSize:10,fontWeight:'900'}}>HISTORY</Text></TouchableOpacity>
          </View>

          {toast ? <View pointerEvents="none" style={{position:'absolute',bottom:105,left:35,right:35,padding:10,borderRadius:12,backgroundColor:'#210038',borderWidth:2,borderColor:'#FFDA57',alignItems:'center'}}><Text style={{color:'#FFED8C',fontWeight:'900'}}>{toast}</Text></View> : null}
          {page !== 'game' && <View style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(5,0,20,.88)',alignItems:'center',justifyContent:'center',padding:18}}>
            <View style={{width:'100%',maxHeight:'90%',borderWidth:4,borderColor:'#FFD54B',borderRadius:18,backgroundColor:'#520078',padding:14}}>
              <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:12}}><Text style={{color:'#FFF16C',fontSize:20,fontWeight:'900'}}>{page==='rules'?'BILLIONAIRE 9 RULES':'GAME HISTORY'}</Text><TouchableOpacity onPress={closePage}><Text style={{color:'#FFF',fontSize:25}}>×</Text></TouchableOpacity></View>
              <ScrollView>
                {page==='rules' ? <>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:22}}>• 3×3 slot grid with 8 paylines: 3 horizontal, 3 vertical and 2 diagonal.</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:22,marginTop:8}}>• Three matching symbols on a line win. Lion 🦁 is Wild and substitutes for regular symbols.</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:22,marginTop:8}}>• Line reward = line bet × symbol multiplier. Wins from different lines are added together.</Text>
                  <Text style={{color:'#FFE17A',fontSize:14,lineHeight:24,marginTop:12,fontWeight:'900'}}>J · ×4   Q · ×8   K · ×15   A · ×25   Eagle · ×40   Tiger · ×100   Lion Wild · ×200</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:22,marginTop:10}}>• Three Chest symbols open the bonus mini-game. Three Free Spin symbols award 3 free chances. Jackpot combinations award a share of the Grand Jackpot pool.</Text>
                  <Text style={{color:'#FFDCA0',fontSize:12,lineHeight:19,marginTop:12}}>Pool contribution thresholds and bonus settlement must be connected to the server game engine before real play.</Text>
                </> : history.length ? history.map((h,i)=><View key={i} style={{paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#B77AD5'}}><Text style={{color:'#FFF',fontSize:13,fontWeight:'800'}}>{h.time} · Bet {money(h.bet)} · Win {money(h.win)}</Text><Text style={{color:'#FFE17A',fontSize:18,marginTop:3}}>{h.grid.map(row=>row.map(id=>SYMBOLS.find(s=>s.id===id).label).join('  ')).join('   /   ')}</Text></View>) : <Text style={{color:'#FFF',fontSize:14}}>No spins recorded in this session.</Text>}
              </ScrollView>
            </View>
          </View>}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
