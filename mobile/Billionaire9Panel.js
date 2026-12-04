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
  const [grid, setGrid] = useState(randomGrid);
  const [lineBet, setLineBet] = useState(20);
  const [balance, setBalance] = useState(null);
  const [pool] = useState(2006718474);
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(false);
  const [page, setPage] = useState('game');
  const [history, setHistory] = useState([]);
  const [message, setMessage] = useState('Select bet · 27 paylines');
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
      setHistory(old => [{ time: new Date().toLocaleTimeString(), bet: lineBet * 27, win: result.total, grid: finalGrid }, ...old].slice(0,30));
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
      <SafeAreaView style={{flex:1,backgroundColor:'#3B003F'}}>
        <StatusBar barStyle="light-content" backgroundColor="#720018"/>
        <View style={{flex:1,padding:6,backgroundColor:'#52006D'}}>
          <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,height:145,backgroundColor:'#A00020',borderBottomWidth:5,borderColor:'#FFD34A'}}/>
          <View style={{height:compact?50:62,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
            <View style={{flexDirection:'row',gap:5}}><TouchableOpacity onPress={()=>showToast('Sound settings')} style={s.goldIcon}><Text style={s.goldIconText}>♫</Text></TouchableOpacity><TouchableOpacity onPress={()=>setPage('history')} style={s.goldIcon}><Text style={s.goldIconText}>▤</Text></TouchableOpacity></View>
            <View style={{flex:1,alignItems:'center'}}><Text adjustsFontSizeToFit numberOfLines={1} style={{fontSize:compact?25:34,fontWeight:'1000',color:'#FFE52A',textShadowColor:'#9B2C00',textShadowRadius:7,textShadowOffset:{width:1,height:4}}}>JACKPOT <Text style={{color:'#FFF1A0',fontSize:compact?17:23}}>SLOTS</Text></Text><Text style={{color:'#FFD85A',fontSize:10,fontWeight:'900',letterSpacing:3}}>✦ BILLIONAIRE 9 ✦</Text></View>
            <View style={{flexDirection:'row',gap:5}}><TouchableOpacity onPress={()=>setPage('rules')} style={s.goldIcon}><Text style={s.goldIconText}>?</Text></TouchableOpacity><TouchableOpacity onPress={onClose} style={s.goldIcon}><Text style={s.goldIconText}>×</Text></TouchableOpacity></View>
          </View>
          <View style={{flexDirection:'row',alignItems:'center',marginBottom:6}}>
            <View style={{backgroundColor:'#790018',borderWidth:2,borderColor:'#FFE27B',borderRadius:12,paddingHorizontal:9,paddingVertical:4}}><Text style={{color:'#FFE99A',fontSize:10,fontWeight:'900'}}>🏆 RANK · JACKPOT</Text><Text style={{color:'#FFF2A0',fontSize:compact?15:18,fontWeight:'1000'}}>3,375,737</Text></View>
            <View style={{flex:1,marginLeft:6,backgroundColor:'#A40016',borderWidth:3,borderColor:'#FFD84A',borderRadius:24,paddingVertical:compact?7:10,alignItems:'center',elevation:8}}><Text adjustsFontSizeToFit numberOfLines={1} style={{color:'#FFE82B',fontSize:compact?21:28,fontWeight:'1000'}}>{money(pool)}</Text></View>
            <View style={{marginLeft:6,width:40,height:40,borderRadius:9,backgroundColor:'#0875A6',borderWidth:2,borderColor:'#FFE16A',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:24}}>🌳</Text></View>
          </View>
          <View style={{width:'100%',alignSelf:'center',aspectRatio:1,maxHeight:width-18,borderWidth:5,borderColor:'#FFD33D',borderRadius:18,padding:5,backgroundColor:'#39005D',elevation:12,justifyContent:'center'}}>
            <View style={{flex:1,justifyContent:'center',gap:4}}>
              {grid.map((row,r)=><View key={'row-'+r} style={{flex:1,flexDirection:'row',gap:4}}>
                {row.map((id,col)=>{
                  const sym=SYMBOLS.find(x=>x.id===id), win=winningCells.some(([rr,cc])=>rr===r&&cc===col);
                  const animal=['W','T','E'].includes(id);
                  const label=id==='W'?'🦁':id==='E'?'🦅':id==='T'?'🐅':id==='C'?'🧰':id==='F'?'FREE':id==='P'?'🏆':sym.label;
                  const art=id==='W'?require('./assets/lion.png'):id==='T'?require('./assets/tiger.png'):null;
                  return <View key={r+'-'+col} style={{flex:1,minWidth:0,borderWidth:3,borderColor:win?'#FFF52C':animal?'#F9B52B':'#E879FF',borderRadius:10,backgroundColor:animal?'#8C1720':'#7100A4',alignItems:'center',justifyContent:'center',overflow:'hidden',elevation:win?9:4}}>
                    <View pointerEvents="none" style={{position:'absolute',top:3,left:3,right:3,bottom:3,borderWidth:1.5,borderColor:'#FFD96B',borderRadius:6}}/>
                    {art?<Image source={art} resizeMode="contain" style={{width:'94%',height:'88%'}}/>:
                      <Text adjustsFontSizeToFit numberOfLines={1} style={{fontSize:Math.max(26,Math.min(62,(width-70)/3*.55)),color:'#FFE17A',fontWeight:'900',fontFamily:sym.letter?'Georgia':undefined,fontStyle:sym.letter?'italic':'normal',textShadowColor:'#FF9D00',textShadowRadius:7}}>{label}</Text>}
                    {id==='W'&&<Text style={{position:'absolute',bottom:2,color:'#FFE65A',fontSize:compact?11:14,fontWeight:'1000',textShadowColor:'#5A1700',textShadowRadius:4}}>WILD</Text>}
                    {id==='F'&&<Text style={{position:'absolute',bottom:4,color:'#FFE65A',fontSize:compact?11:14,fontWeight:'1000'}}>FREE</Text>}
                  </View>;
                })}
              </View>)}
            </View>
          </View>
          <View style={{height:compact?47:57,flexDirection:'row',gap:5,marginTop:6}}>
            {[['spin line','27'],['total spin coin',money(lineBet*27)],['win',message.startsWith('WIN ')?message.slice(4):'0']].map(([a,b])=><View key={a} style={s.stat}><Text style={{color:'#F1A4FF',fontSize:compact?10:12,fontWeight:'900'}}>{a}</Text><Text adjustsFontSizeToFit numberOfLines={1} style={{color:'#FFE52A',fontSize:compact?16:21,fontWeight:'1000'}}>{b}</Text></View>)}
          </View>
          <View style={{height:compact?53:65,marginTop:5,borderTopWidth:3,borderBottomWidth:3,borderColor:'#E2A7FF',borderRadius:17,backgroundColor:'#570078',flexDirection:'row',alignItems:'center',justifyContent:'space-around'}}>
            <TouchableOpacity disabled={busy} onPress={()=>setLineBet(v=>Math.max(1,v-10))} style={s.betAdjust}><Text style={s.betAdjustText}>−</Text></TouchableOpacity>
            <Text style={{color:'#E6A4FF',fontSize:compact?27:35,fontWeight:'1000'}}>{money(lineBet*27)}</Text>
            <TouchableOpacity disabled={busy} onPress={()=>setLineBet(v=>Math.min(100000,v+10))} style={s.betAdjust}><Text style={s.betAdjustText}>+</Text></TouchableOpacity>
          </View>
          <View style={{flexDirection:'row',gap:8,marginTop:7}}>
            <TouchableOpacity disabled={busy} onPress={toggleAuto} style={s.autoButton}><Text style={s.actionText}>{auto?'STOP':'AUTO'}</Text></TouchableOpacity>
            <TouchableOpacity disabled={busy} onPress={spin} style={[s.spinButton,{opacity:busy?.7:1}]}><Text style={s.actionText}>{busy?'SPINNING':'SPIN'}</Text></TouchableOpacity>
          </View>
          <View style={{height:compact?38:46,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:5}}>
            <View style={{flexDirection:'row',alignItems:'center',gap:5}}><Text style={{fontSize:23}}>🪙</Text><Text style={{color:'#FFE4FF',fontSize:compact?17:21,fontWeight:'900'}}>{balance===null?'—':money(balance)}</Text></View>
            <TouchableOpacity onPress={()=>showToast('Recharge is not connected yet')} style={s.recharge}><Text style={{color:'#FFF',fontSize:compact?13:16,fontWeight:'900'}}>Recharge</Text></TouchableOpacity>
          </View>
          {toast?<View pointerEvents="none" style={{position:'absolute',bottom:90,left:30,right:30,padding:10,borderRadius:12,backgroundColor:'#210038',borderWidth:2,borderColor:'#FFDA57',alignItems:'center'}}><Text style={{color:'#FFED8C',fontWeight:'900'}}>{toast}</Text></View>:null}
          {page!=='game'&&<View style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(5,0,20,.92)',alignItems:'center',justifyContent:'center',padding:12}}>
            <View style={{width:'100%',maxHeight:'94%',borderWidth:4,borderColor:'#FFD54B',borderRadius:18,backgroundColor:'#520078',padding:14}}>
              <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
                <Text style={{color:'#FFF16C',fontSize:20,fontWeight:'900'}}>{page==='rules'?'BILLIONAIRE 9 · RULES':'GAME HISTORY'}</Text>
                <TouchableOpacity onPress={closePage}><Text style={{color:'#FFF',fontSize:27}}>×</Text></TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator>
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
                </>:history.length?history.map((h,i)=><View key={i} style={{paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#B77AD5'}}><Text style={{color:'#FFF',fontSize:13,fontWeight:'800'}}>{h.time} · Bet {money(h.bet)} · Win {money(h.win)}</Text></View>):<Text style={{color:'#FFF',fontSize:14}}>No spins recorded in this session.</Text>}
              </ScrollView>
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
  stat:{flex:1,borderWidth:2.5,borderColor:'#FFD95A',borderRadius:9,backgroundColor:'#7100A5',alignItems:'center',justifyContent:'center'},
  betAdjust:{width:48,height:48,borderRadius:30,borderWidth:3,borderColor:'#FFE27A',backgroundColor:'#E6A000',alignItems:'center',justifyContent:'center',elevation:6},
  betAdjustText:{fontSize:38,color:'#7C2600',fontWeight:'1000',lineHeight:42},
  autoButton:{flex:1,paddingVertical:13,borderRadius:18,borderWidth:3,borderColor:'#A9D9FF',backgroundColor:'#087BE8',alignItems:'center',justifyContent:'center',elevation:7},
  spinButton:{flex:1,paddingVertical:13,borderRadius:18,borderWidth:3,borderColor:'#B8FF80',backgroundColor:'#00D21B',alignItems:'center',justifyContent:'center',elevation:7},
  actionText:{color:'#FFF',fontSize:25,fontWeight:'1000',textShadowColor:'#003B9A',textShadowRadius:4},
  recharge:{backgroundColor:'#087BE8',borderWidth:2,borderColor:'#71D7FF',borderRadius:25,paddingHorizontal:18,paddingVertical:7}
};
