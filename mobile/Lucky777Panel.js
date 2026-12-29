import React, { useEffect, useRef, useState } from 'react';
import { Modal, SafeAreaView, StatusBar, View, Text, Image, TouchableOpacity, ImageBackground, Alert, useWindowDimensions, Animated, Appearance, Platform, Easing, ScrollView } from 'react-native';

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
        <View style={{flex:1,alignItems:'center',justifyContent:'center'}} onLayout={e=>setViewport({width:e.nativeEvent.layout.width,height:e.nativeEvent.layout.height})}>
        {scale>0 && <ImageBackground source={require('./assets/lucky 777 background.png')} resizeMode="stretch" style={{position:'absolute',width:canvasWidth,height:canvasHeight,left:0,top:0}}>
        {<>
          {/* Decorative artwork values are masked until the live display layout is finalized. */}
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open Wallet" activeOpacity={0.8} onPress={onOpenWallet} style={[box(168,232,265,64),{backgroundColor:"#00431F",borderWidth:2*sx,borderColor:"#C99B35",borderRadius:28*sx,alignItems:'center',justifyContent:'center'}]}><Text numberOfLines={1} adjustsFontSizeToFit style={[textFit,{fontSize:30*sx,color:'#FFF4B0'}]}>{fmt(balance)}</Text></TouchableOpacity>
          {/* Live session winners and current player count; never use daily leaderboard data here. */}
          <View pointerEvents="none" style={[box(255,320,680,185),{backgroundColor:"#00351D",borderRadius:14*sx,zIndex:5,alignItems:'center'}]}>
            <View style={{width:'100%',height:38*sx,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:18*sx}}>
              <Text numberOfLines={1} style={{color:'#FFE7A0',fontSize:23*sx,fontWeight:'900'}}>TOP 3 WINNERS</Text>
              <Text numberOfLines={1} style={{color:'#FFFFFF',fontSize:19*sx,fontWeight:'900'}}>PLAYING NOW: {fmt(activePlayers)}</Text>
            </View>
            <View style={{flex:1,width:'100%',flexDirection:'row',alignItems:'center',justifyContent:'space-evenly',paddingHorizontal:8*sx}}>
              {[0,1,2].map((rank)=> {
                const player = topWinners[rank];
                const name = player?.display_name || player?.name || '—';
                const avatar = player?.avatar_url || player?.dp_url || player?.avatar || null;
                return <View key={rank} style={{width:'31%',height:'100%',alignItems:'center',justifyContent:'center'}}>
                  <View style={{width:58*sx,height:58*sx,borderRadius:29*sx,borderWidth:2*sx,borderColor:rank===0?'#FFE27A':'#C99B45',backgroundColor:'#15512D',overflow:'hidden',alignItems:'center',justifyContent:'center'}}>
                    {avatar ? <Image source={{uri:avatar}} resizeMode="cover" style={{width:'100%',height:'100%'}} /> : <Text style={{color:'#FFF1B0',fontSize:25*sx,fontWeight:'900'}}>{player ? String(name).slice(0,1).toUpperCase() : '—'}</Text>}
                  </View>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'#FFFFFF',fontSize:19*sx,fontWeight:'900',marginTop:5*sx,maxWidth:'95%'}}>{name}</Text>
                </View>;
              })}
            </View>
          </View>
          <TouchableOpacity disabled={auto} onPress={historyTap} style={[box(605,215,70,85),{opacity:auto?0.35:1}]} />
          <TouchableOpacity disabled={auto} onPress={()=>setMuted(v=>!v)} style={[box(690,215,90,85),{opacity:auto?0.35:1}]} />
          <TouchableOpacity disabled={auto} onPress={()=>setHelp(true)} style={[box(795,215,80,85),{opacity:auto?0.35:1}]} />
          <TouchableOpacity onPress={onClose} style={box(890,215,90,85)} />
          {/* Rebuild only the reel window. The surrounding Lucky 777 artwork stays untouched. */}
          <View pointerEvents="none" style={[box(112,540,780,540),{zIndex:0,backgroundColor:'#052F20',borderWidth:5*sx,borderColor:'#D9A83D',borderRadius:18*sx,overflow:'hidden',shadowColor:'#F9D66B',shadowOpacity:0.9,shadowRadius:12,elevation:4}]}>
            <View style={{position:'absolute',left:5*sx,right:5*sx,top:5*sy,bottom:5*sy,borderWidth:2*sx,borderColor:'#F9E5A0',borderRadius:12*sx,backgroundColor:'#FFFDF5'}} />
            <View style={{position:'absolute',left:0,right:0,top:'33.33%',height:1,backgroundColor:'#C89A43',opacity:0.35}} />
            <View style={{position:'absolute',left:0,right:0,top:'66.66%',height:1,backgroundColor:'#C89A43',opacity:0.35}} />
            <View style={{position:'absolute',top:0,bottom:0,left:'33.33%',width:1,backgroundColor:'#C89A43',opacity:0.35}} />
            <View style={{position:'absolute',top:0,bottom:0,left:'66.66%',width:1,backgroundColor:'#C89A43',opacity:0.35}} />
          </View>
          {reelColumns}
          {winningLines.length > 0 && <View pointerEvents="none" style={{position:'absolute',left:112*sx,top:540*sy,width:780*sx,height:540*sy,zIndex:18,elevation:18}}>
            {winningLines.map((entry,index)=>{
              const name=String(entry?.line||'');
              let left=390*sx, top=270*sy, width=633*sx, angle='0deg';
              if(name==='top') { top=90*sy; width=520*sx; }
              else if(name==='middle') { top=270*sy; width=520*sx; }
              else if(name==='bottom') { top=450*sy; width=520*sx; }
              else if(name==='diagonal_down') { angle='34.7deg'; }
              else if(name==='diagonal_up') { angle='-34.7deg'; }
              else return null;
              const centerLine = name==='top'||name==='middle'||name==='bottom';
              return <Animated.View key={name+'-'+index} style={{position:'absolute',left:left-width/2,top:top-3*sx,width,height:6*sx,borderRadius:8*sx,backgroundColor:'#FFF13A',borderWidth:1*sx,borderColor:'#FFFFFF',shadowColor:'#FFF13A',shadowOpacity:1,shadowRadius:10,elevation:8,opacity:winningLineProgress,transform:[{translateX:centerLine?0:0},{rotate:angle},{scaleX:winningLineProgress}]}} />;
            })}
          </View>}
          {flyingCoins}
          <View pointerEvents="none" style={box(25,745,90,125)}><Text style={[textFit,{fontSize:26*sx}]}>{lines}</Text></View>
          <View pointerEvents="none" style={box(890,745,90,125)}><Text style={[textFit,{fontSize:26*sx}]}>{lines}</Text></View>
          {/* Live values for BET GEAR, TODAY'S WIN and the latest-round WIN. */}
          <View pointerEvents="none" style={[box(72,1165,245,68),{backgroundColor:'#00351D',borderWidth:2*sx,borderColor:'#B88A2B',borderRadius:10*sx,alignItems:'center',justifyContent:'center'}]}><Text numberOfLines={1} adjustsFontSizeToFit style={[textFit,{fontSize:30*sx,color:'#FFF4B0'}]}>{fmt(bet)}</Text></View>
          <View pointerEvents="none" style={[box(342,1165,300,68),{backgroundColor:'#00351D',borderWidth:2*sx,borderColor:'#B88A2B',borderRadius:10*sx,alignItems:'center',justifyContent:'center'}]}><Text numberOfLines={1} adjustsFontSizeToFit style={[textFit,{fontSize:30*sx,color:'#FFF4B0'}]}>{fmt(todayWin)}</Text></View>
          <View pointerEvents="none" style={[box(668,1165,270,68),{backgroundColor:'#00351D',borderWidth:2*sx,borderColor:'#B88A2B',borderRadius:10*sx,alignItems:'center',justifyContent:'center'}]}><Text numberOfLines={1} adjustsFontSizeToFit style={[textFit,{fontSize:30*sx,color:'#FFF4B0'}]}>{fmt(win)}</Text></View>
          <TouchableOpacity disabled={spinning || auto} onPress={()=>changeBet(-1)} style={[box(55,1260,190,170),{opacity:auto?0.35:1}]} />
          <TouchableOpacity disabled={spinning || auto} onPress={()=>changeBet(1)} style={[box(270,1260,190,170),{opacity:auto?0.35:1}]} />
          <TouchableOpacity onPress={toggleAuto} activeOpacity={0.75} accessibilityRole="button" accessibilityLabel={auto?'Stop automatic spins':'Start automatic spins'} style={[box(485,1260,195,170),{opacity:auto?0.45:1}]} />
          <TouchableOpacity disabled={spinning || auto} onPress={spin} style={[box(700,1250,285,185),{opacity:auto?0.35:1}]} />
        </>}
        {historyOpen && <View style={{position:'absolute',left:12,right:12,top:'12%',bottom:'12%',zIndex:55,elevation:55,backgroundColor:'#004D25',borderWidth:2,borderColor:'#FFD94F',borderRadius:18,padding:14}}>
          <TouchableOpacity onPress={()=>setHistoryOpen(false)} accessibilityRole="button" accessibilityLabel="Close history" style={{position:'absolute',top:5,right:7,zIndex:5,width:34,height:34,borderRadius:17,backgroundColor:'#8B1E1E',borderWidth:1,borderColor:'#FFD94F',alignItems:'center',justifyContent:'center'}}>
            <Text style={{color:'white',fontSize:24,fontWeight:'900',lineHeight:27}}>×</Text>
          </TouchableOpacity>
          <Text style={{color:'#FFF3A0',fontSize:20,fontWeight:'900',marginBottom:12,textAlign:'center',paddingRight:28}}>Lucky 777 History</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            {history.length ? history.slice(0,50).map((h,index)=><View key={String(h.id||h.created_at||index)} style={{backgroundColor:'#075B31',borderRadius:9,padding:10,marginBottom:7}}>
              <Text style={{color:'#FFF3A0',fontSize:12,fontWeight:'800'}}>{String(h.created_at||h.date||'Spin')}</Text>
              <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:5}}>
                <Text style={{color:'white',fontSize:13}}>Bet: {fmt(h.amount||h.bet)}</Text>
                <Text style={{color:'#FFD94F',fontSize:13,fontWeight:'900'}}>Win: {fmt(h.payout||h.win)}</Text>
              </View>
            </View>) : <Text style={{color:'white',fontSize:14,textAlign:'center',marginTop:28}}>No spins recorded yet.</Text>}
            {historyError ? <Text style={{color:'#FFD0D0',fontSize:12,textAlign:'center',marginVertical:8}}>{historyError}</Text> : null}
            {historyError ? <TouchableOpacity onPress={()=>historyLoaderRef.current?.load?.(false)} style={{padding:10,backgroundColor:'#D5AA3F',borderRadius:9,marginBottom:8}}><Text style={{color:'#241500',fontWeight:'900',textAlign:'center'}}>RETRY</Text></TouchableOpacity> : null}
            {historyHasMore ? <TouchableOpacity disabled={historyLoading} onPress={()=>historyLoaderRef.current?.load?.(true)} style={{padding:10,backgroundColor:'#D5AA3F',borderRadius:9,marginBottom:8,opacity:historyLoading?0.6:1}}><Text style={{color:'#241500',fontWeight:'900',textAlign:'center'}}>{historyLoading?'LOADING…':'LOAD MORE'}</Text></TouchableOpacity> : null}
          </ScrollView>
        </View>}
        {help && <View style={{position:'absolute',left:12,right:12,top:'12%',bottom:'12%',zIndex:50,elevation:50,backgroundColor:'#004D25',borderWidth:2,borderColor:'#FFD94F',borderRadius:18,padding:14}}>
          <TouchableOpacity onPress={()=>setHelp(false)} accessibilityRole="button" accessibilityLabel="Close rules" style={{position:'absolute',top:5,right:7,zIndex:5,width:34,height:34,borderRadius:17,backgroundColor:'#8B1E1E',borderWidth:1,borderColor:'#FFD94F',alignItems:'center',justifyContent:'center'}}>
            <Text style={{color:'white',fontSize:24,fontWeight:'900',lineHeight:27}}>×</Text>
          </TouchableOpacity>
          <Text style={{color:'#FFF3A0',fontSize:20,fontWeight:'900',marginBottom:10,textAlign:'center',paddingRight:28}}>Lucky 777 Rules</Text>
          <ScrollView showsVerticalScrollIndicator={false}>
            <Text style={{color:'#FFF3A0',fontSize:15,fontWeight:'900',marginBottom:8}}>LINE DIAGRAMS</Text>
            {[
              {name:'Line 1 · Top',cells:[0,1,2]},
              {name:'Line 2 · Middle',cells:[3,4,5]},
              {name:'Line 3 · Bottom',cells:[6,7,8]},
              {name:'Line 4 · Diagonal ↘',cells:[0,4,8]},
              {name:'Line 5 · Diagonal ↗',cells:[6,4,2]}
            ].map((line,index)=><View key={line.name} style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',backgroundColor:'#075B31',borderRadius:10,padding:8,marginBottom:7}}>
              <Text style={{color:'white',fontSize:12,fontWeight:'800',width:112}}>{line.name}</Text>
              <View style={{flexDirection:'row',gap:5}}>
                {[0,1,2,3,4,5,6,7,8].map(cell=><View key={cell} style={{width:23,height:23,borderRadius:5,backgroundColor:line.cells.includes(cell)?'#FFD94F':'#123F2A',borderWidth:1,borderColor:line.cells.includes(cell)?'#FFF1A3':'#6E9A76',alignItems:'center',justifyContent:'center'}}>
                  <Text style={{fontSize:10,color:line.cells.includes(cell)?'#4A2600':'#9BB7A2',fontWeight:'900'}}>{line.cells.includes(cell)?'●':'·'}</Text>
                </View>)}
              </View>
            </View>)}
            <Text style={{color:'#FFF3A0',fontSize:15,fontWeight:'900',marginTop:12,marginBottom:8}}>SYMBOL — MULTIPLIER</Text>
            {[
              ['SEVEN','777','200×'],
              ['BELL','3 Bells','60×'],
              ['DIAMOND','3 Diamonds','20×'],
              ['WATERMELON','3 Watermelons','10×'],
              ['GRAPES','3 Grapes','6×'],
              ['MANGO','3 Mangoes','3×'],
              ['CHERRY','3 Cherries','1×'],
              ['CHERRY','2 Cherries + ANY','0.6×']
            ].map(([symbol,label,multiplier],index)=><View key={label} style={{flexDirection:'row',alignItems:'center',backgroundColor:'#075B31',borderRadius:9,paddingHorizontal:10,paddingVertical:6,marginBottom:5}}>
              <Image source={SYMBOL_ART[symbol]} resizeMode="contain" style={{width:34,height:30,marginRight:10}} />
              <Text style={{color:'white',fontSize:13,fontWeight:'700',flex:1}}>{label}</Text>
              <Text style={{color:'#FFD94F',fontSize:15,fontWeight:'900'}}>{multiplier}</Text>
            </View>)}
            <Text style={{color:'white',fontSize:12,lineHeight:18,marginTop:8}}>Each winning payline uses the full spin bet. If multiple paylines win, add their payouts together. Three Cherries pays 1× and takes precedence over the two Cherries + ANY rule. All results and payouts are confirmed by the secure game service.</Text>
            <Text style={{color:'white',fontSize:12,lineHeight:18,marginTop:6}}>Spin animation lasts 10 seconds. Left reel stops first, then middle, then right. The symbols shown when the reels stop remain unchanged during the win announcement.</Text>
          </ScrollView>
          <TouchableOpacity onPress={()=>setHelp(false)} style={{alignSelf:'flex-end',padding:12}}><Text style={{color:'#FFD94F',fontWeight:'900'}}>CLOSE</Text></TouchableOpacity>
        </View>}
      </ImageBackground>}
        </View>
      </View>
    </View>
  </Modal>;
}
