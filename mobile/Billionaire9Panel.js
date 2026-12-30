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
const money = n => Number(n || 0).toLocaleString('en-IN');
const PAYLINE_PATTERNS = Array.from({ length: 27 }, (_, index) => ({
  number: index + 1,
  rows: [Math.floor(index / 9), Math.floor((index % 9) / 3), index % 3]
}));



function BillionaireReelColumn({ columnIndex, finalSymbols, spinning, resultReady, winningCells, winningPulse, compact }) {
  const offset = useRef(new Animated.Value(0)).current;
  const animationRef = useRef(null);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [track, setTrack] = useState(() => Array.from({ length: 20 }, (_, i) => SYMBOLS[(i * 3 + columnIndex) % SYMBOLS.length].id));
  const rowHeight = viewportHeight > 0 ? viewportHeight / 3 : 1;
  const stopDelay = [900, 1700, 2500][columnIndex];
  const finalSymbolsKey = finalSymbols.join('|');

  // Start all three reels together as soon as the spin begins. This loop is
  // independent of result arrival so no reel pauses while waiting for the server.
  useEffect(() => {
    if (!spinning || viewportHeight <= 0) {
      animationRef.current?.stop();
      offset.stopAnimation();
      offset.setValue(0);
      if (!spinning) setTrack(finalSymbols);
      return undefined;
    }

    const cycle = SYMBOLS.map(item => item.id);
    setTrack([...cycle, ...cycle, ...cycle, ...cycle]);
    offset.setValue(0);
    animationRef.current = Animated.loop(Animated.timing(offset, {
      toValue: -rowHeight * cycle.length,
      duration: 760,
      easing: Easing.linear,
      useNativeDriver: true
    }));
    animationRef.current.start();

    return () => {
      animationRef.current?.stop();
    };
  }, [spinning, viewportHeight, rowHeight, offset]);

  // Once the fixed server grid arrives, keep every reel moving for its shared
  // lead-in. Then stop left, middle and right in order, each landing on its
  // exact server-provided column without changing the visible result symbols.
  useEffect(() => {
    if (!spinning || !resultReady || viewportHeight <= 0) return undefined;

    const filler = Array.from({ length: 15 }, (_, i) => SYMBOLS[(i * 7 + columnIndex * 3 + 2) % SYMBOLS.length].id);
    setTrack([...filler, ...finalSymbols]);

    const stopTimer = setTimeout(() => {
      animationRef.current?.stop();
      offset.stopAnimation(currentOffset => {
        const safeOffset = Number.isFinite(currentOffset) ? currentOffset : 0;
        offset.setValue(safeOffset);
        const remainingRows = Math.max(1, 15 + safeOffset / rowHeight);
        Animated.timing(offset, {
          toValue: -rowHeight * 15,
          duration: Math.max(800, Math.min(1350, Math.round(remainingRows * 90))),
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true
        }).start();
      });
    }, stopDelay);

    return () => clearTimeout(stopTimer);
  }, [spinning, resultReady, viewportHeight, rowHeight, columnIndex, stopDelay, finalSymbolsKey, offset]);

  const renderSymbol = (id, visibleRow, trackIndex) => {
    const win = winningCells.some(([r, c]) => c === columnIndex && r === visibleRow);
    const animal = ['W', 'T', 'E'].includes(id);
    const art = SYMBOL_ART[id];
    return (
      <View key={trackIndex} style={{ height: rowHeight, width: '100%', padding: 2 }}>
        <Animated.View style={[{ flex: 1, borderWidth: 3, borderColor: animal ? '#E8B84E' : '#F1A6C1', borderRadius: 12, backgroundColor: animal ? '#075B35' : '#6B1230', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', elevation: win ? 12 : 4 }, win ? { borderColor: winningPulse.interpolate({ inputRange: [0, 1], outputRange: ['#FFD700', '#FFFFFF'] }), transform: [{ scale: winningPulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.045] }) }] } : null]}>
          <View pointerEvents="none" style={{ position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderWidth: 1.5, borderColor: '#E9C879', borderRadius: 8 }} />
          <Image source={art} resizeMode="contain" style={{ width: '94%', height: '88%' }} />
          {id === 'W' && <Text numberOfLines={1} adjustsFontSizeToFit style={{ position: 'absolute', bottom: 2, left: 0, right: 0, textAlign: 'center', includeFontPadding: false, color: '#FFE65A', fontSize: compact ? 12 : 15, lineHeight: compact ? 13 : 16, fontWeight: '900', textShadowColor: '#5A1700', textShadowRadius: 4 }}>WILD</Text>}
        </Animated.View>
      </View>
    );
  };

  return (
    <View onLayout={event => setViewportHeight(event.nativeEvent.layout.height)} style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
      <Animated.View style={{ width: '100%', transform: [{ translateY: offset }] }}>
        {track.map((id, index) => renderSymbol(id, index >= track.length - 3 ? index - (track.length - 3) : index % 3, index))}
      </Animated.View>
    </View>
  );
}

export default function Billionaire9Panel({ visible, onClose, onOpenWallet, api, walletBalance = 0 }) {
  const { width, height } = useWindowDimensions();
  const [grid, setGrid] = useState([['J','Q','K'],['A','E','T'],['W','C','F']]);
  const [lineBet, setLineBet] = useState(20);
  const [balance, setBalance] = useState(null);
  useEffect(() => { setBalance(Number(walletBalance) || 0); }, [walletBalance]);
  const [todayWins, setTodayWins] = useState(null);
  const [freeSpinsRemaining, setFreeSpinsRemaining] = useState(0);
  const [chestPending, setChestPending] = useState(null);
  const [chestSelection, setChestSelection] = useState([]);
  const [claimingChest, setClaimingChest] = useState(false);
  const [jackpotPopup, setJackpotPopup] = useState(null);
  const [busy, setBusy] = useState(false);
  const [auto, setAuto] = useState(false);
  const [page, setPage] = useState('game');
  const [history, setHistory] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [infoError, setInfoError] = useState('');
  const [message, setMessage] = useState('Select bet · 27 paylines');
  const [winningCells, setWinningCells] = useState([]);
  const winningPulse = useRef(new Animated.Value(0)).current;
  const winningPulseAnimation = useRef(null);
  const [reelsSpinning, setReelsSpinning] = useState(false);
  const [reelResult, setReelResult] = useState(null);
  const roll = useRef(new Animated.Value(0)).current;
  const sheen = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);
  const spinTimeoutRef = useRef(null);
  const autoTimeoutRef = useRef(null);
  const autoRef = useRef(false);
  const visibleRef = useRef(visible);
  const compact = height < 760;
  const reelPanelSize = Math.max(180, Math.min(width - 18, height - 450));
  const cellSize = Math.min((reelPanelSize - 34) / 3, 150);

  useEffect(() => {
    visibleRef.current = visible;
    if (!visible) {
      setPage('game'); setBusy(false); setAuto(false); autoRef.current=false; winningPulseAnimation.current?.stop(); winningPulse.stopAnimation(); winningPulse.setValue(0); setWinningCells([]); setReelsSpinning(false); setReelResult(null);
      roll.stopAnimation();
      if (timerRef.current) clearInterval(timerRef.current);
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
      timerRef.current = null; spinTimeoutRef.current = null; autoTimeoutRef.current = null;
      return;
    }
    let active = true;
    const refreshGameState = () => api('/api/games/billionaire9/state').then(data => {
      if (!active) return;
      if (Number.isFinite(Number(data?.balance))) setBalance(Number(data.balance));
      if (Number.isFinite(Number(data?.today_wins))) setTodayWins(Number(data.today_wins));
      setFreeSpinsRemaining(Math.max(0, Number(data?.free_spins_remaining || 0)));
      if (Number(data?.free_spins_remaining || 0) > 0 && Number.isFinite(Number(data?.free_spin_line_bet))) setLineBet(Number(data.free_spin_line_bet));
      if (Array.isArray(data?.top_winners)) setLeaderboard(data.top_winners);
      setChestPending(data?.chest_pending?.pending ? data.chest_pending : null);
    }).catch(() => {});
    refreshGameState();
    const refreshTimer = setInterval(refreshGameState, 30000);
    return () => { active = false; clearInterval(refreshTimer); };
  }, [visible]);

  useEffect(() => {
    if (!visible) { sheen.stopAnimation(); sheen.setValue(0); return; }
    const sweep = Animated.loop(Animated.sequence([
      Animated.timing(sheen, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      Animated.delay(650)
    ]));
    sweep.start();
    return () => { sweep.stop(); sheen.stopAnimation(); };
  }, [visible, sheen]);

  useEffect(() => () => {
    visibleRef.current = false;
    roll.stopAnimation();
    winningPulseAnimation.current?.stop();
    winningPulse.stopAnimation();
    if (timerRef.current) clearInterval(timerRef.current);
    if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
    if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
  }, []);

  const spin = async () => {
    if (busy) return;
    if (chestPending?.pending) { setMessage('Choose your 3 Treasure Chests first'); return; }
    if (typeof api !== 'function') {
      setMessage('Secure game connection unavailable');
      return;
    }

    const spinCost = lineBet * 27;
    if (freeSpinsRemaining <= 0 && balance !== null && balance < spinCost) {
      setMessage('Insufficient coins');
      return;
    }

    // Start the visual reels and reflect the stake immediately on tap.
    // The server remains authoritative for the actual wallet debit and result.
    setBusy(true);
    winningPulseAnimation.current?.stop();
    winningPulse.stopAnimation();
    winningPulse.setValue(0);
    setWinningCells([]);
    setMessage('Spinning…');
    if (freeSpinsRemaining <= 0) setBalance(current => current === null ? current : Math.max(0, current - spinCost));

    setReelResult(null);
    setReelsSpinning(true);
    if (timerRef.current) clearInterval(timerRef.current);
    if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);

    let finalGrid = null;
    try {
      const result = await api('/api/games/billionaire9/spin', {
        method: 'POST',
        body: JSON.stringify({
          lineBet,
          requestKey: 'billionaire9-' + Date.now() + '-' + Math.random().toString(36).slice(2, 14)
        })
      });
      if (!visibleRef.current) { setBusy(false); return; }

      finalGrid = Array.isArray(result?.grid) ? result.grid : null;
      if (!finalGrid || finalGrid.length !== 3 || finalGrid.some(row => !Array.isArray(row) || row.length !== 3)) {
        throw new Error('The server returned an invalid 3×3 result.');
      }
      setReelResult(finalGrid);

      // The three animated columns now decelerate in sequence onto the
      // exact server-generated symbols.
      spinTimeoutRef.current = setTimeout(() => {
        spinTimeoutRef.current = null;
        setGrid(finalGrid);
        setReelsSpinning(false);
        setReelResult(null);
        const settledWinningCells = Array.isArray(result.winning_cells) ? result.winning_cells : [];
        setWinningCells(settledWinningCells);
        if (settledWinningCells.length > 0) {
          winningPulseAnimation.current = Animated.loop(Animated.sequence([
            Animated.timing(winningPulse, { toValue: 1, duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
            Animated.timing(winningPulse, { toValue: 0, duration: 420, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
            Animated.delay(160)
          ]));
          winningPulseAnimation.current.start();
        }
        const win = Number(result.payout || 0);
        const remainingFree = Math.max(0, Number(result.free_spins_remaining || 0));
        setFreeSpinsRemaining(remainingFree);
        if (remainingFree > 0 && Number.isFinite(Number(result.line_bet))) setLineBet(Number(result.line_bet));
        const chestTriggered = Boolean(result.chest_pending?.triggered || result.chest_pending?.pending);
        const jackpotMultiplier = Math.max(0, Number(result.jackpot_multiplier || 0));
        const jackpotPayout = Math.max(0, Number(result.jackpot_payout || 0));
        if (jackpotMultiplier > 0) {
          setJackpotPopup({ multiplier: jackpotMultiplier, payout: jackpotPayout });
          // Pause auto-spin so the Jackpot reward is seen and collected before another spin.
          setAuto(false);
          autoRef.current = false;
          if (autoTimeoutRef.current) { clearTimeout(autoTimeoutRef.current); autoTimeoutRef.current = null; }
        }
        if (chestTriggered) { setChestPending(result.chest_pending); setChestSelection([]); setAuto(false); autoRef.current = false; }
        const bonusText = [jackpotMultiplier > 0 ? 'JACKPOT ' + jackpotMultiplier + 'X · WIN ' + money(jackpotPayout) : '', chestTriggered ? 'TREASURE CHEST BONUS · SELECT 3' : '', Number(result.free_spins_awarded || 0) > 0 ? '3 FREE SPINS AWARDED' : result.is_free_spin ? 'FREE SPIN · ' + remainingFree + ' LEFT' : ''].filter(Boolean).join(' · ');
        setMessage([bonusText, win > 0 ? 'WIN ' + money(win) : ''].filter(Boolean).join(' · ') || 'No win');
        setBalance(Number(result.balance ?? 0));
        setTodayWins(Number(result.today_wins || 0));
        setBusy(false);

        if (autoRef.current && visibleRef.current && !chestTriggered && jackpotMultiplier <= 0) {
          autoTimeoutRef.current = setTimeout(() => {
            autoTimeoutRef.current = null;
            if (autoRef.current && visibleRef.current) spin();
          }, 300);
        }
        if (win > 0) {
          api('/api/games/billionaire9/state').then(state => {
            if (Number.isFinite(Number(state?.balance))) setBalance(Number(state.balance));
            if (Number.isFinite(Number(state?.today_wins))) setTodayWins(Number(state.today_wins));
            if (Array.isArray(state?.top_winners)) setLeaderboard(state.top_winners);
          }).catch(() => {});
        }
      }, 4300);
    } catch (error) {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
      setReelsSpinning(false);
      setReelResult(null);
      if (spinTimeoutRef.current) clearTimeout(spinTimeoutRef.current);
      spinTimeoutRef.current = null;
      if (!visibleRef.current) { setBusy(false); return; }
      setBusy(false);
      autoRef.current = false;
      setAuto(false);
      setMessage(error?.message || 'Spin failed');
      try {
        const state = await api('/api/games/billionaire9/state');
        setBalance(Number(state?.balance || 0));
        setTodayWins(Number(state?.today_wins || 0));
        if (Array.isArray(state?.top_winners)) setLeaderboard(state.top_winners);
      } catch (_) {}
    }
  };

  const claimTreasureChest = async () => {
    if (claimingChest || chestSelection.length !== 3) return;
    setClaimingChest(true);
    try {
      const result = await api('/api/games/billionaire9/chest/select', {
        method: 'POST',
        body: JSON.stringify({ multipliers: chestSelection })
      });
      setBalance(Number(result.balance ?? balance ?? 0));
      setChestPending(null);
      setChestSelection([]);
      setMessage('TREASURE CHEST WIN ' + money(result.reward || 0));
    } catch (error) {
      setMessage(error?.message || 'Treasure Chest selection failed');
    } finally {
      setClaimingChest(false);
    }
  };

  const toggleAuto = () => {
    const next = !auto; setAuto(next); autoRef.current=next;
    if (!next && autoTimeoutRef.current) {
      clearTimeout(autoTimeoutRef.current);
      autoTimeoutRef.current = null;
    }
    if (next && !busy) spin();
  };

  const closePage = () => setPage('game');
  const openInfoPage = async name => {
    setPage(name);
    setInfoError('');
    if (name === 'history') {
      try { const data = await api('/api/games/billionaire9/history?limit=30&offset=0'); setHistory(Array.isArray(data?.history) ? data.history : []); }
      catch (error) { setHistory([]); setInfoError(error?.message || 'Could not load Billionaire 9 history.'); }
    }
    if (name === 'leaderboard') {
      try { const data = await api('/api/games/billionaire9/top-winners'); setLeaderboard(Array.isArray(data?.winners) ? data.winners : []); }
      catch (error) { setLeaderboard([]); setInfoError(error?.message || 'Could not load today’s winners.'); }
    }
  };
  const panelPadding = compact ? 7 : 9;
  const symbolSize = Math.max(34, Math.min(62, cellSize * .48));

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <SafeAreaView style={{flex:1,backgroundColor:'transparent'}}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent/>
        <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.52)',justifyContent:'flex-end'}}>
        <View style={{width:'100%',height:'80%',borderTopLeftRadius:22,borderTopRightRadius:22,borderBottomLeftRadius:0,borderBottomRightRadius:0,borderWidth:2,borderBottomWidth:0,borderColor:'#E7A9BF',backgroundColor:'#5A102B',overflow:'hidden',elevation:28}}>
        <View style={{flex:1,backgroundColor:'#5A102B',overflow:'hidden'}}>
          <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#5A102B'}}/>
          <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,height:'58%',backgroundColor:'rgba(255,226,238,0.10)'}}/>
          <View pointerEvents="none" style={{position:'absolute',top:0,left:0,right:0,height:3,backgroundColor:'rgba(255,255,255,0.52)'}}/>
          <Animated.View pointerEvents="none" style={{position:'absolute',top:-height*.12,bottom:-height*.12,width:width*.34,left:0,backgroundColor:'rgba(255,255,255,0.13)',transform:[{translateX:sheen.interpolate({inputRange:[0,1],outputRange:[-width*.55,width*1.7]})},{rotate:'18deg'}]}}/>
          <View style={{height:compact?54:66,alignItems:'center',justifyContent:'center',borderBottomWidth:1,borderBottomColor:'#E7A9BF',marginHorizontal:8}}>
            <View style={{alignItems:'center',justifyContent:'center'}}>
              <Text style={{color:'#E7C5A0',fontFamily:'serif',fontSize:compact?8:9,fontWeight:'900',letterSpacing:compact?3:4,textShadowColor:'#26000D',textShadowRadius:4}}>JACKPOT SLOTS</Text>
              <Text adjustsFontSizeToFit numberOfLines={1} style={{color:'#FFE39A',fontFamily:'serif',fontSize:compact?27:36,fontWeight:'900',letterSpacing:compact?1.2:2,textShadowColor:'#4A001B',textShadowRadius:10,textShadowOffset:{width:1,height:4}}}>{'✦ BILLIONAIRE 9 ✦'}</Text>
            </View>
            <TouchableOpacity onPress={()=>setPage('menu')} accessibilityLabel="Open game menu" style={{position:'absolute',right:2,top:compact?3:6,width:36,height:38,alignItems:'center',justifyContent:'center',borderRadius:11,borderWidth:1.5,borderColor:'#D7E0E8',backgroundColor:'#7D2443'}}>
              <Text style={{color:'#FFE99A',fontSize:27,fontWeight:'900',lineHeight:30}}>⋮</Text>
            </TouchableOpacity>
          </View>
          <View style={{flexDirection:'row',gap:7,marginTop:4,marginBottom:6}}>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open Wallet" activeOpacity={0.8} onPress={onOpenWallet} style={{flex:1,minWidth:0,height:compact?38:44,borderRadius:13,borderWidth:2,borderColor:'#D7E0E8',elevation:5,shadowColor:'#DCE8F2',shadowOffset:{width:0,height:2},shadowOpacity:0.35,shadowRadius:4,backgroundColor:'#7B1C3C',alignItems:'center',justifyContent:'center',paddingHorizontal:7}}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'#F5F8FB',fontSize:compact?16:20,fontWeight:'1000'}}>🪙 {balance===null?'—':money(balance)}</Text>
            </TouchableOpacity>
            <View style={{flex:1,minWidth:0,height:compact?38:44,borderRadius:13,borderWidth:2,borderColor:'#AAB8C5',elevation:5,shadowColor:'#C58AE8',shadowOffset:{width:0,height:2},shadowOpacity:0.3,shadowRadius:4,backgroundColor:'#842548',alignItems:'center',justifyContent:'center',paddingHorizontal:7}}>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'#F5F8FB',fontSize:compact?16:20,fontWeight:'1000'}}>🏆 {todayWins===null?'—':money(todayWins)}</Text>
            </View>
          </View>
          <View style={{width:'100%',alignSelf:'center',aspectRatio:1,maxHeight:reelPanelSize,flexShrink:1,borderWidth:5,borderColor:'#FFD700',borderRadius:20,padding:6,backgroundColor:'#310617',elevation:18,shadowColor:'#DCE8F2',shadowOffset:{width:0,height:5},shadowOpacity:0.62,shadowRadius:10,justifyContent:'center'}}>
            <View pointerEvents="none" style={{position:'absolute',top:3,left:10,right:10,height:14,borderRadius:12,backgroundColor:'rgba(255,255,255,0.18)'}}/>
            <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
              {[0, 1, 2].map(col => (
                <View key={'reel-' + col} style={{ flex: 1, borderRadius: 12, backgroundColor: '#310617', overflow: 'hidden' }}>
                  <BillionaireReelColumn
                    columnIndex={col}
                    finalSymbols={reelResult ? reelResult.map(row => row[col]) : grid.map(row => row[col])}
                    spinning={reelsSpinning}
                    resultReady={!!reelResult}
                    winningCells={winningCells}
                    winningPulse={winningPulse}
                    compact={compact}
                  />
                </View>
              ))}
            </View>
          </View>
          <View style={{height:compact?47:57,flexDirection:'row',gap:5,marginTop:6}}>
            {[['PAYLINES','27'],['TOTAL SPIN COST',money(lineBet*27)],['WIN',message.startsWith('WIN ')?message.slice(4):'0']].map(([a,b])=><View key={a} style={s.stat}><Text style={{color:'#D4DEE7',fontSize:compact?8:9,fontWeight:'900'}}>{a}</Text><Text adjustsFontSizeToFit numberOfLines={1} style={{color:'#F4F8FC',fontSize:compact?16:21,fontWeight:'1000'}}>{b}</Text></View>)}
          </View>
          <View style={{height:compact?38:44,marginTop:2,transform:[{translateY:-6}],borderWidth:2,borderColor:'#FFD4A0',borderRadius:14,backgroundColor:'#842548',elevation:6,shadowColor:'#DCE8F2',shadowOffset:{width:0,height:2},shadowOpacity:0.3,shadowRadius:4,flexDirection:'row',alignItems:'center',justifyContent:'space-around'}}>
            <TouchableOpacity disabled={busy || freeSpinsRemaining>0} onPress={()=>setLineBet(v=>Math.max(10,v-10))} style={s.betAdjustSmall}><Text style={s.betAdjustTextSmall}>−</Text></TouchableOpacity>
            <View style={{alignItems:'center',justifyContent:'center',flex:1}}><Text style={{color:'#FFF0A8',fontSize:compact?22:27,fontWeight:'1000'}}>{money(lineBet)}</Text></View>
            <TouchableOpacity disabled={busy || freeSpinsRemaining>0} onPress={()=>setLineBet(v=>Math.min(100000,v+10))} style={s.betAdjustSmall}><Text style={s.betAdjustTextSmall}>+</Text></TouchableOpacity>
          </View>
          <View style={{flexDirection:'row',gap:8,marginTop:4,marginBottom:24,transform:[{translateY:-6}]}}>
            <TouchableOpacity disabled={busy && !auto} onPress={toggleAuto} style={s.autoButton}><Text style={s.actionText}>{auto?'STOP AUTO':'AUTO'}</Text></TouchableOpacity>
            <TouchableOpacity disabled={busy} onPress={spin} style={[s.spinButton,{opacity:busy?.7:1}]}><Text style={s.actionText}>{busy?'SPINNING':'SPIN'}</Text></TouchableOpacity>
          </View>
          {jackpotPopup&&<View style={{position:'absolute',top:0,left:0,right:0,bottom:0,zIndex:30,backgroundColor:'rgba(8,2,18,.94)',alignItems:'center',justifyContent:'center',padding:18}}>
            <View style={{width:'100%',maxWidth:390,borderRadius:24,borderWidth:3,borderColor:'#FFE66B',backgroundColor:'#271044',padding:22,alignItems:'center',elevation:28}}>
              <Text style={{fontSize:34}}>🏆</Text>
              <Text style={{color:'#FFE66B',fontSize:27,fontWeight:'900',textAlign:'center',marginTop:6}}>JACKPOT!</Text>
              <Text style={{color:'#FFF',fontSize:19,fontWeight:'900',marginTop:12}}>{jackpotPopup.multiplier}× MULTIPLIER</Text>
              <Text style={{color:'#A9FFDB',fontSize:24,fontWeight:'900',marginTop:8}}>+{money(jackpotPopup.payout)} COINS</Text>
              <Text style={{color:'#E9D9FF',fontSize:12,textAlign:'center',marginTop:8}}>Your Jackpot reward has been credited to your main wallet.</Text>
              <TouchableOpacity onPress={()=>setJackpotPopup(null)} style={{marginTop:18,paddingVertical:13,paddingHorizontal:32,borderRadius:14,backgroundColor:'#FFE16B'}}>
                <Text style={{color:'#29123E',fontSize:15,fontWeight:'900'}}>COLLECT</Text>
              </TouchableOpacity>
            </View>
          </View>}
          {chestPending?.pending&&<View style={{position:'absolute',top:0,left:0,right:0,bottom:0,zIndex:20,backgroundColor:'rgba(15,3,12,.94)',alignItems:'center',justifyContent:'center',padding:16}}>
            <View style={{width:'100%',maxWidth:420,borderRadius:22,borderWidth:2,borderColor:'#FFD76A',backgroundColor:'#4A1027',padding:16,elevation:24}}>
              <Text style={{color:'#FFE17A',fontSize:23,fontWeight:'900',textAlign:'center'}}>🧰 TREASURE CHEST</Text>
              <Text style={{color:'#FFF',fontSize:14,textAlign:'center',marginTop:7}}>Choose any 3 different chests. Each selected multiplier is added to your reward.</Text>
              <Text style={{color:'#FFE7A3',fontSize:13,fontWeight:'900',textAlign:'center',marginTop:8}}>LINE BET: {money(chestPending.line_bet)} · SELECTED: {chestSelection.length}/3</Text>
              <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',gap:9,marginTop:17}}>
                {[10,20,40,50,60,70].map(value=>{const selected=chestSelection.includes(value);return <TouchableOpacity key={value} disabled={!selected&&chestSelection.length>=3} onPress={()=>setChestSelection(current=>selected?current.filter(x=>x!==value):[...current,value])} style={{width:'30%',minWidth:82,paddingVertical:15,borderRadius:13,borderWidth:2,borderColor:selected?'#FFF3A6':'#C68A42',backgroundColor:selected?'#B67A19':'#70203A',alignItems:'center',opacity:!selected&&chestSelection.length >= 3 ? 0.45 : 1}}>
                  <Text style={{fontSize:23}}>🧰</Text><Text style={{color:'#FFF1B3',fontSize:18,fontWeight:'900'}}>{value}×</Text>{selected&&<Text style={{color:'#FFF',fontSize:10,fontWeight:'900'}}>SELECTED</Text>}
                </TouchableOpacity>})}
              </View>
              <Text style={{color:'#FFE17A',fontSize:13,fontWeight:'900',textAlign:'center',marginTop:14}}>REWARD: {money(chestSelection.reduce((sum,x)=>sum+x,0)*Number(chestPending.line_bet||0))} COINS</Text>
              <TouchableOpacity disabled={chestSelection.length!==3||claimingChest} onPress={claimTreasureChest} style={{marginTop:14,padding:14,borderRadius:14,backgroundColor:chestSelection.length===3?'#D9A83C':'#775A45',alignItems:'center',opacity:claimingChest ? 0.65 : 1}}>
                <Text style={{color:'#32101A',fontSize:16,fontWeight:'900'}}>{claimingChest?'CLAIMING…':'CLAIM TREASURE REWARD'}</Text>
              </TouchableOpacity>
            </View>
          </View>}
          {page!=='game'&&<View style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(5,0,20,.92)',alignItems:'center',justifyContent:'center',padding:12}}>
            <View style={{width:'100%',maxHeight:'94%',borderWidth:4,borderColor:'#D7E0E8',borderRadius:20,elevation:16,shadowColor:'#DCE8F2',shadowOffset:{width:0,height:4},shadowOpacity:0.5,shadowRadius:8,backgroundColor:'#68152F',padding:14}}>
              <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:10}}>
                <Text style={{color:'#FFF16C',fontSize:20,fontWeight:'900'}}>{page==='menu'?'GAME MENU':page==='rules'?'BILLIONAIRE 9 · RULES':page==='history'?'GAME HISTORY':'TODAY’S TOP 30 WINNERS'}</Text>
                <TouchableOpacity onPress={closePage}><Text style={{color:'#FFF',fontSize:27}}>×</Text></TouchableOpacity>
              </View>
              {page==='menu'?<View style={{gap:10}}>
                {[[ 'rules','📜  Rules' ],[ 'history','🕘  History' ],[ 'leaderboard','🏆  Highest Winners Today · Top 30' ]].map(([key,label])=><TouchableOpacity key={key} onPress={()=>openInfoPage(key)} style={{padding:15,borderRadius:13,borderWidth:1.5,borderColor:'#F0B7CA',backgroundColor:'#842548'}}><Text style={{color:'#DCE6EF',fontSize:16,fontWeight:'900'}}>{label}</Text></TouchableOpacity>)}
              </View>:<ScrollView showsVerticalScrollIndicator>
                {infoError ? <View style={{alignItems:'center',paddingVertical:20,gap:10}}><Text style={{color:'#FFD0D0',fontSize:13,textAlign:'center'}}>{infoError}</Text><TouchableOpacity onPress={()=>openInfoPage(page)} style={{paddingHorizontal:22,paddingVertical:10,borderRadius:10,borderWidth:1.5,borderColor:'#FFE17A',backgroundColor:'#842548'}}><Text style={{color:'#FFF16C',fontSize:12,fontWeight:'900'}}>RETRY</Text></TouchableOpacity></View> : page==='rules'?<>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginBottom:5}}>1. HOW TO PLAY</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21}}>The game uses a 3-column × 3-row symbol grid. A winning line contains 3 matching paying symbols, one selected symbol from each column.</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21,marginTop:7}}>There are 27 paylines. Each line is checked independently, and more than one line can win on the same spin.</Text>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>3. ALL 27 PAYLINES</Text>
                  <Text style={{color:'#FFF',fontSize:13,lineHeight:19,marginBottom:9}}>Each small diagram is one payline. Read from left to right: one selected position in the first reel, one in the second, and one in the third. Gold squares show the three positions that form that line. The 27 lines cover every possible row combination.</Text>
                  <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',gap:7}}>
                    {PAYLINE_PATTERNS.map(line=><View key={line.number} style={{width:'31.5%',minHeight:76,paddingVertical:6,paddingHorizontal:4,borderRadius:9,borderWidth:1,borderColor:'#C18A42',backgroundColor:'#4B0C22',alignItems:'center',justifyContent:'center'}}>
                      <Text style={{color:'#FFE17A',fontSize:10,fontWeight:'900',marginBottom:4}}>LINE {line.number}</Text>
                      <View style={{flexDirection:'row',gap:4}}>
                        {[0,1,2].map(column=><View key={column} style={{gap:3}}>
                          {[0,1,2].map(row=><View key={row} style={{width:12,height:12,borderRadius:3,borderWidth:1,borderColor:line.rows[column]===row?'#FFF0A0':'#9B6476',backgroundColor:line.rows[column]===row?'#FFD700':'#711D3B'}}/>)}
                        </View>)}
                      </View>
                    </View>)}
                  </View>
                  <Text style={{color:'#F5DCE5',fontSize:12,lineHeight:18,marginTop:8}}>A line wins when its three selected positions contain matching paying symbols, including the Lion Wild substitution rule. Every winning line is paid separately.</Text>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>2. BETTING</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21}}>The selected line bet is the stake for each individual payline. Total spin bet = selected line bet × 27 active paylines.</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21,marginTop:6}}>Example: if the line bet is 10 coins, the displayed total spin cost is 270 coins (10 × 27).</Text>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>6. PAYTABLE</Text>
                  {[['J','×4'],['Q','×8'],['K','×15'],['A','×25'],['🦅 Eagle','×40'],['🐅 Tiger','×100'],['🦁 Lion · WILD','×200']].map(([name,mult])=><View key={name} style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:5,borderBottomWidth:1,borderBottomColor:'#71808D'}}><Text style={{color:'#FFF',fontSize:14,fontWeight:'800'}}>{name} · 3 on a line</Text><Text style={{color:'#FFE66B',fontSize:14,fontWeight:'900'}}>{mult}</Text></View>)}
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>7. HOW WINNINGS ARE CALCULATED</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21}}>For each winning line: line bet × that symbol's multiplier. All winning-line rewards are added together to calculate the spin's total win.</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21,marginTop:6}}>Example: with a 10-coin line bet, J-J-J pays 40 coins on one winning line (10 × 4), while Q-Q-Q pays 80 coins (10 × 8). If multiple lines win, all line rewards are added.</Text>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>8. WILD SYMBOL</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21}}>The Lion 🦁 is Wild. It can stand in for J, Q, K, A, Eagle or Tiger to complete a three-symbol winning line. Three Lions form a Wild line and use the ×200 multiplier.</Text>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>9. SPECIAL SYMBOL STATUS</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21}}>🎟️ Three FREE symbols anywhere in the 3×3 grid award 3 free spins. Each free spin uses the triggering paid spin's line bet and does not deduct coins. The line bet stays locked until all free spins are used. 🧰 Three Treasure Chest symbols anywhere in the 3×3 grid open a bonus. Choose any 3 different chests from 10×, 20×, 40×, 50×, 60× and 70×. Your reward is the sum of the three selected multipliers × the triggering line bet. The bonus must be claimed before the next spin. 🏆 Three or more Jackpot symbols anywhere in the grid automatically trigger the Jackpot. The server randomly selects one of 10×, 15×, 20×, 25×, 30×, 35×, 40×, 45×, 50× or 55×, each with a 10% chance. The reward is the selected multiplier × the triggering line bet and is credited automatically to your main wallet.</Text>
                  <Text style={{color:'#FFE17A',fontSize:16,fontWeight:'900',marginTop:13,marginBottom:5}}>10. SPIN & AUTO</Text>
                  <Text style={{color:'#FFF',fontSize:14,lineHeight:21}}>Tap SPIN to play one round. A paid round deducts line bet × 27 paylines. A free round uses the locked triggering line bet and deducts nothing. AUTO uses available free spins first, then resumes paid spins. Tap STOP AUTO to prevent the next round; a round already accepted by the server will still settle.</Text>
                  <Text style={{color:'#FFCF75',fontSize:12,lineHeight:18,marginTop:14,fontStyle:'italic'}}>Important: FREE spins, Treasure Chest and Jackpot bonuses are active. The displayed top winner is based on actual recorded payouts today.</Text>
                </>:page==='history'?(history.length?history.map((h,i)=>{const stamp=h.created_at||h.time;const dateTime=stamp?new Date(stamp).toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'}):'Date/time unavailable';return <View key={h.id||i} style={{paddingVertical:10,borderBottomWidth:1,borderBottomColor:'#A8794B',gap:4}}><Text style={{color:'#FFE17A',fontSize:12,fontWeight:'900'}}>{dateTime}</Text><Text style={{color:'#FFF',fontSize:13,fontWeight:'800'}}>Betting option: {money(h.line_bet??h.bet_per_line??h.bet_amount??0)}</Text><Text style={{color:'#FFE66B',fontSize:14,fontWeight:'900'}}>Total winning this round: {money(h.win_amount??h.win??0)}</Text></View>}):<Text style={{color:'#FFF',fontSize:14}}>No game history available.</Text>):(leaderboard.length?leaderboard.slice(0,30).map((w,i)=><View key={w.user_id||w.id||i} style={{flexDirection:'row',alignItems:'center',paddingVertical:9,borderBottomWidth:1,borderBottomColor:'#71808D',gap:10}}><Text style={{width:30,color:'#FFE17A',fontWeight:'900',fontSize:15}}>#{i+1}</Text><View style={{flex:1}}><Text numberOfLines={1} style={{color:'#FFF',fontSize:14,fontWeight:'900'}}>{w.display_name||w.user_name||w.name||w.username||'Talkzy User'}</Text><Text style={{color:'#DDBBFF',fontSize:11}}>{w.talkzy_id||w.user_code||''}</Text></View><Text style={{color:'#FFE66B',fontWeight:'900'}}>{money(w.coins??w.total_wins??w.total_win??w.winnings??w.amount??0)}</Text></View>):<Text style={{color:'#FFF',fontSize:14}}>No winners recorded today yet.</Text>)}
              </ScrollView>}
            </View>
          </View>}
        </View>
        </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const s={
  goldIcon:{width:38,height:38,borderRadius:22,borderWidth:2,borderColor:'#FFE36B',backgroundColor:'#C77A00',alignItems:'center',justifyContent:'center'},
  goldIconText:{fontSize:22,color:'#5B1600',fontWeight:'1000'},
  stat:{flex:1,borderWidth:2.5,borderTopColor:'#FFF1F6',borderLeftColor:'#F0B8CB',borderRightColor:'#7B2948',borderBottomColor:'#350617',borderRadius:12,backgroundColor:'#842548',elevation:7,shadowColor:'#DCE8F2',shadowOffset:{width:0,height:3},shadowOpacity:0.42,shadowRadius:6,alignItems:'center',justifyContent:'center'},
  betAdjust:{width:50,height:50,borderRadius:25,borderWidth:2.5,borderTopColor:'#FFF7FA',borderLeftColor:'#F3C5D5',borderRightColor:'#7B2948',borderBottomColor:'#350617',backgroundColor:'#A63A5C',alignItems:'center',justifyContent:'center',elevation:11,shadowColor:'#EAF2F8',shadowOffset:{width:0,height:3},shadowOpacity:0.78,shadowRadius:7},
  betAdjustText:{fontSize:35,color:'#FFFFFF',fontWeight:'900',lineHeight:39,textShadowColor:'#4B075F',textShadowOffset:{width:0,height:2},textShadowRadius:3},
  betAdjustSmall:{width:36,height:36,borderRadius:18,borderWidth:2,borderTopColor:'#FFF7FA',borderLeftColor:'#F3C5D5',borderRightColor:'#7B2948',borderBottomColor:'#350617',backgroundColor:'#A63A5C',alignItems:'center',justifyContent:'center',elevation:7},
  betAdjustTextSmall:{fontSize:25,color:'#FFFFFF',fontWeight:'900',lineHeight:29,textShadowColor:'#4B075F',textShadowOffset:{width:0,height:1},textShadowRadius:2},
  autoButton:{flex:1,paddingVertical:7,borderRadius:12,borderWidth:2,borderColor:'#D7E0E8',backgroundColor:'#8A294A',alignItems:'center',justifyContent:'center',elevation:9,shadowColor:'#DCE8F2',shadowOffset:{width:0,height:3},shadowOpacity:0.45,shadowRadius:5},
  spinButton:{flex:1,paddingVertical:7,borderRadius:12,borderWidth:2,borderTopColor:'#FFF7FA',borderLeftColor:'#F7C9D8',borderRightColor:'#76213F',borderBottomColor:'#350617',backgroundColor:'#B94B6D',alignItems:'center',justifyContent:'center',elevation:13,shadowColor:'#EAF2F8',shadowOffset:{width:0,height:4},shadowOpacity:0.68,shadowRadius:8},
  actionText:{color:'#FFF4C2',fontSize:14,fontWeight:'1000',letterSpacing:0.8,textShadowColor:'#3B0017',textShadowOffset:{width:0,height:2},textShadowRadius:4},
};
