import React, { useEffect, useRef, useState } from 'react';
import { Modal, SafeAreaView, StatusBar, View, Text, Image, TouchableOpacity, ImageBackground, Alert, useWindowDimensions, Animated, Appearance, Platform, Easing, ScrollView } from 'react-native';
import HtmlLucky777Game from './HtmlLucky777Game';

const SYMBOLS = ['SEVEN','BELL','DIAMOND','WATERMELON','GRAPES','MANGO','CHERRY'];
const SYMBOL_ART = {
  SEVEN: require('./assets/7. lucky 777.png'),
  BELL: require('./assets/bell.png'),
  DIAMOND: require('./assets/diamond.png'),
  WATERMELON: require('./assets/watermelon.png'),
  GRAPES: require('./assets/grapes.png'),
  MANGO: require('./assets/mango.png'),
  CHERRY: require('./assets/cherry.png')
};
const START_GRID = [['GRAPES','BELL','DIAMOND'],['CHERRY','CHERRY','CHERRY'],['WATERMELON','MANGO','SEVEN']];
const fmt = n => Number(n || 0).toLocaleString('en-IN');
const BET_OPTIONS = [1000,5000,10000,50000,100000,500000,1000000,5000000];

function Lucky777ReelColumn({ columnIndex, finalSymbols, spinning, resultReady, sx }) {
  const offset = useRef(new Animated.Value(0)).current;
  const animationRef = useRef(null);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [track, setTrack] = useState(() => Array.from({ length: 20 }, (_, i) => SYMBOLS[(i * 3 + columnIndex) % SYMBOLS.length]));
  const rowHeight = viewportHeight > 0 ? viewportHeight / 3 : 1;
  const stopDelay = [900, 1700, 2500][columnIndex];
  const finalSymbolsKey = finalSymbols.join('|');

  useEffect(() => {
    if (!spinning || viewportHeight <= 0) {
      animationRef.current?.stop();
      offset.stopAnimation();
      offset.setValue(0);
      if (!spinning) setTrack(finalSymbols);
      return undefined;
    }
    const cycle = SYMBOLS.slice();
    setTrack([...cycle, ...cycle, ...cycle, ...cycle]);
    offset.setValue(0);
    animationRef.current = Animated.loop(Animated.timing(offset, {
      toValue: -rowHeight * cycle.length,
      duration: 520,
      easing: Easing.linear,
      useNativeDriver: true
    }));
    animationRef.current.start();
    return () => animationRef.current?.stop();
  }, [spinning, viewportHeight, rowHeight, offset]);

  useEffect(() => {
    if (!spinning || !resultReady || viewportHeight <= 0) return undefined;
    const filler = Array.from({ length: 15 }, (_, i) => SYMBOLS[(i * 7 + columnIndex * 3 + 2) % SYMBOLS.length]);
    setTrack([...filler, ...finalSymbols]);
    const stopTimer = setTimeout(() => {
      animationRef.current?.stop();
      offset.stopAnimation(currentOffset => {
        const safeOffset = Number.isFinite(currentOffset) ? currentOffset : 0;
        offset.setValue(safeOffset);
        const remainingRows = Math.max(1, 15 + safeOffset / rowHeight);
        Animated.timing(offset, {
          toValue: -rowHeight * 15,
          duration: Math.max(550, Math.min(1000, Math.round(remainingRows * 65))),
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true
        }).start();
      });
    }, stopDelay);
    return () => clearTimeout(stopTimer);
  }, [spinning, resultReady, viewportHeight, rowHeight, columnIndex, stopDelay, finalSymbolsKey, offset]);

  return (
    <View onLayout={event => setViewportHeight(event.nativeEvent.layout.height)} style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
      <Animated.View style={{ width: '100%', transform: [{ translateY: offset }] }}>
        {track.map((symbol, index) => (
          <View key={index} style={{ height: rowHeight, width: '100%', padding: 1 * sx, alignItems: 'center', justifyContent: 'center' }}>
            <Animated.View style={{ width: '98%', height: '98%', alignItems: 'center', justifyContent: 'center' }}>
              <Image source={SYMBOL_ART[symbol] || SYMBOL_ART.SEVEN} resizeMode="contain" style={{ width: symbol === 'WATERMELON' ? '86%' : '100%', height: symbol === 'WATERMELON' ? '86%' : '100%' }} />
            </Animated.View>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

export default function Lucky777Panel({ visible, onClose, onOpenWallet, api, walletBalance = 0 }) {
  const [viewport,setViewport] = useState({width:0,height:0});
  const canvasWidth = viewport.width;
  const canvasHeight = viewport.height;
  const scale = canvasWidth && canvasHeight ? 1 : 0;
  const [balance,setBalance] = useState(0);
  useEffect(() => { setBalance(Number(walletBalance) || 0); }, [walletBalance]);
  const [todayWin,setTodayWin] = useState(0);
  const [topWinners,setTopWinners] = useState([]);
  const [activePlayers,setActivePlayers] = useState(0);
  const [win,setWin] = useState(0);
  const [bet,setBet] = useState(1000);
  const [grid,setGrid] = useState(START_GRID);
  const [spinning,setSpinning] = useState(false);
  const [auto,setAuto] = useState(false);
  const [history,setHistory] = useState([]);
  const [historyHasMore,setHistoryHasMore] = useState(false);
  const [historyLoading,setHistoryLoading] = useState(false);
  const [historyError,setHistoryError] = useState('');
  const historyOffsetRef = useRef(0);
  const historyLoaderRef = useRef(null);
  const [help,setHelp] = useState(false);
  const [historyOpen,setHistoryOpen] = useState(false);
  const [muted,setMuted] = useState(false);
  const lines = 5;
  const spinAnim = useRef(new Animated.Value(0)).current;
  const [reelResult,setReelResult] = useState(null);
  const winPulse = useRef(new Animated.Value(1)).current;
  const coinFlights = useRef(Array.from({length:6},()=>new Animated.Value(0))).current;
  const [coinBurst,setCoinBurst] = useState(false);
  const [winningLines,setWinningLines] = useState([]);
  const winningLineProgress = useRef(new Animated.Value(0)).current;

  const autoRef = useRef(false);
  const spinLock = useRef(false);
  const autoTimeoutRef = useRef(null);
  const visibleRef = useRef(visible);
  const sx = canvasWidth/1004;
  const sy = canvasHeight/1536;

  // Keep this game panel in a light native appearance while it is open, then restore the phone setting.
  useEffect(() => {
    if (!visible) return undefined;
    Appearance.setColorScheme('light');
    return () => Appearance.setColorScheme(null);
  }, [visible]);

  useEffect(() => {
    let live = true;
    if (!visible || typeof api !== 'function') return () => { live=false; };
    const loadState = async () => {
      try {
        const s = await api('/api/games/lucky-777/state');
        if (!live) return;
        setBalance(Number(s?.balance || 0));
        setTodayWin(Number(s?.today_wins || 0));
        // These are live-session fields, deliberately not the daily leaderboard.
        const liveWinners = s?.current_top_winners || s?.live_top_winners || [];
        setTopWinners(Array.isArray(liveWinners) ? liveWinners.slice(0,3) : []);
        setActivePlayers(Number(s?.active_players_count ?? s?.players_playing ?? s?.active_players ?? 0));
      } catch (_) {}
    };
    const loadHistory = async (append=false) => {
      if (!live || historyLoaderRef.current?.loading) return;
      historyLoaderRef.current = { loading:true };
      setHistoryLoading(true);
      setHistoryError('');
      const offset = append ? historyOffsetRef.current : 0;
      try {
        const h = await api('/api/games/lucky-777/history?limit=50&offset='+offset);
        if (!live) return;
        const rows = Array.isArray(h?.history) ? h.history : [];
        setHistory(old => (append ? [...old,...rows] : rows).slice(0,10000));
        historyOffsetRef.current = Math.min(10000, offset + rows.length);
        setHistoryHasMore(offset + rows.length < 10000 && !!h?.hasMore);
      } catch (error) { if (live) { setHistoryError(error?.message || 'Could not load Lucky 777 history.'); if (!append) { setHistory([]); setHistoryHasMore(false); historyOffsetRef.current=0; } } }
      finally { if (live) { historyLoaderRef.current={loading:false,load:loadHistory}; setHistoryLoading(false); } }
    };
    historyLoaderRef.current = { loading:false,load:loadHistory };
    loadState();
    loadHistory(false);
    const poll = setInterval(loadState, 5000);
    return () => { live=false; clearInterval(poll); };
  },[visible,api]);

  useEffect(() => { autoRef.current=auto; },[auto]);
  useEffect(() => {
    visibleRef.current = visible;
    if (!visible) {
      autoRef.current = false;
      setAuto(false);
      if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
      autoTimeoutRef.current = null;
    }
    return () => {
      if (!visible) {
        autoRef.current = false;
        if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
        autoTimeoutRef.current = null;
      }
    };
  }, [visible]);
  useEffect(() => {
    if (!win || spinning) { winPulse.stopAnimation(); winPulse.setValue(1); return; }
    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(winPulse,{toValue:1.16,duration:260,useNativeDriver:true}),
      Animated.timing(winPulse,{toValue:1,duration:260,useNativeDriver:true})
    ]));
    pulse.start();
    return () => pulse.stop();
  },[win,spinning,winPulse]);
  useEffect(() => () => {
    autoRef.current=false;
    if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
    autoTimeoutRef.current = null;
    spinAnim.stopAnimation();

    coinFlights.forEach(anim=>anim.stopAnimation());
    winPulse.stopAnimation();
  },[]);

  const box = (x,y,w,h) => ({position:'absolute',left:x*sx,top:y*sy,width:w*sx,height:h*sy});
  const textFit = {color:'#FFF1A0',fontWeight:'900',textAlign:'center',textAlignVertical:'center',includeFontPadding:false};
  const stopAuto = () => {
    autoRef.current = false;
    setAuto(false);
    if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
    autoTimeoutRef.current = null;
  };
  const toggleAuto = () => {
    if (autoRef.current) {
      stopAuto();
      return;
    }
    autoRef.current = true;
    setAuto(true);
    if (!spinLock.current) spin();
  };
  const changeBet = direction => setBet(current => {
    const index = BET_OPTIONS.indexOf(current);
    const next = Math.max(0, Math.min(BET_OPTIONS.length - 1, (index < 0 ? 0 : index) + direction));
    return BET_OPTIONS[next];
  });

  const spin = async () => {
    if (spinLock.current) return;
    if (typeof api !== 'function') { Alert.alert('Lucky 777','Secure Lucky 777 service is unavailable.'); stopAuto(); return; }
    if (balance < bet) { Alert.alert('Not enough coins','Your wallet balance is too low for this bet.'); stopAuto(); return; }
    spinLock.current=true; setSpinning(true); setWin(0);
    setWinningLines([]);
    winningLineProgress.stopAnimation();
    winningLineProgress.setValue(0);
    // Match Royal 77: reflect the stake debit immediately; the server response remains authoritative.
    setBalance(current => Math.max(0, current - bet));
    // All three vertical reels start together. Their stop sequence mirrors Billionaire 9.
    setReelResult(null);
    const spinStartedAt = Date.now();
    try {
      const result=await api('/api/games/lucky-777/spin',{method:'POST',body:JSON.stringify({amount:bet,requestKey:'lucky777-'+Date.now()+'-'+Math.random().toString(36).slice(2,10)})});
      const g=result?.grid;
      if (!Array.isArray(g)||g.length!==3||g.some(row=>!Array.isArray(row)||row.length!==3)) throw new Error('The Lucky 777 spin endpoint is not ready. No result was generated.');
      const finalGrid=g.map(row=>row.map(v=>String(v)));
      setReelResult(finalGrid);
      setGrid(finalGrid);
      // Let the Billionaire 9-style staggered reel stop finish before settlement.
      const remainingSpinTime = Math.max(0, 10000 - (Date.now() - spinStartedAt));
      await new Promise(resolve=>setTimeout(resolve,remainingSpinTime));
      spinAnim.stopAnimation();
      // Freeze the exact server grid, then draw only this user's server-confirmed winning paylines.
      const payout=Number(result.payout||0);
      const confirmedLines=Array.isArray(result.winning_lines) ? result.winning_lines : [];
      if (payout>0 && confirmedLines.length) {
        setWinningLines(confirmedLines);
        winningLineProgress.setValue(0);
        await new Promise(resolve => Animated.timing(winningLineProgress, {
          toValue:1, duration:950, easing:Easing.out(Easing.cubic), useNativeDriver:true
        }).start(() => resolve()));
        await new Promise(resolve => setTimeout(resolve,450));
        setWinningLines([]);
        winningLineProgress.setValue(0);
      }
      setWin(payout);
      setTodayWin(Number(result.today_wins||0));
      if(payout>0){
        setCoinBurst(true);
        await Promise.all(coinFlights.map((flight,index)=>new Promise(resolve=>{
          flight.setValue(0);
          Animated.sequence([
            Animated.delay(index*85),
            Animated.timing(flight,{toValue:1,duration:850,useNativeDriver:true})
          ]).start(({finished})=>resolve(finished));
        })));
        setBalance(Number(result.balance||0));
        setCoinBurst(false);
        coinFlights.forEach(item=>item.setValue(0));
      } else {
        setBalance(Number(result.balance||0));
      }
      // Clear the latest-win display only after the reel and coin animations have completed.
      setWin(0);
      setWinningLines([]);
      winningLineProgress.setValue(0);
      const historyEntry = result.history_entry || {
        id:result.spin_id,spin_number:result.spin_number,created_at:new Date().toISOString(),
        bet:bet,win:payout,grid:finalGrid,winning_lines:confirmedLines,
        winning_cells:Array.isArray(result.winning_cells)?result.winning_cells:[]
      };
      if(historyEntry){setHistory(old=>[historyEntry,...old].slice(0,10000));historyOffsetRef.current=Math.min(10000,historyOffsetRef.current+1);}
    } catch(e) {

      coinFlights.forEach(anim=>anim.stopAnimation());
      winningLineProgress.stopAnimation();
      setWinningLines([]);
      winningLineProgress.setValue(0);
      setCoinBurst(false);
      spinAnim.stopAnimation();
      Alert.alert('Lucky 777 spin unavailable',e?.message||'Secure spin could not be completed.'); 
      try { const s=await api('/api/games/lucky-777/state'); setBalance(Number(s?.balance||0)); setTodayWin(Number(s?.today_wins||0)); } catch(_){}
      stopAuto();
    } finally {
      setSpinning(false);
      spinLock.current = false;
      if (autoRef.current && visibleRef.current) {
        if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
        autoTimeoutRef.current = setTimeout(() => {
          autoTimeoutRef.current = null;
          if (autoRef.current && visibleRef.current && !spinLock.current) spin();
        }, 300);
      }
    }
  };

  const historyTap = () => setHistoryOpen(true);
  const flyingCoins = coinBurst ? coinFlights.map((flight,index)=>{
    const translateX=flight.interpolate({inputRange:[0,1],outputRange:[0,-545*sx]});
    const translateY=flight.interpolate({inputRange:[0,1],outputRange:[0,-900*sy]});
    const scaleCoin=flight.interpolate({inputRange:[0,0.65,1],outputRange:[0.65,1.15,0.35]});
    return <Animated.Text key={'coin-'+index} pointerEvents="none" style={{position:'absolute',left:(790+index*9)*sx,top:(1150+index*7)*sy,zIndex:40,fontSize:31*sx,opacity:flight.interpolate({inputRange:[0,0.8,1],outputRange:[1,1,0.15]}),transform:[{translateX},{translateY},{scale:scaleCoin}]}}>🪙</Animated.Text>;
  }) : null;
  const reelColumns = [0,1,2].map(column => <View key={'lucky-reel-'+column} style={{position:'absolute',left:(112+column*260)*sx,top:540*sy,width:260*sx,height:540*sy,zIndex:3,overflow:'hidden'}}><Lucky777ReelColumn columnIndex={column} finalSymbols={(reelResult||grid).map(row=>row[column])} spinning={spinning} resultReady={!!reelResult} sx={sx}/></View>);

  return <Modal visible={!!visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
    <StatusBar hidden={false} translucent backgroundColor="transparent" barStyle="light-content" />
    <View style={{flex:1,backgroundColor:'rgba(0,0,0,0.48)',justifyContent:'flex-end'}}>
      <View style={{height:'60%',width:'100%',backgroundColor:'#001F0D',borderTopLeftRadius:24,borderTopRightRadius:24,borderWidth:2,borderColor:'#F6D987',overflow:'hidden',elevation:24}}>
        <HtmlLucky777Game
          balance={balance}
          todayWin={todayWin}
          topWinners={topWinners}
          activePlayers={activePlayers}
          win={win}
          bet={bet}
          grid={grid}
          spinning={spinning}
          auto={auto}
          history={history}
          historyHasMore={historyHasMore}
          historyLoading={historyLoading}
          historyError={historyError}
          onRetryHistory={()=>historyLoaderRef.current?.load?.(false)}
          onLoadMoreHistory={()=>historyLoaderRef.current?.load?.(true)}
          help={help}
          historyOpen={historyOpen}
          muted={muted}
          reelResult={reelResult}
          winningLines={winningLines}
          coinBurst={coinBurst}
          onSpin={spin}
          onToggleAuto={toggleAuto}
          onChangeBet={changeBet}
          onOpenWallet={onOpenWallet}
          onHistory={historyTap}
          onToggleMute={()=>setMuted(v=>!v)}
          onHelp={()=>setHelp(true)}
          onClose={onClose}
          onCloseHistory={()=>setHistoryOpen(false)}
          onCloseHelp={()=>setHelp(false)}
        />
      </View>
    </View>
  </Modal>;
}
