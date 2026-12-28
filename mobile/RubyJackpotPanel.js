import React, { useEffect, useRef, useState } from 'react';
import Svg, { Path } from 'react-native-svg';
import { Modal, SafeAreaView, View, Text, TouchableOpacity, ScrollView, StyleSheet, useWindowDimensions, Animated, Easing, StatusBar, Image } from 'react-native';

const GOLD = '#F4D88E';
const BETS = [1000, 5000, 10000, 50000, 100000, 250000];
const FRUITS = ['🍉','🥭','🍉','🥭','🍉','🥭','🍉','🥭','77'];
const RECENT = ['🍉','🥭','🍉','🥭','🍉','🥭','🍉','🥭'];
const TILE_INFO = [
  { label: 'WATERMELON', icon: '🍉', multiplier: '×2' },
  { label: 'LUCKY 77', icon: '7️⃣7️⃣', multiplier: '×7' },
  { label: 'MANGO', icon: '🥭', multiplier: '×2' }
];
const money = value => Number(value || 0).toLocaleString('en-IN');
const formatHistoryDate = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Time unavailable' : date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true
  });
};

function WheelSectors() {
  const sectors = Array.from({ length: 9 }, (_, index) => {
    const start = (-90 + index * 40) * Math.PI / 180;
    const end = (-90 + (index + 1) * 40) * Math.PI / 180;
    const x1 = 50 + 50 * Math.cos(start);
    const y1 = 50 + 50 * Math.sin(start);
    const x2 = 50 + 50 * Math.cos(end);
    const y2 = 50 + 50 * Math.sin(end);
    // Nine equal 40-degree blocks alternate ruby-dark and ruby-bright.
    // With an odd number of blocks, one neighbouring pair necessarily shares a shade.
    const fill = index % 2 === 0 ? '#79152F' : '#D83257';
    return (
      <Path
        key={'sector-' + index}
        d={`M 50 50 L ${x1} ${y1} A 50 50 0 0 1 ${x2} ${y2} Z`}
        fill={fill}
        stroke="#A86A55"
        strokeWidth="0.35"
      />
    );
  });
  return (
    <Svg
      pointerEvents="none"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={styles.wheelSectors}
    >
      {sectors}
    </Svg>
  );
}

function WheelFruit({ symbol, index, size, highlight, blinkOpacity }) {
  // Place each symbol at the centre of its 40-degree wheel sector.
  // The wheel content size is measured from the frame's inner face, so no
  // medallion is pushed beyond the clipped wheel edge on narrow phones.
  const angle = (Math.PI * 2 * index) / 9 - Math.PI / 2 + Math.PI / 9;
  const diameter = size * 0.16;
  const rimGap = 9;
  const rimThickness = 2;
  const radius = size / 2 - rimThickness - diameter / 2 - rimGap;
  if (!size || size <= 0) return null;
  const centerX = size / 2 + Math.cos(angle) * radius;
  const centerY = size / 2 + Math.sin(angle) * radius;
  const left = centerX - diameter / 2;
  const top = centerY - diameter / 2;
  const is77 = symbol === '77';
  return (
    <View style={[styles.fruitMedallion, { left, top, width: diameter, height: diameter }, is77 && styles.seventySeven]}>
      {highlight && <Animated.View pointerEvents="none" style={[styles.winningBlink, { opacity: blinkOpacity }]} />}
      <Text adjustsFontSizeToFit numberOfLines={1} style={[styles.fruitText, { fontSize: is77 ? size * 0.06 : size * 0.078 }]}>{symbol}</Text>
    </View>
  );
}

export default function RubyJackpotPanel({ visible, onClose, onOpenWallet, api, walletBalance = 0 }) {
  const { width, height } = useWindowDimensions();
  const wheelSize = Math.max(220, Math.min(width - 34, height * 0.64, 920));
  const [wheelContentSize, setWheelContentSize] = useState(0);
  const spinValue = useRef(new Animated.Value(0)).current;
  const lightValue = useRef(new Animated.Value(0)).current;
  const winnerBlinkValue = useRef(new Animated.Value(0)).current;
  const [selectedBet, setSelectedBet] = useState(1000);
  const [selectedFruit, setSelectedFruit] = useState(-1);
  const [selected77, setSelected77] = useState(false);
  const [tileBets, setTileBets] = useState([0,0,0]);
  const [recent, setRecent] = useState(RECENT);
  const [page, setPage] = useState('game');
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [topWinners, setTopWinners] = useState([]);
  const [roundWinners, setRoundWinners] = useState([]);
  const [myRoundWin, setMyRoundWin] = useState(0);
  const [roundWinnersLoading, setRoundWinnersLoading] = useState(false);
  const [infoLoading, setInfoLoading] = useState(false);
  const [infoError, setInfoError] = useState('');
  const [betError, setBetError] = useState('');
  const betQueueRef = useRef(Promise.resolve());
  const [balance, setBalance] = useState(null);
  useEffect(() => { setBalance(Number(walletBalance) || 0); }, [walletBalance]);
  const [todayWins, setTodayWins] = useState(null);
  const [dailyRound, setDailyRound] = useState(1);
  const dailyRoundDayRef = useRef('');
  const [spinning, setSpinning] = useState(false);
  const [phase, setPhase] = useState('bet');
  const [countdown, setCountdown] = useState(14);
  const [winningResult, setWinningResult] = useState(null);
  const [winningIndex, setWinningIndex] = useState(-1);
  const [showWinner, setShowWinner] = useState(false);
  const spinAnimRef = useRef(null);
  const rotationDegreesRef = useRef(0);
  const lightAnimRef = useRef(null);
  const spinInProgressRef = useRef(false);
  const spinStartedRef = useRef(false);
  const revealCompleteRef = useRef(false);
  const roundTimerRef = useRef(null);

  const activeRoundIdRef = useRef(null);
  const lastPopupRoundIdRef = useRef(null);
  const loadedRoundWinnersRef = useRef(null);
  const resultPopupTimerRef = useRef(null);
  const lastServerPhaseRef = useRef(null);
  const pollingRef = useRef(false);
  const lastWalletFetchRef = useRef(0);
  const betClosesAtRef = useRef(null);

  useEffect(() => {
    if (!visible) {
      setPage('game');
      setPhase('bet');
      setCountdown(14);
      setSpinning(false);
      setShowWinner(false);
      activeRoundIdRef.current = null;
      lastServerPhaseRef.current = null;
      spinAnimRef.current?.stop();
      lightAnimRef.current?.stop();
      if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
      if (resultPopupTimerRef.current) clearTimeout(resultPopupTimerRef.current);
      return;
    }
    setBalance(null);
    setTodayWins(null);
    setTileBets([0,0,0]);
    setSelectedFruit(-1);
    setSelected77(false);
    setWinningResult(null);
    setShowWinner(false);
    setRoundWinners([]);
    setMyRoundWin(0);
    loadedRoundWinnersRef.current = null;
    setPhase('bet');
    setCountdown(14);
  }, [visible]);

  useEffect(() => () => {
    spinAnimRef.current?.stop();
    lightAnimRef.current?.stop();
    if (roundTimerRef.current) clearTimeout(roundTimerRef.current);
    if (resultPopupTimerRef.current) clearTimeout(resultPopupTimerRef.current);
  }, []);

  const openHistory = () => { setShortcutOpen(false); setInfoError(''); setPage('history'); };
  const openRules = () => { setShortcutOpen(false); setPage('rules'); };
  const openTopWinners = () => { setShortcutOpen(false); setInfoError(''); setPage('top'); };

  const runSpin = (serverResult, durationMs = 6000) => {
    if (!serverResult || spinInProgressRef.current) return;
    const result = serverResult === '77' ? '77' : serverResult;
    const matchingIndexes = FRUITS.map((fruit, index) => fruit === result ? index : -1).filter(index => index >= 0);
    const targetIndex = matchingIndexes[0] ?? 0;
    // Align the winning fruit's actual centre with the fixed pointer at 12 o'clock.
    // WheelFruit places each symbol at index * 40deg - 90deg + 10deg.
    // Use that same +10deg offset here so the pointer lands on the symbol, not the sector edge.
    // Keep the animated value bounded; the interpolation range is finite.
    // Retain only the current orientation, then add five full turns for this spin.
    const currentDegrees = ((rotationDegreesRef.current % 360) + 360) % 360;
    const desiredAngle = (360 - ((targetIndex * 40 + 20) % 360)) % 360;
    const alignmentDelta = (desiredAngle - (currentDegrees % 360) + 360) % 360;
    const targetDegrees = currentDegrees + 1800 + alignmentDelta;
    setPhase('spin');
    setCountdown(0);
    spinStartedRef.current = true;
    spinInProgressRef.current = true;
    revealCompleteRef.current = false;
    setSpinning(true);
    spinValue.setValue(currentDegrees);
    lightValue.setValue(0);
    lightAnimRef.current = Animated.loop(Animated.sequence([
      Animated.timing(lightValue, { toValue: 1, duration: 220, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(lightValue, { toValue: 0, duration: 220, easing: Easing.linear, useNativeDriver: true })
    ]));
    lightAnimRef.current.start();
    spinAnimRef.current = Animated.timing(spinValue, {
      toValue: targetDegrees,
      duration: Math.max(250, durationMs),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true
    });
    spinAnimRef.current.start(({ finished }) => {
      if (!finished) return;
      rotationDegreesRef.current = targetDegrees;
      lightAnimRef.current?.stop();
      lightValue.setValue(0);
      setWinningIndex(targetIndex);
      setWinningResult(result);
      setSpinning(false);
      spinInProgressRef.current = false;
      setPhase('reveal');
      winnerBlinkValue.setValue(0);
      Animated.sequence([
        Animated.timing(winnerBlinkValue, { toValue: 1, duration: 140, useNativeDriver: true }),
        Animated.timing(winnerBlinkValue, { toValue: 0, duration: 140, useNativeDriver: true }),
        Animated.timing(winnerBlinkValue, { toValue: 1, duration: 140, useNativeDriver: true }),
        Animated.timing(winnerBlinkValue, { toValue: 0, duration: 140, useNativeDriver: true }),
        Animated.timing(winnerBlinkValue, { toValue: 1, duration: 140, useNativeDriver: true }),
        Animated.timing(winnerBlinkValue, { toValue: 0, duration: 140, useNativeDriver: true })
      ]).start(({ finished: blinkFinished }) => {
        if (blinkFinished) revealCompleteRef.current = true;
      });
    });
  };

  useEffect(() => {
    if (!visible || page !== 'game' || typeof api !== 'function') return undefined;
    let active = true;
    const fetchRoundWinners = roundId => {
      if (!roundId || loadedRoundWinnersRef.current === roundId) return;
      loadedRoundWinnersRef.current = roundId;
      setRoundWinnersLoading(true);
      api('/api/games/ruby-jackpot/round-winners?round_id=' + encodeURIComponent(roundId))
        .then(data => {
          if (!active) {
            if (loadedRoundWinnersRef.current === roundId) loadedRoundWinnersRef.current = null;
            return;
          }
          setMyRoundWin(Number(data?.my_win || 0));
          setRoundWinners(Array.isArray(data?.winners) ? data.winners.slice(0,3) : []);
          setRoundWinnersLoading(false);
        })
        .catch(() => {
          if (loadedRoundWinnersRef.current === roundId) loadedRoundWinnersRef.current = null;
          setRoundWinnersLoading(false);
        });
    };
    const poll = async () => {
      if (pollingRef.current) return;
      pollingRef.current = true;
      try {
        const walletNow = Date.now();
        // Fetch wallet data from its dedicated endpoint, independent of the
        // round-state RPC, so a round-state issue cannot blank the coin boxes.
        if (walletNow - lastWalletFetchRef.current >= 3000) {
          lastWalletFetchRef.current = walletNow;
          // Wallet refresh is independent of the round clock. Do not make the
          // first visible round state wait behind a separate wallet request.
          api('/api/games/ruby-jackpot/wallet-summary')
            .then(wallet => {
              if (!active) return;
              if (wallet && Number.isFinite(Number(wallet.balance))) setBalance(Number(wallet.balance));
              if (wallet && Number.isFinite(Number(wallet.today_wins))) setTodayWins(Number(wallet.today_wins));
            })
            .catch(walletError => {
              console.warn('Ruby Jackpot wallet summary request failed:', walletError?.message || walletError);
            });
        }
        const state = await api('/api/games/ruby-jackpot/state');
        if (!active) return;
        const now = Date.now();
        const round = state?.round;
        if (Number.isFinite(Number(state?.balance))) setBalance(Number(state.balance));
        if (Number.isFinite(Number(state?.today_wins))) setTodayWins(Number(state.today_wins));
        if (Array.isArray(state?.recent_results)) setRecent(state.recent_results.slice(0,8));
        if (!round?.id) return;
        const sameRound = activeRoundIdRef.current === round.id;
        if (!sameRound) {
          activeRoundIdRef.current = round.id;
          setRoundWinners([]);
          setMyRoundWin(0);
          setRoundWinnersLoading(false);
          loadedRoundWinnersRef.current = null;
          lastServerPhaseRef.current = null;
          setTileBets([0,0,0]);
          setSelectedFruit(-1);
          setSelected77(false);
          setWinningResult(null);
          setWinningIndex(-1);
          setShowWinner(false);
          setSpinning(false);
          spinInProgressRef.current = false;
          spinStartedRef.current = false;
          revealCompleteRef.current = false;
          spinAnimRef.current?.stop();
          lightAnimRef.current?.stop();
        }
        const serverRound = Number(round.daily_round_number || 1);
        if (Number.isFinite(serverRound)) setDailyRound(serverRound);
        const phaseNow = round.phase;
        if (phaseNow === 'betting') {
          // A betting countdown must never overlap a wheel spin. Stop any
          // leftover native animation when the server enters betting again.
          if (lastServerPhaseRef.current !== 'betting') {
            spinAnimRef.current?.stop();
            lightAnimRef.current?.stop();
            lightValue.setValue(0);
            spinValue.setValue(rotationDegreesRef.current);
          }
          const closeAt = new Date(round.bet_closes_at).getTime();
          betClosesAtRef.current = Number.isFinite(closeAt) ? closeAt : null;
          const remaining = betClosesAtRef.current === null ? 0 : Math.max(0, Math.ceil((betClosesAtRef.current - now) / 1000));
          setPhase('bet');
          setCountdown(remaining);
          setSpinning(false);
          spinInProgressRef.current = false;
          spinStartedRef.current = false;
          revealCompleteRef.current = false;
          setShowWinner(false);
          setWinningResult(null);
          setWinningIndex(-1);
          const bets = state?.my_bets || {};
          setTileBets([Number(bets['🍉'] || 0),Number(bets['77'] || 0),Number(bets['🥭'] || 0)]);
          setSelectedFruit(Number(bets['🍉'] || 0) > 0 ? 0 : Number(bets['🥭'] || 0) > 0 ? 2 : -1);
          setSelected77(Number(bets['77'] || 0) > 0);
        } else if (phaseNow === 'drawing') {
          betClosesAtRef.current = null;
          const remainingMs = Math.max(250, new Date(round.animation_ends_at).getTime() - now);
          setCountdown(0);
          if (lastServerPhaseRef.current !== 'drawing') {
            setWinningResult(round.winning_symbol || null);
            runSpin(round.winning_symbol, remainingMs);
          }
        } else if (phaseNow === 'result') {
          betClosesAtRef.current = null;
          const result = round.winning_symbol;
          if (result) {
            fetchRoundWinners(round.id);
            const targetIndex = FRUITS.findIndex(item => item === result);
            setWinningIndex(targetIndex);
            setWinningResult(result);
            // The server can enter its result phase before this device finishes
            // the wheel animation and winning-fruit blink. Never interrupt them.
            if (!spinStartedRef.current) revealCompleteRef.current = true;
            if (spinInProgressRef.current || !revealCompleteRef.current) {
              setPhase('reveal');
              setShowWinner(false);
            } else {
              // The result phase can be received late because of network/API
              // latency. Once the server confirms this round's result, show it
              // for the remainder of this round instead of suppressing it
              // because result_ends_at has already passed on this device.
              setPhase('result');
              setShowWinner(true);
              lastPopupRoundIdRef.current = round.id;
            }
          }
        }

        // Recover a result phase that this device missed entirely (for example,
        // when a slow request arrives after the server has already completed
        // the 4-second result window and advanced to the next round).
        const latestResult = state?.latest_result;
        const latestResultAt = latestResult?.result_ends_at ? new Date(latestResult.result_ends_at).getTime() : NaN;
        const latestResultAge = now - latestResultAt;
        if (
          phaseNow === 'betting' &&
          latestResult?.id &&
          Number.isFinite(latestResultAt) &&
          latestResultAge >= 0 &&
          latestResultAge <= 15000 &&
          latestResult.winning_symbol
        ) {
          if (latestResult.id !== lastPopupRoundIdRef.current) {
            lastPopupRoundIdRef.current = latestResult.id;
            setWinningResult(latestResult.winning_symbol);
            setShowWinner(true);
            if (resultPopupTimerRef.current) clearTimeout(resultPopupTimerRef.current);
            resultPopupTimerRef.current = setTimeout(() => setShowWinner(false), 3500);
          }
          // Keep retrying the winner details if a short network failure interrupted
          // the first request after the result popup had already been displayed.
          if (loadedRoundWinnersRef.current !== latestResult.id) fetchRoundWinners(latestResult.id);
        }

        lastServerPhaseRef.current = phaseNow;
      } catch (error) {
        // Keep the last confirmed server state visible during brief network interruptions.
      } finally {
        pollingRef.current = false;
      }
    };
    poll();
    const timer = setInterval(poll, 500);
    return () => { active = false; clearInterval(timer); };
  }, [visible, page, api]);

  // Keep the betting countdown moving locally every 100ms from the server's
  // absolute close timestamp. Polling is only for syncing round state, not
  // for advancing the visible timer (which can skip seconds on slow responses).
  useEffect(() => {
    if (!visible || page !== 'game' || phase !== 'bet') return undefined;
    const tick = () => {
      const closeAt = betClosesAtRef.current;
      if (Number.isFinite(closeAt)) {
        setCountdown(Math.max(0, Math.ceil((closeAt - Date.now()) / 1000)));
      }
    };
    tick();
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
  }, [visible, page, phase]);

  useEffect(() => {
    if (!visible || (page !== 'history' && page !== 'top')) return;
    let active = true;
    const loadInfo = async () => {
      if (typeof api !== 'function') { setInfoError('Game data service is not available.'); return; }
      setInfoLoading(true); setInfoError('');
      try {
        if (page === 'top') {
          const data = await api('/api/games/ruby-jackpot/top-winners');
          if (active) setTopWinners(Array.isArray(data?.winners) ? data.winners.slice(0,30) : []);
        } else {
          const data = await api('/api/games/ruby-jackpot/history?limit=30&offset=0');
          if (active) setHistory(Array.isArray(data?.history) ? data.history : []);
        }
      } catch (error) { if (active) setInfoError(error?.message || 'Could not load game information.'); }
      finally { if (active) setInfoLoading(false); }
    };
    loadInfo();
    return () => { active = false; };
  }, [visible, page, api]);

  const addBet = index => {
    if (phase !== 'bet' || typeof api !== 'function') return;
    const symbol = index === 1 ? '77' : index === 0 ? '🍉' : '🥭';
    const amount = selectedBet;
    const requestKey = 'ruby-jackpot-' + Date.now() + '-' + Math.random().toString(36).slice(2,12);
    setBetError('');
    // Preserve tap order when a player taps several times or switches fruit
    // while mobile network requests are still in flight.
    betQueueRef.current = betQueueRef.current.catch(() => undefined).then(async () => {
      const result = await api('/api/games/ruby-jackpot/bet', {
        method: 'POST',
        body: JSON.stringify({ symbol, amount, requestKey })
      });
      if (!result?.accepted) throw new Error('The server did not confirm this bet.');
      setBetError('');
      if (Number.isFinite(Number(result.balance))) setBalance(Number(result.balance));
      if (index === 1) {
        setSelected77(true);
        setTileBets(current => current.map((value,i) => i === 1 ? value + amount : value));
      } else {
        setSelectedFruit(index);
        setTileBets(current => current.map((value,i) => i === 1 ? value : i === index ? value + amount : 0));
      }
    }).catch(error => {
      setBetError(error?.message || 'Your bet could not be placed.');
    });
  };

  const rotate = spinValue.interpolate({ inputRange: [0,1000000], outputRange: ['0deg', '1000000deg'], extrapolate: 'clamp' });
  const lightOpacity = lightValue.interpolate({ inputRange: [0,1], outputRange: [0.35, 1] });
  const compact = height < 700;
  const [soundOn, setSoundOn] = useState(true);
  const [paused, setPaused] = useState(false);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <StatusBar hidden />
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.safe}>
          <View style={styles.shell}>
            <View pointerEvents="none" style={styles.casinoBackdropLayer}>
              <View style={styles.casinoTopSheen} />
              <View style={styles.casinoGlowLeft} />
              <View style={styles.casinoGlowRight} />
              <View style={styles.casinoRailLeft} />
              <View style={styles.casinoRailRight} />
              <View style={styles.casinoBottomSheen} />
            </View>
            {page === 'game' ? (
              <View style={styles.gameBody}>
                <View style={styles.headingRow}>
                  <Text style={styles.gameHeading}>Lucky 77</Text>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open game shortcuts" onPress={() => setShortcutOpen(value => !value)} style={styles.shortcutTrigger}>
                    <View style={styles.shortcutLine} /><View style={styles.shortcutLine} /><View style={styles.shortcutLine} />
                  </TouchableOpacity>
                </View>
                {shortcutOpen && (
                  <View style={styles.shortcutMenu}>
                    <TouchableOpacity onPress={openRules} style={styles.shortcutItem}><Text style={styles.shortcutItemText}>RULES</Text></TouchableOpacity>
                    <TouchableOpacity onPress={openHistory} style={styles.shortcutItem}><Text style={styles.shortcutItemText}>HISTORY</Text></TouchableOpacity>
                    <TouchableOpacity onPress={openTopWinners} style={styles.shortcutItem}><Text style={styles.shortcutItemText}>TOP WINNERS</Text></TouchableOpacity>
                  </View>
                )}
                <View style={[styles.wheelZone, compact && styles.wheelZoneCompact]}>
                  <Animated.View style={[styles.pointer, { marginTop: -wheelSize / 2 - 25, opacity: spinning ? lightOpacity : 1 }]}>
                    <View style={styles.pointerCrown}>
                      <View style={styles.pointerCrownGem} />
                    </View>
                    <View style={styles.pointerStem} />
                    <View style={styles.pointerTipOuter}>
                      <View style={styles.pointerTipInner} />
                    </View>
                  </Animated.View>
                  <View style={[styles.wheelFrame, { width: wheelSize, height: wheelSize, padding: wheelSize * 0.018 }]}>
                    <View style={styles.wheelOuterGold}>
                      <View style={styles.wheelInnerGold}>
                        <View style={styles.wheelDarkLip}>
                          <Animated.View onLayout={({ nativeEvent }) => { const measured = Math.min(nativeEvent.layout.width, nativeEvent.layout.height); setWheelContentSize(previous => previous === measured ? previous : measured); }} style={[styles.wheel, { transform: [{ rotate }] }]}>
                            <WheelSectors />
                            {Array.from({ length: 9 }, (_, index) => <View key={'spoke-'+index} pointerEvents="none" style={[styles.wheelSpoke, { transform: [{ rotate: `${index * 40}deg` }] }]}><View style={styles.wheelSpokeLine} /></View>)}
                            {FRUITS.map((fruit, index) => <WheelFruit key={index} symbol={fruit} index={index} size={wheelContentSize} highlight={phase === 'reveal' && index === winningIndex} blinkOpacity={winnerBlinkValue} />)}
                          </Animated.View>
                        </View>
                      </View>
                    </View>
                    <Animated.View style={styles.hubOuter}>
                      <View style={styles.hub}><Text style={styles.timer}>{phase === 'bet' ? countdown : phase === 'spin' ? '' : 'WIN'}</Text></View>
                    </Animated.View>
                  </View>
                </View>

                <View style={[styles.roundOfDayWrap, styles.belowWheelShift]}>
                  <Text style={styles.roundOfDayText}>ROUND {dailyRound}</Text>
                </View>

                <View style={[styles.coinSummaryRow, styles.belowWheelShift]}>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Open Wallet" activeOpacity={0.8} onPress={onOpenWallet} style={styles.coinSummaryCard}>
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={styles.coinSummaryValue}>{balance === null ? '—' : money(balance)}</Text>
                  </TouchableOpacity>
                  <View style={styles.coinSummaryCard}>
                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={styles.coinSummaryValue}>{todayWins === null ? '—' : money(todayWins)}</Text>
                  </View>
                </View>

                <View style={[styles.betRow, styles.belowWheelShift]}>
                  {BETS.map(amount => (
                    <TouchableOpacity key={amount} onPress={() => setSelectedBet(amount)} disabled={phase !== 'bet'} style={[styles.betButton, styles['betColor' + BETS.indexOf(amount)], selectedBet === amount && styles.betSelected]}>
                      <Text style={styles.betText}>{amount >= 1000 ? (amount / 1000) + 'K' : amount}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                {!!betError && <Text accessibilityRole="alert" style={styles.betError}>{betError}</Text>}

                <View style={[styles.tiles, styles.belowWheelShift]}>
                  {TILE_INFO.map((tile, index) => (
                    <TouchableOpacity key={tile.label} activeOpacity={0.9} onPress={() => addBet(index)} disabled={phase !== 'bet'} style={[
                      styles.tile,
                      index === 1 && styles.tileRuby,
                      ((index === 1 && selected77) || (index !== 1 && selectedFruit === index)) && styles.tileSelected,
                      (selected77 || selectedFruit !== -1) && !((index === 1 && selected77) || (index !== 1 && selectedFruit === index)) && styles.tileDimmed
                    ]}>
                      {index === 1 ? (
                        <View style={styles.doubleSeven}>
                          <View style={styles.sevenTile}><Text style={styles.sevenDigit}>7</Text></View>
                          <View style={styles.sevenTile}><Text style={styles.sevenDigit}>7</Text></View>
                        </View>
                      ) : (
                        <Text style={styles.tileSymbol}>{tile.icon}</Text>
                      )}
                      <Text style={styles.tileMultiplier}>{tile.multiplier}</Text>
                      {tileBets[index] > 0 && (
                        <View style={styles.tileBetAmountBox}>
                          <Text numberOfLines={1} adjustsFontSizeToFit style={styles.tileBetAmount}>{money(tileBets[index])}</Text>
                        </View>
                      )}
                    </TouchableOpacity>
                  ))}
                </View>


                <View style={[styles.results, styles.belowWheelShift]}>
                  <Text style={styles.resultsLabel}>Results:</Text>
                  <Text numberOfLines={1} style={styles.resultsIcons}>{recent.join('  ')}</Text>
                </View>


                {showWinner && (
                  <View style={styles.winnerOverlay}>
                    <View style={styles.winnerCard}>
                      <Text style={styles.winnerTitle}>ROUND RESULT</Text>
                      <View style={styles.winningFruitBadge}>
                        <Text style={styles.winnerSymbol}>{winningResult === '77' ? '7️⃣7️⃣' : winningResult}</Text>
                      </View>
                      <Text style={styles.winnerCaption}>WINNING SYMBOL</Text>
                      <View style={styles.myWinCard}>
                        <Text style={styles.myWinLabel}>YOUR TOTAL WIN</Text>
                        <Text style={styles.myWinAmount}>{money(myRoundWin)} coins</Text>
                      </View>
                      <Text style={styles.topRoundTitle}>TOP 3 WINNERS</Text>
                      {roundWinnersLoading ? (
                        <Text style={styles.winnerSub}>Loading round winners…</Text>
                      ) : roundWinners.length ? roundWinners.map((winner, index) => (
                        <View key={winner.user_id || index} style={styles.roundWinnerRow}>
                          <Text style={styles.roundWinnerRank}>#{index + 1}</Text>
                          {winner.avatar_url ? (
                            <Image source={{ uri: winner.avatar_url }} style={styles.roundWinnerAvatar} />
                          ) : (
                            <View style={styles.roundWinnerAvatarFallback}>
                              <Text style={styles.roundWinnerAvatarText}>{String(winner.display_name || 'P').trim().slice(0,1).toUpperCase()}</Text>
                            </View>
                          )}
                          <Text numberOfLines={1} style={styles.roundWinnerName}>{winner.display_name || 'Player'}</Text>
                          <Text style={styles.roundWinnerCoins}>{money(winner.coins)} coins</Text>
                        </View>
                      )) : (
                        <Text style={styles.winnerSub}>No winning bets this round.</Text>
                      )}
                      <Text style={styles.winnerSub}>Next round starting soon</Text>
                    </View>
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.infoPage}>
                <View style={styles.infoHeader}>
                  <Text style={styles.infoTitle}>{page === 'rules' ? 'RUBY JACKPOT RULES' : page === 'history' ? 'GAME RECORDS' : 'TODAY’S TOP 30 WINNERS'}</Text>
                  <TouchableOpacity onPress={() => setPage('game')}><Text style={styles.backText}>BACK</Text></TouchableOpacity>
                </View>
                <ScrollView showsVerticalScrollIndicator={false}>
                  {page === 'rules' ? (
                    <>
                      <Text style={styles.infoText}>• Select a coin amount before placing a bet.</Text>
                      <Text style={styles.infoText}>• Select Watermelon or Mango (only one fruit per round). You may combine that one fruit with Lucky 77, or select Lucky 77 alone.</Text>
                      <Text style={styles.infoText}>• Watermelon and Mango show ×2; Lucky 77 shows ×7 in this panel reference.</Text>
                      <Text style={styles.infoText}>• Bets close when the round timer ends. The wheel then spins and displays the result.</Text>
                      <Text style={styles.infoText}>• The server selects and records one shared result for every player in the same round. Winning bets are paid automatically: ×2 for either fruit and ×7 for Lucky 77.</Text>
                    </>
                  ) : infoLoading ? <Text style={styles.infoText}>Loading…</Text>
                  : infoError ? <Text style={styles.infoText}>{infoError}</Text>
                  : page === 'history' ? (
                    history.length ? history.map((item, index) => (
                      <View key={item.id || index} style={styles.infoListCard}>
                        <Text style={styles.infoText}>Round {item.round || index + 1} · {item.result || 'Result'}</Text>
                        <Text style={styles.infoSubText}>
                          {Array.isArray(item.bets) && item.bets.length
                            ? 'Bets: ' + item.bets.map(bet => (bet.symbol === '77' ? '77' : bet.symbol) + ' ' + money(bet.amount)).join(' · ')
                            : 'Your bets'}
                        </Text>
                        <Text style={styles.infoSubText}>Total bet {money(item.bet)} · Won {money(item.win)}</Text>
                        <Text style={styles.infoSubText}>{formatHistoryDate(item.created_at)} IST</Text>
                      </View>
                    )) : <Text style={styles.infoText}>No game records yet.</Text>
                  ) : topWinners.length ? topWinners.slice(0, 30).map((winner, index) => (
                    <View key={winner.user_id || index} style={styles.infoListCard}>
                      <View style={styles.winnerRow}>
                        <Text style={styles.winnerRank}>#{winner.rank || index + 1}</Text>
                        <View style={styles.winnerIdentity}>
                          <Text numberOfLines={1} style={styles.winnerName}>{winner.display_name || 'Player'}</Text>
                          <Text style={styles.infoSubText}>TALKZY ID: {winner.talkzy_id || '—'}</Text>
                        </View>
                        <Text style={styles.winnerCoins}>{money(winner.coins)} coins</Text>
                      </View>
                    </View>
                  )) : <Text style={styles.infoText}>No winners yet today.</Text>}
                </ScrollView>
              </View>
            )}
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop:{flex:1,backgroundColor:'#090407',justifyContent:'center',paddingHorizontal:7,paddingTop:0,paddingBottom:18},
  safe:{flex:1,justifyContent:'center'},
  shell:{flex:1,maxHeight:'100%',overflow:'hidden',borderWidth:2,borderColor:'#B9853D',backgroundColor:'#18080E',shadowColor:'#F6D58C',shadowOpacity:0.38,shadowRadius:18,elevation:18},
  casinoBackdropLayer:{position:'absolute',top:0,left:0,right:0,bottom:0,overflow:'hidden',backgroundColor:'#18080E'},
  casinoTopSheen:{position:'absolute',top:0,left:0,right:0,height:'24%',backgroundColor:'rgba(255,226,165,0.075)',borderBottomWidth:1,borderBottomColor:'rgba(226,177,91,0.28)'},
  casinoGlowLeft:{position:'absolute',top:'18%',left:-115,width:240,height:420,borderRadius:160,backgroundColor:'rgba(143,26,52,0.24)',borderWidth:2,borderColor:'rgba(205,151,78,0.13)'},
  casinoGlowRight:{position:'absolute',top:'34%',right:-130,width:260,height:390,borderRadius:180,backgroundColor:'rgba(117,48,22,0.2)',borderWidth:2,borderColor:'rgba(205,151,78,0.12)'},
  casinoRailLeft:{position:'absolute',top:0,bottom:0,left:4,width:2,backgroundColor:'rgba(255,220,143,0.32)'},
  casinoRailRight:{position:'absolute',top:0,bottom:0,right:4,width:2,backgroundColor:'rgba(255,220,143,0.32)'},
  casinoBottomSheen:{position:'absolute',left:0,right:0,bottom:0,height:'18%',backgroundColor:'rgba(0,0,0,0.28)',borderTopWidth:1,borderTopColor:'rgba(255,220,143,0.18)'},
  top:{height:34,flexDirection:'row',alignItems:'flex-start',justifyContent:'space-between',paddingHorizontal:10,paddingTop:0,backgroundColor:'transparent',zIndex:10},
  topLeft:{alignItems:'flex-start',gap:3},
  roundControl:{width:58,height:58,borderRadius:29,backgroundColor:'#160B38',alignItems:'center',justifyContent:'center',marginTop:0},
  pauseIcon:{fontSize:27,color:'#FFFFFF',fontWeight:'500'},
  soundIcon:{fontSize:24,color:'#FFFFFF',fontWeight:'700'},
  infoIcon:{fontSize:29,color:'#FFFFFF',fontWeight:'700'},
  wallet:{flexDirection:'row',alignItems:'center',gap:6},
  coin:{width:18,height:18,borderRadius:9,backgroundColor:'#F2C65D',borderWidth:1,borderColor:'#FFF0A8',alignItems:'center',justifyContent:'center'},
  coinText:{fontSize:10,fontWeight:'900',color:'#7A330B'},
  walletText:{fontSize:12,fontWeight:'900',color:'#FFE99C'},
  topActions:{flexDirection:'row',alignItems:'flex-start',gap:10},
  topAction:{minWidth:28,height:34,alignItems:'center',justifyContent:'center'},
  topIcon:{fontSize:23,color:'#FFFFFF',fontWeight:'900'},
  close:{fontSize:42,color:'#FFFFFF',lineHeight:40,fontWeight:'300'},
  gameBody:{flex:1,paddingHorizontal:7,paddingTop:0,paddingBottom:2,justifyContent:'space-between'},
  headingRow:{height:34,position:'relative',alignItems:'center',justifyContent:'center',zIndex:30,transform:[{translateY:12}]},
  gameHeading:{height:30,textAlign:'center',textAlignVertical:'center',fontSize:22,fontWeight:'900',letterSpacing:2,color:'#FFE7A0',textShadowColor:'#A80F35',textShadowRadius:8,textShadowOffset:{width:0,height:2}},
  shortcutTrigger:{position:'absolute',right:3,top:1,width:38,height:32,borderRadius:9,borderWidth:1.5,borderColor:'#D6AD61',backgroundColor:'#3A101D',alignItems:'center',justifyContent:'center',gap:4,elevation:12},
  shortcutLine:{width:19,height:2.5,borderRadius:2,backgroundColor:'#FFE7A0'},
  shortcutMenu:{position:'absolute',right:5,top:36,width:150,zIndex:50,borderRadius:11,borderWidth:1.5,borderColor:'#D6AD61',backgroundColor:'#260A14',padding:5,elevation:25,shadowColor:'#000',shadowOpacity:0.5,shadowRadius:10},
  shortcutItem:{minHeight:37,justifyContent:'center',paddingHorizontal:11,borderBottomWidth:1,borderBottomColor:'rgba(214,173,97,0.25)'},
  shortcutItemText:{fontSize:12,fontWeight:'900',letterSpacing:0.7,color:'#FFE7A0'},
  wheelZone:{flex:1,minHeight:240,maxHeight:960,alignItems:'center',justifyContent:'center',position:'relative',marginTop:-5,marginBottom:4},
  wheelZoneCompact:{minHeight:210,marginTop:-2},
  wheelFrame:{borderRadius:999,backgroundColor:'#6B351E',borderWidth:3,borderColor:'#4A2418',alignItems:'center',justifyContent:'center',shadowColor:'#F9D98D',shadowOpacity:0.52,shadowRadius:22,shadowOffset:{width:0,height:5},elevation:20},
  wheelOuterGold:{flex:1,width:'100%',height:'100%',borderRadius:999,backgroundColor:'#A96B2B',borderWidth:7,borderColor:'#FFE8A2',padding:5,alignItems:'center',justifyContent:'center',shadowColor:'#FFF0B8',shadowOpacity:0.42,shadowRadius:9,shadowOffset:{width:0,height:1},elevation:12},
  wheelInnerGold:{flex:1,width:'100%',height:'100%',borderRadius:999,backgroundColor:'#E8C777',borderWidth:3,borderColor:'#9A5B2B',padding:4,alignItems:'center',justifyContent:'center',shadowColor:'#32100F',shadowOpacity:0.34,shadowRadius:7,shadowOffset:{width:0,height:2},elevation:9},
  wheelDarkLip:{flex:1,width:'100%',height:'100%',borderRadius:999,backgroundColor:'#541B25',borderWidth:3,borderColor:'#F6D98B',padding:2,alignItems:'center',justifyContent:'center',shadowColor:'#F8D88D',shadowOpacity:0.3,shadowRadius:5,shadowOffset:{width:0,height:1},elevation:7},
  wheel:{width:'100%',height:'100%',borderRadius:999,borderWidth:2,borderColor:'#F7D98D',backgroundColor:'#79152F',overflow:'hidden',alignItems:'center',justifyContent:'center'},
  wheelSectors:{position:'absolute',left:0,top:0,width:'100%',height:'100%',zIndex:0},
  wheelSpoke:{position:'absolute',width:'100%',height:'100%',top:0,left:0,zIndex:0},
  wheelSpokeLine:{position:'absolute',width:3,height:'50%',top:0,left:'50%',marginLeft:-1.5,backgroundColor:'#F5DDA0',opacity:1,shadowColor:'#FFF0BD',shadowOpacity:0.55,shadowRadius:2,elevation:2},
  fruitMedallion:{position:'absolute',zIndex:2,borderRadius:999,backgroundColor:'#D7B36C',borderWidth:2.5,borderColor:'#FFF0BD',alignItems:'center',justifyContent:'center',shadowColor:'#2A0B10',shadowOpacity:0.48,shadowRadius:7,shadowOffset:{width:0,height:3},elevation:10},
  fruitText:{fontWeight:'900',color:'#FFF5D6',textShadowColor:'#4B0B20',textShadowRadius:3,textAlign:'center'},
  winningBlink:{position:'absolute',left:-5,right:-5,top:-5,bottom:-5,borderRadius:999,borderWidth:4,borderColor:'#FF263F',backgroundColor:'rgba(255,20,45,0.38)',shadowColor:'#FF001E',shadowOpacity:1,shadowRadius:15,elevation:18},
  seventySeven:{backgroundColor:'#9E1534',borderWidth:2,borderColor:'#FFF1C2',shadowColor:'#FFD98A',shadowOpacity:0.9,shadowRadius:8,elevation:8},

  pointer:{position:'absolute',top:'50%',left:'50%',marginLeft:-24,zIndex:20,width:48,height:70,alignItems:'center',elevation:24,shadowColor:'#FFD36F',shadowOpacity:1,shadowRadius:14},
  pointerCrown:{width:30,height:22,borderRadius:11,backgroundColor:'#8C4B20',borderWidth:3,borderColor:'#FFE6A0',alignItems:'center',justifyContent:'center',shadowColor:'#FFE7A0',shadowOpacity:1,shadowRadius:8,elevation:10},
  pointerCrownGem:{width:10,height:10,transform:[{rotate:'45deg'}],borderRadius:2,backgroundColor:'#FF315C',borderWidth:1.5,borderColor:'#FFF5D5'},
  pointerStem:{width:9,height:13,backgroundColor:'#E9C36F',borderLeftWidth:2,borderRightWidth:2,borderColor:'#FFF0BD'},
  pointerTipOuter:{width:0,height:0,borderLeftWidth:21,borderRightWidth:21,borderTopWidth:36,borderLeftColor:'transparent',borderRightColor:'transparent',borderTopColor:'#F9D98B',alignItems:'center',justifyContent:'center'},
  pointerTipInner:{position:'absolute',top:9,width:0,height:0,borderLeftWidth:15,borderRightWidth:15,borderTopWidth:26,borderLeftColor:'transparent',borderRightColor:'transparent',borderTopColor:'#A80F35'},
  hubOuter:{position:'absolute',width:'32%',height:'32%',borderRadius:999,backgroundColor:'#6C321F',borderWidth:3,borderColor:'#E8C77A',padding:3,alignItems:'center',justifyContent:'center',shadowColor:'#F8D98F',shadowOpacity:0.5,shadowRadius:12,shadowOffset:{width:0,height:2},elevation:19},
  hub:{width:'100%',height:'100%',borderRadius:999,backgroundColor:'#79132F',borderWidth:4,borderColor:'#F9E1A0',alignItems:'center',justifyContent:'center',shadowColor:'#FFD36F',shadowOpacity:0.95,shadowRadius:15,elevation:18},
  timer:{fontSize:30,fontWeight:'900',color:'#FFF0BD',textShadowColor:'#4A061A',textShadowRadius:4},
  results:{height:34,borderRadius:18,backgroundColor:'#35101D',borderWidth:1.5,borderColor:'#C69A52',flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:10,overflow:'hidden'},
  resultsLabel:{fontSize:13,fontWeight:'900',color:'#FFDF62'},
  resultsIcons:{flex:1,fontSize:19,color:'#FFF2D2',letterSpacing:0.5},
  tiles:{height:94,flexDirection:'row',gap:7,marginTop:7},
  tile:{flex:1,borderRadius:14,borderWidth:2.5,borderBottomWidth:6,borderColor:'#D5A75D',borderBottomColor:'#57200F',backgroundColor:'#7A2030',alignItems:'center',justifyContent:'center',paddingHorizontal:3,shadowColor:'#000000',shadowOpacity:0.55,shadowRadius:7,shadowOffset:{width:0,height:4},elevation:9,overflow:'hidden'},
  tileRuby:{backgroundColor:'#97132F',borderColor:'#F2C979',borderBottomColor:'#4D091B'},
  tileSelected:{borderColor:'#FFF3C5',borderBottomColor:'#8D4B13',borderWidth:3,borderBottomWidth:7,shadowColor:'#FFD978',shadowOpacity:1,shadowRadius:14,shadowOffset:{width:0,height:2},elevation:16,transform:[{translateY:-3}],backgroundColor:'#A84A27'},
  tileDimmed:{opacity:0.38,transform:[{scale:0.97}],shadowOpacity:0.12,elevation:1,borderColor:'#76533A',borderBottomColor:'#2A1511'},
  tileSymbol:{fontSize:36,color:'#FFFFFF',fontWeight:'900',textShadowColor:'#401000',textShadowRadius:5},
  fruitMixArtwork:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:0},
  mixFruit:{fontSize:38,includeFontPadding:false},
  doubleSeven:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},
  sevenTile:{width:39,height:43,borderRadius:7,backgroundColor:'#5A0B20',borderWidth:2.5,borderColor:'#F6D88D',alignItems:'center',justifyContent:'center',shadowColor:'#FFD56E',shadowOpacity:0.85,shadowRadius:7,shadowOffset:{width:0,height:2},elevation:9},
  sevenDigit:{fontSize:35,fontFamily:'serif',fontStyle:'italic',fontWeight:'900',color:'#FFE7A0',textShadowColor:'#8B4B12',textShadowRadius:5,textShadowOffset:{width:1,height:2}},
  tileLabel:{fontSize:12,fontWeight:'900',color:'#FFFFFF',marginTop:1},
  tileMultiplier:{fontSize:15,fontWeight:'900',color:'#FFF0A0',marginTop:2},
  tileBetAmountBox:{minWidth:48,maxWidth:'90%',height:22,marginTop:3,paddingHorizontal:5,borderRadius:4,borderWidth:1.5,borderColor:'#FFF0A0',backgroundColor:'#D99A24',alignItems:'center',justifyContent:'center',shadowColor:'#FFD76B',shadowOpacity:0.8,shadowRadius:4,elevation:5},
  tileBetAmount:{fontSize:11,fontWeight:'900',color:'#4B1708',textAlign:'center',fontVariant:['tabular-nums']},
  belowWheelShift:{transform:[{translateY:-12}]},
  roundOfDayWrap:{height:25,minHeight:25,alignItems:'center',justifyContent:'center',marginTop:0,marginBottom:1},
  roundOfDayText:{fontSize:14,fontWeight:'900',letterSpacing:1.1,color:'#FFE7A0',textShadowColor:'#A80F35',textShadowRadius:5,textShadowOffset:{width:0,height:1}},
  coinSummaryRow:{height:42,flexDirection:'row',gap:7,marginTop:3,marginBottom:2},
  coinSummaryCard:{flex:1,minWidth:0,borderRadius:11,borderWidth:1.5,borderColor:'#D6B36B',backgroundColor:'#35101D',alignItems:'center',justifyContent:'center',paddingHorizontal:6,paddingVertical:3,shadowColor:'#EACB83',shadowOpacity:0.18,shadowRadius:5,elevation:3},
  coinSummaryValue:{fontSize:17,fontWeight:'900',fontVariant:['tabular-nums'],color:'#FFF0C8',textAlign:'center'},
  betRow:{height:42,flexDirection:'row',alignItems:'center',gap:5,marginTop:8},
  betButton:{flex:1,height:39,borderRadius:22,borderWidth:2,borderColor:'#F4DC72',backgroundColor:'#0750BB',alignItems:'center',justifyContent:'center'},
  betColor0:{backgroundColor:'#078C43'},
  betColor1:{backgroundColor:'#0750BB'},
  betColor2:{backgroundColor:'#D75A00'},
  betColor3:{backgroundColor:'#BF1F2E'},
  betColor4:{backgroundColor:'#7425BE'},
  betColor5:{backgroundColor:'#0750BB'},
  betSelected:{borderWidth:2.5,borderColor:'#FFFFFF',shadowColor:'#FFFFFF',shadowOpacity:0.8,shadowRadius:7,elevation:6},
  betText:{fontSize:13,fontWeight:'900',color:'#FFFFFF'},
  betError:{alignSelf:'center',marginHorizontal:12,marginTop:5,marginBottom:2,color:'#FFD0D0',fontSize:11,fontWeight:'800',textAlign:'center'},
  today:{height:28,alignItems:'center',justifyContent:'center'},
  todayText:{fontSize:14,fontWeight:'900',color:'#FFE76D'},

  winnerOverlay:{position:'absolute',left:0,right:0,top:0,bottom:0,zIndex:30,backgroundColor:'rgba(7,3,29,0.82)',alignItems:'center',justifyContent:'center',padding:18},
  winnerCard:{width:'88%',maxWidth:320,borderRadius:16,borderWidth:2,borderColor:'#EED28B',backgroundColor:'#35101D',padding:20,alignItems:'center',shadowColor:'#FFD66B',shadowOpacity:0.85,shadowRadius:18,elevation:18},
  winnerTitle:{fontSize:20,fontWeight:'900',color:'#FFE45F',letterSpacing:1},
  winningFruitBadge:{width:78,height:70,borderRadius:18,marginTop:7,marginBottom:2,backgroundColor:'#68152C',borderWidth:2,borderColor:'#F4D88E',alignItems:'center',justifyContent:'center'},
  winnerSymbol:{fontSize:48,fontWeight:'900',color:'#FFF1C5',textShadowColor:'#FFB53D',textShadowRadius:14},
  winnerCaption:{fontSize:10,fontWeight:'900',color:'#FFF0D0',letterSpacing:1},
  myWinCard:{width:'100%',marginTop:10,marginBottom:10,paddingVertical:8,paddingHorizontal:10,borderRadius:10,borderWidth:1.5,borderColor:'#E6C16C',backgroundColor:'#511326',alignItems:'center'},
  myWinLabel:{fontSize:10,fontWeight:'900',color:'#F4D88E',letterSpacing:1},
  myWinAmount:{fontSize:20,fontWeight:'900',color:'#FFF0A8',marginTop:2},
  topRoundTitle:{alignSelf:'flex-start',fontSize:11,fontWeight:'900',color:'#FFE45F',letterSpacing:1,marginBottom:5},
  roundWinnerRow:{width:'100%',minHeight:34,flexDirection:'row',alignItems:'center',gap:7,paddingHorizontal:6,paddingVertical:3,marginBottom:4,borderRadius:8,backgroundColor:'rgba(15,4,12,0.48)',borderWidth:1,borderColor:'rgba(230,193,108,0.38)'},
  roundWinnerRank:{width:20,fontSize:12,fontWeight:'900',color:'#FFD66E'},
  roundWinnerAvatar:{width:27,height:27,borderRadius:14,backgroundColor:'#5C2735'},
  roundWinnerAvatarFallback:{width:27,height:27,borderRadius:14,backgroundColor:'#8C4B20',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#F4D88E'},
  roundWinnerAvatarText:{fontSize:12,fontWeight:'900',color:'#FFF0C8'},
  roundWinnerName:{flex:1,minWidth:0,fontSize:11,fontWeight:'900',color:'#FFF0D1'},
  roundWinnerCoins:{fontSize:10,fontWeight:'900',color:'#FFE19A'},
  winnerSub:{fontSize:10,color:'#D7BDF6',marginTop:8},
  infoPage:{flex:1,padding:14},
  infoHeader:{height:34,flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:8},
  infoTitle:{fontSize:14,fontWeight:'900',color:'#FFE45F'},
  backText:{fontSize:12,fontWeight:'900',color:'#F4D88E'},
  infoText:{fontSize:13,lineHeight:21,color:'#FFF0D0',marginBottom:10},
  infoListCard:{padding:10,marginBottom:7,borderRadius:10,borderWidth:1,borderColor:'#9A6738',backgroundColor:'rgba(76,18,34,0.72)'},
  infoSubText:{fontSize:11,color:'#D7B77B',marginTop:3},
  winnerRow:{flexDirection:'row',alignItems:'center',gap:8},
  winnerRank:{width:32,fontSize:14,fontWeight:'900',color:'#FFD66E'},
  winnerIdentity:{flex:1,minWidth:0},
  winnerName:{fontSize:13,fontWeight:'900',color:'#FFF0D1'},
  winnerCoins:{fontSize:12,fontWeight:'900',color:'#FFE19A'}
});
