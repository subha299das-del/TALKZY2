import React, { useEffect, useRef, useState } from 'react';
import HtmlFruitCrownGame from './HtmlFruitCrownGame';
import {
  Modal, SafeAreaView, ScrollView, View, Text, TouchableOpacity, Image,
  StatusBar, useWindowDimensions, Alert, Animated, Easing, Platform
} from 'react-native';

const GOLD = '#F6D987';
const GOLD_LINE = '#B98743';
const FRUITS = [
  { name: 'Apple', emoji: '🍎', multiplier: 5 },
  { name: 'Mango', emoji: '🥭', multiplier: 5 },
  { name: 'Orange', emoji: '🍊', multiplier: 5 },
  { name: 'Grapes', emoji: '🍇', multiplier: 40 },
  { name: 'Watermelon', emoji: '🍉', multiplier: 5 },
  { name: 'Cherries', emoji: '🍒', multiplier: 25 },
  { name: 'Pineapple', emoji: '🍍', multiplier: 15 },
  { name: 'Strawberry', emoji: '🍓', multiplier: 10 }
];
const STAKES = [100, 500, 1000, 5000];

// Keep historical results readable when rounds were recorded with legacy fruit names.
const LEGACY_FRUITS = {
  lemon: { name: 'Lemon', emoji: '🍋', multiplier: null },
  cherry: { name: 'Cherry', emoji: '🍒', multiplier: null },
  peach: { name: 'Peach', emoji: '🍑', multiplier: null },
  plum: { name: 'Plum', emoji: '🫐', multiplier: null }
};
const getFruitByName = value => {
  const key = String(value || '').trim().toLowerCase();
  return FRUITS.find(fruit => fruit.name.toLowerCase() === key)
    || LEGACY_FRUITS[key]
    || null;
};


function FruitTile({ fruit, selected, active, highlighted, betAmount, onPress, tileHeight, emojiSize }) {
  const shine = useRef(new Animated.Value(0)).current;
  const spotlightSweep = useRef(new Animated.Value(-1)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(shine, { toValue: 1, duration: 1050, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(shine, { toValue: 0, duration: 1050, easing: Easing.inOut(Easing.sin), useNativeDriver: true })
    ]));
    animation.start();
    return () => animation.stop();
  }, [shine]);
  useEffect(() => {
    if (!highlighted) {
      spotlightSweep.stopAnimation();
      spotlightSweep.setValue(-1);
      return;
    }
    spotlightSweep.setValue(0);
    const sweep = Animated.timing(spotlightSweep, {
      toValue: 1,
      duration: 250,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true
    });
    sweep.start();
    return () => sweep.stop();
  }, [highlighted, spotlightSweep]);
  const spotlightTranslate = spotlightSweep.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: [-tileHeight, -tileHeight, tileHeight]
  });
  const spotlightOpacity = spotlightSweep.interpolate({
    inputRange: [-1, 0, 0.18, 0.82, 1],
    outputRange: [0, 0.05, 0.9, 0.9, 0]
  });
  const glowOpacity = shine.interpolate({ inputRange: [0, 1], outputRange: [0.28, 0.95] });
  const glintOpacity = shine.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] });
  const glowScale = shine.interpolate({ inputRange: [0, 1], outputRange: [0.82, 1.18] });
  return (
    <TouchableOpacity key={fruit.name} activeOpacity={0.86} onPress={onPress}
      style={{
        width: '31.8%', height: tileHeight, marginBottom: 4, borderRadius: 16,
        borderWidth: highlighted || selected ? 2.7 : 1.5,
        borderColor: highlighted ? '#FFF9D9' : selected ? '#FFF0B4' : '#E7B969',
        backgroundColor: highlighted ? '#A96B28' : selected ? '#925321' : '#63301A',
        alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
        opacity: active ? 1 : 0.82,
        shadowColor: '#FFD45E', shadowOpacity: highlighted ? 1 : selected ? 0.9 : 0.62,
        shadowRadius: highlighted ? 24 : selected ? 17 : 12, shadowOffset: { width: 0, height: 5 }, elevation: highlighted ? 22 : selected ? 14 : 9
      }}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 2, left: 3, right: 3, bottom: 2, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,239,190,0.24)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 1, left: 3, right: 3, height: 48, borderTopLeftRadius: 17, borderTopRightRadius: 17, backgroundColor: 'rgba(255,245,214,0.19)' }} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: -tileHeight * 0.25, left: 0, width: tileHeight * 0.34, height: tileHeight * 1.5, borderRadius: tileHeight, backgroundColor: '#FFFFFF', opacity: spotlightOpacity, transform: [{ translateX: spotlightTranslate }, { rotate: '24deg' }], shadowColor: '#FFFFFF', shadowOpacity: 1, shadowRadius: 19, elevation: 18 }} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 12, alignSelf: 'center', width: tileHeight * 0.78, height: tileHeight * 0.72, borderRadius: tileHeight, backgroundColor: 'rgba(255,196,65,0.32)', opacity: glowOpacity, transform: [{ scale: glowScale }], shadowColor: '#FFF0A6', shadowOpacity: 1, shadowRadius: 30, elevation: 16 }} />
      <Text style={{ fontSize: emojiSize, lineHeight: emojiSize + 6, textShadowColor: '#1A0803', textShadowOffset: { width: 0, height: 5 }, textShadowRadius: 8, includeFontPadding: false }}>{fruit.emoji}</Text>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: Math.max(12, tileHeight * 0.20), left: '33%', width: 11, height: 27, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.98)', opacity: glintOpacity, transform: [{ rotate: '27deg' }, { scale: glowScale }], shadowColor: '#FFFFFF', shadowOpacity: 1, shadowRadius: 11, elevation: 9 }} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: Math.max(29, tileHeight * 0.42), left: '30%', width: 7, height: 11, borderRadius: 8, backgroundColor: '#FFFFFF', opacity: glintOpacity, transform: [{ rotate: '20deg' }] }} />
      <Text style={{ color: '#FFF0B5', fontSize: 15, fontWeight: '900', marginTop: 0, textShadowColor: '#8B4A1C', textShadowOffset: { width: 0, height: 2 }, textShadowRadius: 3 }}>{fruit.multiplier}×</Text>
      {Number(betAmount) > 0 && (
        <View pointerEvents="none" style={{ position: 'absolute', top: 4, right: 5, minWidth: 48, maxWidth: '88%', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10, backgroundColor: '#F5D27D', borderWidth: 1, borderColor: '#FFF0B4', zIndex: 8, elevation: 12 }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#32170B', fontSize: 11, lineHeight: 14, fontWeight: '900', textAlign: 'center' }}>🪙 {Number(betAmount).toLocaleString('en-IN')}</Text>
        </View>
      )}
      <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: 9, right: 9, height: 2, borderRadius: 2, backgroundColor: 'rgba(255,232,170,0.72)' }} />
    </TouchableOpacity>
  );
}

export default function RoyalFruitCrownPanel({ visible, onClose, onOpenWallet, api, walletBalance = 0 }) {
  const { height: screenHeight } = useWindowDimensions();
  const compactScreen = screenHeight < 780;
  const tileHeight = Math.max(56, Math.min(compactScreen ? 68 : 78, Math.floor((screenHeight - 510) / 3)));
  const emojiSize = Math.round(tileHeight * 0.47);
  const [stake, setStake] = useState(100);
  const [roundBet, setRoundBet] = useState(0);
  const [balance, setBalance] = useState(0);
  useEffect(() => { setBalance(Number(walletBalance) || 0); }, [walletBalance]);
  const lastRoundIdRef = useRef(null);
  const [myRoundBets, setMyRoundBets] = useState([]);
  const [winningAmount, setWinningAmount] = useState(null);
  const [timer, setTimer] = useState(37);
  const [timerDeadline, setTimerDeadline] = useState(null);
  const [phase, setPhase] = useState('betting');
  const [roundNumber, setRoundNumber] = useState(0);
  const [recent, setRecent] = useState([]);
  const [winningFruit, setWinningFruit] = useState(null);
  const [roundWinners, setRoundWinners] = useState([]);
  const [todayWins, setTodayWins] = useState(0);
  const [selectedFruit, setSelectedFruit] = useState(null);
  const [highlightedFruitIndex, setHighlightedFruitIndex] = useState(-1);
  const [animationStep, setAnimationStep] = useState(0);
  const [activeSection, setActiveSection] = useState('game');
  const countdownPulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!visible || activeSection !== 'game' || phase !== 'result') {
      countdownPulse.stopAnimation();
      countdownPulse.setValue(0);
      return;
    }
    const pulse = Animated.loop(Animated.sequence([
      Animated.timing(countdownPulse, { toValue: 1, duration: 230, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(countdownPulse, { toValue: 0, duration: 230, easing: Easing.linear, useNativeDriver: true })
    ]));
    pulse.start();
    return () => pulse.stop();
  }, [visible, activeSection, phase, countdownPulse]);
  const countdownGlowOpacity = countdownPulse.interpolate({ inputRange: [0, 1], outputRange: [0.12, 0.92] });
  const countdownTextOpacity = countdownPulse.interpolate({ inputRange: [0, 1], outputRange: [0.62, 1] });
  const countdownScale = countdownPulse.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.08] });
  const [myHistory, setMyHistory] = useState([]);
  const [historyOffset, setHistoryOffset] = useState(0);
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const historyRequestRef = useRef(false);
  const [historyError, setHistoryError] = useState('');
  const [topWinners, setTopWinners] = useState([]);
  const [topWinnersLoading, setTopWinnersLoading] = useState(false);
  const topWinnersRequestRef = useRef(false);
  const [topWinnersError, setTopWinnersError] = useState('');

  useEffect(() => {
    if (!visible || typeof api !== 'function') return;
    let cancelled = false;
    let inFlight = false;
    const syncState = async () => {
      if (inFlight || cancelled) return;
      inFlight = true;
      try {
        const state = await api('/api/games/royal-fruit/state');
        if (cancelled) return;
        const round = state?.round;
        setBalance(Number(state?.balance || 0));
        setTodayWins(Number(state?.today_wins || 0));
        setRoundNumber(Number(state?.daily_round_number || 0));
        const bets = Array.isArray(state?.my_bets) ? state.my_bets.map(bet => ({
          fruitName: FRUITS.find(item => item.name.toLowerCase() === String(bet.fruit || '').toLowerCase())?.name || String(bet.fruit || ''),
          amount: Number(bet.amount || 0)
        })) : [];
        setMyRoundBets(bets);
        setRoundBet(bets.reduce((sum, bet) => sum + bet.amount, 0));
        setRecent((Array.isArray(state?.history) ? state.history : [])
          .map(item => getFruitByName(item.fruit)?.emoji)
          .filter(Boolean).slice(0, 8));
        if (round) {
          if (lastRoundIdRef.current !== round.id) {
            lastRoundIdRef.current = round.id;
            setSelectedFruit(null);
            setWinningAmount(null);
          }
          setRoundNumber(Number(state?.daily_round_number ?? round.number ?? 0));
          const serverPhase = round.phase;
          setPhase(serverPhase === 'betting' ? 'betting' : serverPhase === 'drawing' ? 'result' : 'winner');
          const fruit = getFruitByName(round.winning_fruit);
          setWinningFruit(fruit);
          const deadline = serverPhase === 'betting' ? round.bet_closes_at
            : serverPhase === 'drawing' ? round.animation_ends_at : round.result_ends_at;
          setTimerDeadline(deadline ? new Date(deadline).getTime() : null);
          if (serverPhase === 'result' && fruit) {
            setHighlightedFruitIndex(FRUITS.findIndex(item => item.name === fruit.name));
            setWinningAmount(Number.isFinite(Number(state?.my_winning_amount)) ? Number(state.my_winning_amount) : null);
          } else if (serverPhase === 'betting') {
            setWinningAmount(0);
            setHighlightedFruitIndex(-1);
          }
          setRoundWinners(Array.isArray(state?.leaders) ? state.leaders.map(winner => ({
            userId: winner.user_id,
            name: winner.display_name || 'Player',
            initials: String(winner.display_name || 'P').slice(0, 2).toUpperCase(),
            payout: Number(winner.coins || 0)
          })) : []);
        }
      } catch (error) {
        if (!cancelled) console.log('Royal Fruit Crown sync:', error?.message || error);
      } finally {
        inFlight = false;
      }
    };
    syncState();
    const interval = setInterval(syncState, 1000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [visible, api]);

  useEffect(() => {
    if (!visible || !timerDeadline) return;
    const updateCountdown = () => {
      const next = Math.max(0, Math.ceil((timerDeadline - Date.now()) / 1000));
      setTimer(previous => previous === next ? previous : next);
    };
    updateCountdown();
    const interval = setInterval(updateCountdown, 100);
    return () => clearInterval(interval);
  }, [visible, timerDeadline]);

  useEffect(() => {
    if (!visible || phase !== 'result') return;
    const timeout = setTimeout(() => {
      setHighlightedFruitIndex(index => (index + 1) % FRUITS.length);
    }, 250);
    return () => clearTimeout(timeout);
  }, [visible, phase, highlightedFruitIndex]);

  const loadHistory = async (reset = false) => {
    if (historyRequestRef.current || typeof api !== 'function') return;
    historyRequestRef.current = true;
    setHistoryLoading(true);
    setHistoryError('');
    const offset = reset ? 0 : historyOffset;
    try {
      const result = await api(`/api/games/royal-fruit/history?limit=20&offset=${offset}`);
      const rows = Array.isArray(result?.history) ? result.history : [];
      setMyHistory(previous => reset ? rows : [...previous, ...rows]);
      setHistoryOffset(offset + rows.length);
      setHistoryHasMore(typeof result?.hasMore === 'boolean' ? result.hasMore : rows.length === 20);
    } catch (error) {
      const message = error?.message || 'Please try again.';
      setHistoryError(message);
      Alert.alert('History unavailable', message);
    } finally {
      historyRequestRef.current = false;
      setHistoryLoading(false);
    }
  };

  const loadTopWinners = async () => {
    if (topWinnersRequestRef.current || typeof api !== 'function') return;
    topWinnersRequestRef.current = true;
    setTopWinnersLoading(true);
    setTopWinnersError('');
    try {
      const result = await api('/api/games/royal-fruit/top-winners');
      setTopWinners(Array.isArray(result?.winners) ? result.winners : []);
    } catch (error) {
      const message = error?.message || 'Please try again.';
      setTopWinnersError(message);
      Alert.alert('Top winners unavailable', message);
    } finally {
      topWinnersRequestRef.current = false;
      setTopWinnersLoading(false);
    }
  };

  const formatHistoryDate = value => {
    if (!value) return '';
    const date = new Date(value);
    return `${date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' })} · ${date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })}`;
  };

  useEffect(() => {
    if (!visible) return;
    if (activeSection === 'history') {
      setMyHistory([]);
      setHistoryOffset(0);
      setHistoryHasMore(false);
      if (!historyRequestRef.current) loadHistory(true);
    } else if (activeSection === 'top') {
      loadTopWinners();
    }
  }, [visible, activeSection, api]);

  const placeBet = async (fruit) => {
    if (phase !== 'betting') return;
    const betAmount = stake;
    try {
      const result = await api('/api/games/royal-fruit/bet', {
        method: 'POST',
        body: JSON.stringify({
          fruit: fruit.name.toLowerCase(),
          amount: betAmount,
          requestKey: `royal-fruit-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
        })
      });
      if (!result?.accepted) throw new Error('The server did not confirm this bet.');
      if (Number.isFinite(Number(result?.balance))) setBalance(Number(result.balance));
      setSelectedFruit(fruit.name);
      setRoundBet(value => value + betAmount);
      setMyRoundBets(items => [...items, { fruitName: fruit.name, amount: betAmount }]);
    } catch (error) {
      Alert.alert('Bet not accepted', error?.message || 'Please try again.');
    }
  };

  const money = value => Number(value).toLocaleString('en-IN');
  const fruitBetTotals = myRoundBets.reduce((totals, bet) => {
    const fruitKey = String(bet.fruitName || '').trim().toLowerCase();
    if (fruitKey) totals[fruitKey] = (totals[fruitKey] || 0) + Number(bet.amount || 0);
    return totals;
  }, {});

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <StatusBar barStyle="light-content" backgroundColor="#160B08" />
      <SafeAreaView style={{ flex: 1, backgroundColor: '#080503', overflow: 'hidden', paddingBottom: Platform.OS === 'android' ? 24 : 0 }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#080503' }}>
          <View style={{ position: 'absolute', top: -135, left: -115, width: 330, height: 330, borderRadius: 165, backgroundColor: '#32170D', opacity: 0.72, shadowColor: '#C77A2C', shadowOpacity: 0.9, shadowRadius: 85, shadowOffset: { width: 0, height: 0 }, elevation: 20 }} />
          <View style={{ position: 'absolute', top: 210, right: -165, width: 360, height: 430, borderRadius: 210, backgroundColor: '#241008', opacity: 0.86, shadowColor: '#B66A24', shadowOpacity: 0.75, shadowRadius: 90, shadowOffset: { width: 0, height: 0 }, elevation: 18 }} />
          <View style={{ position: 'absolute', bottom: -170, left: -100, width: 360, height: 360, borderRadius: 180, backgroundColor: '#32180D', opacity: 0.56, shadowColor: '#D69A43', shadowOpacity: 0.7, shadowRadius: 90, shadowOffset: { width: 0, height: 0 }, elevation: 16 }} />
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, backgroundColor: 'rgba(255,218,145,0.18)' }} />
          <View style={{ position: 'absolute', top: '37%', left: 0, right: 0, height: 1, backgroundColor: 'rgba(225,163,81,0.07)' }} />
          <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 2, backgroundColor: 'rgba(255,218,145,0.10)' }} />
        </View>
        <HtmlFruitCrownGame
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          balance={balance}
          todayWins={todayWins}
          roundNumber={roundNumber}
          timer={timer}
          phase={phase}
          selectedFruit={selectedFruit}
          highlightedFruitIndex={highlightedFruitIndex}
          fruitBetTotals={fruitBetTotals}
          stake={stake}
          setStake={setStake}
          recent={recent}
          onBet={name => {
            const fruit = FRUITS.find(item => item.name === name);
            if (fruit) placeBet(fruit);
          }}
          onOpenWallet={onOpenWallet}
          onClose={onClose}
          winningFruit={winningFruit}
          winningAmount={winningAmount}
          roundWinners={roundWinners}
          history={myHistory.map(item => ({ ...item, played_at: formatHistoryDate(item.played_at) }))}
          historyLoading={historyLoading}
          historyError={historyError}
          historyHasMore={historyHasMore}
          onLoadMore={() => loadHistory(false)}
          onReloadHistory={() => loadHistory(true)}
          topWinners={topWinners}
          topWinnersLoading={topWinnersLoading}
          topWinnersError={topWinnersError}
          onRefreshTop={loadTopWinners}
          compactScreen={compactScreen}
        />
      </SafeAreaView>
    </Modal>
  );
}
