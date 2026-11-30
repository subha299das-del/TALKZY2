import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFonts } from 'expo-font';
import {
  Alert, Animated, Easing, Image, ImageBackground, Modal, SafeAreaView, ScrollView, StatusBar, Text,
  TouchableOpacity, View, useWindowDimensions
} from 'react-native';

const GOLD = '#DCC5FF';
const FOODS = [
  { name: 'Chicken', type: 'chicken', emoji: '🍗', multiplier: 45 },
  { name: 'Apple', type: 'apple', emoji: '🍎', multiplier: 5 },
  { name: 'Lemon', type: 'lemon', emoji: '🍋', multiplier: 5 },
  { name: 'Strawberry', type: 'strawberry', emoji: '🍓', multiplier: 5 },
  { name: 'Mango', type: 'mango', emoji: '🥭', multiplier: 5 },
  { name: 'Fish', type: 'fish', emoji: '🐟', multiplier: 10 },
  { name: 'Burger', type: 'burger', emoji: '🍔', multiplier: 15 },
  { name: 'Pizza', displayName: 'Half Pizza', type: 'pizza', emoji: '🍕', multiplier: 25 }
];
const COIN_AMOUNTS = [100, 500, 1000, 5000];

function FoodCabin({ food, size, selected, highlighted, dimmed, amount, onPress }) {
  const innerSize = size - 12;
  const shine = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(shine, { toValue: 1, duration: 1050, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(shine, { toValue: 0, duration: 1050, easing: Easing.inOut(Easing.sin), useNativeDriver: true })
    ]));
    animation.start();
    return () => animation.stop();
  }, [shine]);
  const glowOpacity = shine.interpolate({ inputRange: [0, 1], outputRange: [0.28, 0.95] });
  const glintOpacity = shine.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] });
  const glowScale = shine.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1.16] });
  const ringSize = size - 22;
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.timing(opacity, {
      toValue: dimmed ? 0.22 : 1,
      duration: 220,
      useNativeDriver: true
    }).start();
    return () => opacity.stopAnimation();
  }, [dimmed, opacity]);
  return (
    <Animated.View style={{ position: 'absolute', width: size, height: size, opacity }}>
    <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={{
      width: size, height: size,
      borderRadius: size / 2, aspectRatio: 1,
      alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
      backgroundColor: '#7046A5', borderWidth: 2.5,
      borderColor: highlighted ? '#FFFFFF' : selected ? '#FFFBE0' : '#B18AE0',
      borderWidth: highlighted ? 4 : 2.5,
      shadowColor: '#B98AF5', shadowOpacity: highlighted ? 1 : 0.85, shadowRadius: highlighted ? 22 : 9,
      shadowOffset: { width: 0, height: 5 }, elevation: highlighted ? 24 : 12
    }}>
      <View pointerEvents="none" style={{
        position: 'absolute', width: innerSize, height: innerSize,
        borderRadius: innerSize / 2, backgroundColor: '#A987D2',
        borderWidth: 1.5, borderColor: '#DCCBFA'
      }} />
      <View pointerEvents="none" style={{
        position: 'absolute', width: ringSize, height: ringSize,
        borderRadius: ringSize / 2, borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.62)'
      }} />
      <View pointerEvents="none" style={{
        position: 'absolute', width: innerSize * 0.78, height: innerSize * 0.30,
        top: size * 0.10, borderRadius: innerSize / 2,
        backgroundColor: 'rgba(255,255,255,0.28)'
      }} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: size * 0.15, alignSelf: 'center', width: innerSize * 0.82, height: innerSize * 0.70, borderRadius: innerSize, backgroundColor: 'rgba(190,150,255,0.30)', opacity: glowOpacity, transform: [{ scale: glowScale }], shadowColor: '#FFF0A6', shadowOpacity: 1, shadowRadius: 22, elevation: 16 }} />
      <Text style={{ fontSize: Math.round(size * 0.48), lineHeight: Math.round(size * 0.55), textShadowColor: '#4A2414', textShadowOffset: { width: 0, height: 5 }, textShadowRadius: 8, includeFontPadding: false }}>{food.emoji}</Text>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: size * 0.22, left: '31%', width: 9, height: 22, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.98)', opacity: glintOpacity, transform: [{ rotate: '27deg' }, { scale: glowScale }], shadowColor: '#FFFFFF', shadowOpacity: 1, shadowRadius: 11, elevation: 9 }} />
      <Animated.View pointerEvents="none" style={{ position: 'absolute', top: size * 0.40, left: '29%', width: 6, height: 9, borderRadius: 8, backgroundColor: '#FFFFFF', opacity: glintOpacity }} />
      <Text style={{ color: '#713A35', fontSize: Math.max(10, size * 0.14), fontWeight: '900', marginTop: 1 }}>×{food.multiplier}</Text>
      {amount > 0 && <View pointerEvents="none" style={{ position: 'absolute', top: 3, right: 4, minWidth: 42, maxWidth: '88%', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 9, backgroundColor: '#54205F', borderWidth: 1, borderColor: '#FFE9A5', zIndex: 8, elevation: 12 }}>
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#F4EDFF', fontSize: 9, lineHeight: 12, fontWeight: '900', textAlign: 'center' }}>🪙 {amount.toLocaleString('en-IN')}</Text>
      </View>}
    </TouchableOpacity>
    </Animated.View>
  );
}

function WheelDots({ diameter, count = 72 }) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (Math.PI * 2 * i) / count;
    const radius = diameter / 2;
    const dot = 3.2;
    return <View key={i} pointerEvents="none" style={{
      position: 'absolute', left: radius + Math.cos(angle) * radius - dot / 2,
      top: radius + Math.sin(angle) * radius - dot / 2,
      width: dot, height: dot, borderRadius: dot / 2,
      backgroundColor: i % 2 ? '#DCCBFA' : '#8A61BA',
      opacity: i % 3 ? 0.95 : 0.55
    }} />;
  });
}

function PremiumFruitBasket({ size = 104 }) {
  const fruit = (color, left, top, width, height, highlight = '#FFFFFF') => (
    <View key={left + '-' + top} style={{ position: 'absolute', left, top, width, height, borderRadius: height * 0.48, backgroundColor: color, borderWidth: 1.2, borderColor: 'rgba(255,238,190,0.85)', shadowColor: color, shadowOpacity: 0.9, shadowRadius: 5, elevation: 6 }}>
      <View style={{ position: 'absolute', left: width * 0.2, top: height * 0.12, width: width * 0.22, height: height * 0.48, borderRadius: 99, backgroundColor: highlight, opacity: 0.62, transform: [{ rotate: '18deg' }] }} />      <View style={{ position: 'absolute', right: width * 0.12, bottom: height * 0.16, width: width * 0.16, height: height * 0.12, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.25)' }} />    </View>
  );
  return (
    <View pointerEvents="none" style={{ width: size, height: size * 0.82, alignItems: 'center', justifyContent: 'flex-end' }}>
      <View style={{ position: 'absolute', top: size * 0.02, width: size * 0.60, height: size * 0.40, borderTopWidth: 5, borderColor: '#D7A45A', borderTopLeftRadius: size, borderTopRightRadius: size, opacity: 0.95 }} />
      <View style={{ position: 'absolute', top: size * 0.13, left: size * 0.18, width: size * 0.65, height: size * 0.42, borderRadius: size * 0.42, backgroundColor: '#4A9B47', borderWidth: 1, borderColor: '#A8D66D', transform: [{ rotate: '-8deg' }] }} />
      {fruit('#D51F37', size * 0.25, size * 0.16, size * 0.30, size * 0.34)}
      {fruit('#F7C52F', size * 0.49, size * 0.20, size * 0.28, size * 0.32)}
      {fruit('#F28B24', size * 0.37, size * 0.02, size * 0.31, size * 0.35)}
      {fruit('#A82B67', size * 0.16, size * 0.28, size * 0.18, size * 0.20)}
      {fruit('#7B3C9D', size * 0.66, size * 0.30, size * 0.16, size * 0.18)}
      <View style={{ position: 'absolute', bottom: size * 0.02, width: size * 0.84, height: size * 0.40, borderBottomLeftRadius: size * 0.28, borderBottomRightRadius: size * 0.28, borderTopLeftRadius: size * 0.12, borderTopRightRadius: size * 0.12, backgroundColor: '#A96A2D', borderWidth: 2.5, borderColor: '#F0C47A', overflow: 'hidden', shadowColor: '#F6C56E', shadowOpacity: 0.9, shadowRadius: 8, elevation: 10 }}>
        {Array.from({ length: 7 }, (_, i) => <View key={'weave-h-' + i} style={{ position: 'absolute', left: -4, right: -4, top: 5 + i * size * 0.047, height: 4, borderRadius: 4, backgroundColor: i % 2 ? '#D69A4E' : '#7E471F', borderTopWidth: 1, borderColor: '#F3C77B' }} />)}
        {Array.from({ length: 6 }, (_, i) => <View key={'weave-v-' + i} style={{ position: 'absolute', top: -4, bottom: -4, left: 5 + i * size * 0.14, width: 5, backgroundColor: i % 2 ? '#8A4D22' : '#DCA65D', borderLeftWidth: 1, borderColor: '#F3CB85', transform: [{ rotate: i % 2 ? '5deg' : '-5deg' }] }} />)}
        <View style={{ position: 'absolute', top: 3, left: 8, right: 8, height: 5, borderRadius: 9, backgroundColor: 'rgba(255,238,190,0.55)' }} />
      </View>
      <View style={{ position: 'absolute', bottom: size * 0.37, width: size * 0.90, height: 8, borderRadius: 8, backgroundColor: '#E4B66E', borderWidth: 1.5, borderColor: '#FFE2A6', shadowColor: '#FFE2A6', shadowOpacity: 0.8, shadowRadius: 4, elevation: 6 }} />
    </View>
  );
}

function PremiumWholePizza({ size = 104 }) {
  return (
    <View pointerEvents="none" style={{ width: size, height: size * 0.82, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.90, height: size * 0.76, borderRadius: size, backgroundColor: '#8E3F16', borderWidth: 3, borderColor: '#6B2B12', shadowColor: '#FFB84E', shadowOpacity: 0.95, shadowRadius: 9, shadowOffset: { width: 0, height: 6 }, elevation: 12, transform: [{ rotate: '-8deg' }] }}>
        <View style={{ position: 'absolute', top: 2, left: 2, right: 2, bottom: 5, borderRadius: size, backgroundColor: '#E9A33D', borderWidth: 3, borderColor: '#FFD477' }}>
          <View style={{ position: 'absolute', top: 6, left: 6, right: 6, bottom: 8, borderRadius: size, backgroundColor: '#C94325', borderWidth: 2, borderColor: '#F8D36D' }} />
          <View style={{ position: 'absolute', top: 9, left: 9, right: 9, bottom: 11, borderRadius: size, backgroundColor: '#F5C34F', borderWidth: 1, borderColor: '#DCCBFA' }} />
          {[[0.27,0.23],[0.57,0.19],[0.72,0.47],[0.43,0.58],[0.20,0.57],[0.54,0.42]].map(([x,y],i) => <View key={'pep-' + i} style={{ position: 'absolute', left: size * x, top: size * y, width: size * 0.12, height: size * 0.12, borderRadius: size, backgroundColor: '#B8202D', borderWidth: 2, borderColor: '#F48A63', shadowColor: '#7A171F', shadowOpacity: 0.8, shadowRadius: 3, elevation: 4 }} />)}
          {[[0.40,0.17],[0.68,0.34],[0.31,0.43],[0.57,0.62],[0.18,0.38]].map(([x,y],i) => <View key={'olive-' + i} style={{ position: 'absolute', left: size * x, top: size * y, width: size * 0.065, height: size * 0.065, borderRadius: size, backgroundColor: '#39743B', borderWidth: 1, borderColor: '#A4D56A' }} />)}
          <View style={{ position: 'absolute', top: size * 0.13, left: size * 0.20, width: size * 0.35, height: size * 0.075, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.48)', transform: [{ rotate: '-24deg' }] }} />
          <View style={{ position: 'absolute', top: size * 0.28, right: size * 0.15, width: size * 0.13, height: size * 0.055, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.32)', transform: [{ rotate: '35deg' }] }} />
        </View>
      </View>
      <View style={{ position: 'absolute', bottom: 1, width: size * 0.70, height: 5, borderRadius: 99, backgroundColor: 'rgba(255,211,128,0.65)' }} />
    </View>
  );
}

function resolveLuckyElephantResult(value) {
  if (value === 'Fruit Basket') return {
    name: 'Fruit Basket', special: 'fruit_basket', category: 'VEG',
    description: 'Apple, Lemon, Strawberry and Mango bets win.'
  };
  if (value === 'Chicken Biryani') return {
    name: 'Chicken Biryani', special: 'chicken_biryani', category: 'NON-VEG',
    description: 'Chicken, Fish, Burger and Half Pizza bets win.'
  };
  const food = FOODS.find(item => item.name === value);
  return food ? { ...food, label: food.displayName || food.name } : null;
}


export default function LuckyElephantPanel({ visible, onClose, api }) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [fontsLoaded] = useFonts({ DelicatePenScript: require('./assets/BadScript-Regular.ttf') });
  const [stake, setStake] = useState(100);
  const [bets, setBets] = useState({});
  const [soundOn, setSoundOn] = useState(true);
  const [countdown, setCountdown] = useState(37);
  const [phase, setPhase] = useState('betting');
  const [winningFood, setWinningFood] = useState(null);
  const [winningAmount, setWinningAmount] = useState(0);
  const [roundNumber, setRoundNumber] = useState(1);
  const [drawingIndex, setDrawingIndex] = useState(-1);
  const [activeSection, setActiveSection] = useState('game');
  const [showQuickMenu, setShowQuickMenu] = useState(false);
  const [accountBalance, setAccountBalance] = useState(null);
  const [todayWins, setTodayWins] = useState(null);
  const [recentWinningSymbols, setRecentWinningSymbols] = useState([]);
  const [roundWinners, setRoundWinners] = useState([]);
  const [timerDeadline, setTimerDeadline] = useState(null);
  const [historyRows, setHistoryRows] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [historyHasMore, setHistoryHasMore] = useState(false);
  const [historyOffset, setHistoryOffset] = useState(0);
  const [topWinners, setTopWinners] = useState([]);
  const [topWinnersLoading, setTopWinnersLoading] = useState(false);
  const [topWinnersError, setTopWinnersError] = useState('');

  useEffect(() => {
    if (!visible || typeof api !== 'function') return undefined;
    let cancelled = false;
    let inFlight = false;
    const syncWalletSummary = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const summary = await api('/api/games/lucky-elephant/wallet-summary');
        if (cancelled) return;
        setAccountBalance(Number(summary?.balance || 0));
        setTodayWins(Number(summary?.today_wins || 0));
      } catch (error) {
        if (!cancelled) console.log('Lucky Elephant account totals:', error?.message || error);
      } finally {
        inFlight = false;
      }
    };
    syncWalletSummary();
    const interval = setInterval(syncWalletSummary, 15000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [visible, api]);

  useEffect(() => {
    if (!visible || typeof api !== 'function') return undefined;
    let cancelled = false;
    let inFlight = false;
    const syncGameState = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const state = await api('/api/games/lucky-elephant/state');
        if (cancelled) return;
        setAccountBalance(Number(state?.balance || 0));
        setTodayWins(Number(state?.today_wins || 0));
        const recentSymbols = Array.isArray(state?.recent_winning_symbols) ? state.recent_winning_symbols : [];
        setRecentWinningSymbols(recentSymbols.slice(0, 8).map(resolveLuckyElephantResult).filter(Boolean));
        setRoundWinners(Array.isArray(state?.leaders) ? state.leaders.map(winner => ({
          userId: winner.user_id,
          name: winner.display_name || 'Player',
          talkzyId: winner.talkzy_id || '',
          avatarUrl: winner.avatar_url || null,
          initials: String(winner.display_name || 'P').slice(0, 2).toUpperCase(),
          payout: Number(winner.coins || 0)
        })) : []);
        const round = state?.round;
        if (round) {
          setRoundNumber(Number(state?.daily_round_number ?? round.number ?? 1));
          setPhase(round.phase === 'betting' ? 'betting' : round.phase === 'drawing' ? 'drawing' : 'winner');
          const result = resolveLuckyElephantResult(round.winning_food);
          setWinningFood(result);
          setWinningAmount(Number(state?.my_winning_amount || 0));
          const deadline = round.phase === 'betting' ? round.bet_closes_at
            : round.phase === 'drawing' ? round.animation_ends_at : round.result_ends_at;
          setTimerDeadline(deadline ? new Date(deadline).getTime() : null);
          const nextBets = state?.my_bets && typeof state.my_bets === 'object' ? state.my_bets : {};
          setBets(Object.fromEntries(Object.entries(nextBets).map(([name, amount]) => [name, Number(amount || 0)])));
        }
      } catch (error) {
        if (!cancelled) console.log('Lucky Elephant live state:', error?.message || error);
      } finally {
        inFlight = false;
      }
    };
    syncGameState();
    const interval = setInterval(syncGameState, 1000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [visible, api]);

  useEffect(() => {
    if (!visible || !timerDeadline) return undefined;
    const updateCountdown = () => setCountdown(Math.max(0, Math.ceil((timerDeadline - Date.now()) / 1000)));
    updateCountdown();
    const interval = setInterval(updateCountdown, 100);
    return () => clearInterval(interval);
  }, [visible, timerDeadline]);

  useEffect(() => {
    if (!visible) {
      setCountdown(37);
      setPhase('betting');
      setWinningFood(null);
      setWinningAmount(0);
      setRoundNumber(1);
      setBets({});
      setTimerDeadline(null);
    }
  }, [visible]);

  useEffect(() => {
    if (phase !== 'drawing') {
      setDrawingIndex(-1);
      return undefined;
    }
    let index = 0;
    setDrawingIndex(0);
    const animation = setInterval(() => {
      index = (index + 1) % FOODS.length;
      setDrawingIndex(index);
    }, 250);
    return () => clearInterval(animation);
  }, [phase]);

  // Match the original full-width Lucky Elephant wheel shown in the approved screenshot.
  // Use the available screen width as the diameter; do not shrink it based on screen height.
  const wheelSize = Math.max(160, Math.min(screenWidth - 16, 700));
  const cabinSize = Math.max(44, Math.min(110, wheelSize * 0.235));
  const centerSize = wheelSize * 0.34;
  const wheelCenter = wheelSize / 2;
  const orbit = wheelSize * 0.35;
  const total = Object.values(bets).reduce((sum, value) => sum + value, 0);
  const selectedCount = Object.values(bets).filter(value => value > 0).length;
  const positions = useMemo(() => FOODS.map((food, index) => {
    const angle = (Math.PI * 2 * index / FOODS.length) - Math.PI / 2;
    return { left: wheelCenter + Math.cos(angle) * orbit - cabinSize / 2, top: wheelCenter + Math.sin(angle) * orbit - cabinSize / 2 };
  }), [wheelCenter, orbit, cabinSize]);

  useEffect(() => {
    if (!visible || activeSection !== 'history' || typeof api !== 'function') return undefined;
    let cancelled = false;
    const loadHistory = async () => {
      setHistoryLoading(true);
      setHistoryError('');
      try {
        const result = await api('/api/games/lucky-elephant/history?limit=20&offset=0');
        if (cancelled) return;
        const rows = Array.isArray(result?.history) ? result.history : [];
        setHistoryRows(rows);
        setHistoryHasMore(Boolean(result?.hasMore));
        setHistoryOffset(rows.length);
      } catch (error) {
        if (!cancelled) setHistoryError(error?.message || 'Could not load game history.');
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    };
    loadHistory();
    return () => { cancelled = true; };
  }, [visible, activeSection, api]);

  const loadMoreHistory = async () => {
    if (historyLoading || !historyHasMore || typeof api !== 'function') return;
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const result = await api('/api/games/lucky-elephant/history?limit=20&offset=' + historyOffset);
      const rows = Array.isArray(result?.history) ? result.history : [];
      setHistoryRows(current => [...current, ...rows]);
      setHistoryOffset(current => current + rows.length);
      setHistoryHasMore(Boolean(result?.hasMore));
    } catch (error) {
      setHistoryError(error?.message || 'Could not load more history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadTopWinners = async () => {
    if (topWinnersLoading || typeof api !== 'function') return;
    setTopWinnersLoading(true);
    setTopWinnersError('');
    try {
      const result = await api('/api/games/lucky-elephant/top-winners');
      setTopWinners(Array.isArray(result?.winners) ? result.winners : []);
    } catch (error) {
      setTopWinnersError(error?.message || 'Could not load today’s winners.');
    } finally {
      setTopWinnersLoading(false);
    }
  };

  useEffect(() => {
    if (visible && activeSection === 'top') loadTopWinners();
  }, [visible, activeSection, api]);

  const addBet = async name => {
    if (phase !== 'betting' || typeof api !== 'function') return;
    const selectedStake = stake;
    try {
      const result = await api('/api/games/lucky-elephant/bet', {
        method: 'POST',
        body: JSON.stringify({
          food: name,
          amount: selectedStake,
          requestKey: 'lucky-elephant-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12)
        })
      });
      if (!result?.accepted) throw new Error('The server did not confirm this bet.');
      setAccountBalance(Number(result.balance || 0));
      setBets(current => ({ ...current, [name]: Number(current[name] || 0) + selectedStake }));
      try {
        const state = await api('/api/games/lucky-elephant/state');
        setAccountBalance(Number(state?.balance ?? result.balance ?? 0));
        setTodayWins(Number(state?.today_wins || 0));
        if (state?.my_bets && typeof state.my_bets === 'object') {
          setBets(Object.fromEntries(Object.entries(state.my_bets).map(([food, amount]) => [food, Number(amount || 0)])));
        }
      } catch (syncError) {
        console.log('Lucky Elephant bet accepted; state refresh pending:', syncError?.message || syncError);
      }    } catch (error) {
      Alert.alert('Bet not accepted', error?.message || 'Please try again.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <StatusBar barStyle="light-content" backgroundColor="#170D2B" />
      <ImageBackground source={require('./assets/greedy elephant background.jpg')} resizeMode="cover" style={{ flex: 1 }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent' }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '58%', backgroundColor: 'rgba(165,130,210,0.12)', borderBottomLeftRadius: 90, borderBottomRightRadius: 90 }} />
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 12, right: 12, height: 3, borderRadius: 3, backgroundColor: 'rgba(220,200,255,0.24)' }} />
        <ScrollView scrollEnabled={activeSection !== 'game'} showsVerticalScrollIndicator={false} bounces={activeSection !== 'game'} contentContainerStyle={{ paddingBottom: 0, backgroundColor: 'transparent', flexGrow: activeSection === 'game' ? 1 : 0 }}>
          <View style={{ minHeight: 132, paddingHorizontal: 18, paddingTop: 7, alignItems: 'center', backgroundColor: 'rgba(39, 23, 65, 0.76)' }}>
            <View style={{ position: 'absolute', top: 18, left: 14, minWidth: 48, height: 34, paddingHorizontal: 10, borderRadius: 18, backgroundColor: '#17452F', borderWidth: 1, borderColor: '#69D69A', alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
              <Text style={{ color: '#B9FFD4', fontSize: 10, fontWeight: '900', letterSpacing: 1 }}>LIVE</Text>
            </View>
            <View style={{ position: 'absolute', top: 18, right: 14, zIndex: 20, alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', gap: 7 }}>
                <TouchableOpacity onPress={() => setSoundOn(value => !value)} style={{ width: 42, height: 42, borderRadius: 24, backgroundColor: '#3A255A', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#E2D1FF', fontSize: 19 }}>{soundOn ? '◖))' : '×'}</Text>
                </TouchableOpacity>
                {activeSection === 'game' ? (
                  <TouchableOpacity onPress={() => setShowQuickMenu(value => !value)} style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: '#4A285B', borderWidth: 1.3, borderColor: '#DCC5FF', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#FFE29A', fontSize: 22, fontWeight: '900' }}>⋮</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity onPress={() => { setActiveSection('game'); setShowQuickMenu(false); }} style={{ minWidth: 58, height: 42, paddingHorizontal: 10, borderRadius: 14, backgroundColor: '#4A285B', borderWidth: 1.3, borderColor: '#DCC5FF', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#FFE29A', fontSize: 11, fontWeight: '900' }}>GAME</Text>
                  </TouchableOpacity>
                )}
              </View>
              {showQuickMenu && activeSection === 'game' && (
                <View style={{ marginTop: 7, width: 142, padding: 5, borderRadius: 13, backgroundColor: '#241437', borderWidth: 1.4, borderColor: '#DCC5FF', shadowColor: '#000000', shadowOpacity: 0.4, shadowRadius: 9, elevation: 18 }}>
                  {[
                    { key: 'rules', label: 'RULES', icon: '📜' },
                    { key: 'history', label: 'HISTORY', icon: '🕘' },
                    { key: 'top', label: 'TOP WINNER', icon: '🏆' }
                  ].map(item => (
                    <TouchableOpacity key={item.key} onPress={() => { setActiveSection(item.key); setShowQuickMenu(false); }} style={{ minHeight: 40, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 9 }}>
                      <Text style={{ fontSize: 16 }}>{item.icon}</Text>
                      <Text style={{ color: '#F0E5FF', fontSize: 11, fontWeight: '900', letterSpacing: 0.5 }}>{item.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
            <View style={{ alignItems: 'center', marginTop: 17, paddingHorizontal: 58 }}>
              <Text style={{ color: GOLD, fontFamily: fontsLoaded ? 'DelicatePenScript' : 'serif', fontSize: Math.min(48, screenWidth * 0.115), fontWeight: '400', lineHeight: Math.min(58, screenWidth * 0.135), letterSpacing: 0.2, textShadowColor: '#6E4A9B', textShadowRadius: 9, textShadowOffset: { width: 0, height: 2 } }}>Talkzy</Text>
              <Text style={{ color: '#F5D38B', fontFamily: 'serif', fontSize: 20, fontWeight: '900', letterSpacing: 0.15, marginTop: -1, textShadowColor: '#8A5A20', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 5 }}>𝐋𝐔𝐂𝐊𝐘 𝐄𝐋𝐄𝐏𝐇𝐀𝐍𝐓</Text>
              <Text style={{ color: '#E2D1FF', fontSize: 11, fontWeight: '900', letterSpacing: 1.4, marginTop: 5 }}>ROUND {roundNumber}</Text>
            </View>
          </View>



          {activeSection === 'game' && (
          <>
          <View style={{ marginHorizontal: 12, marginTop: 6, marginBottom: 3, flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1, height: 44, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 11, borderWidth: 1.2, borderColor: '#8E6AB8', backgroundColor: '#2B1A49', borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.38)', shadowColor: '#B98AF5', shadowOpacity: 0.18, shadowRadius: 7, elevation: 4, justifyContent: 'center', alignItems: 'center' }}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={{ color: '#E2D1FF', fontSize: 18, fontWeight: '900', fontVariant: ['tabular-nums'], textAlign: 'center', includeFontPadding: false }}>{accountBalance === null ? '—' : accountBalance.toLocaleString('en-IN')}</Text>
            </View>
            <View style={{ flex: 1, height: 44, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 11, borderWidth: 1.2, borderColor: '#8E6AB8', backgroundColor: '#2B1A49', borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.38)', shadowColor: '#B98AF5', shadowOpacity: 0.18, shadowRadius: 7, elevation: 4, justifyContent: 'center', alignItems: 'center' }}>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={{ color: '#E2D1FF', fontSize: 18, fontWeight: '900', fontVariant: ['tabular-nums'], textAlign: 'center', includeFontPadding: false }}>{todayWins === null ? '—' : todayWins.toLocaleString('en-IN')}</Text>
            </View>
          </View>

          <View style={{ alignItems: 'center', marginTop: -3 }}>
            <View style={{ width: wheelSize, height: wheelSize, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ position: 'absolute', width: wheelSize * 0.99, height: wheelSize * 0.99, borderRadius: wheelSize, backgroundColor: '#F2DDF4', borderWidth: 3, borderColor: '#B99BE8', shadowColor: '#F3CE69', shadowOpacity: 0.9, shadowRadius: 18, elevation: 15 }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.94, height: wheelSize * 0.94, borderRadius: wheelSize, borderWidth: 2, borderColor: '#DCCBFA' }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.88, height: wheelSize * 0.88, borderRadius: wheelSize, borderWidth: 5, borderColor: '#9C78CB' }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.79, height: wheelSize * 0.79, borderRadius: wheelSize, borderWidth: 8, borderColor: '#7046A5', backgroundColor: '#382455' }} />
              <View style={{ position: 'absolute', width: wheelSize * 0.70, height: wheelSize * 0.70, borderRadius: wheelSize, borderWidth: 2, borderColor: 'rgba(255,220,137,0.30)' }} />
              <WheelDots diameter={wheelSize * 0.91} />
              {FOODS.map((food, index) => <View key={'cabin-'+food.name} style={{ position: 'absolute', left: positions[index].left, top: positions[index].top }}>
                <FoodCabin food={food} size={cabinSize} selected={(bets[food.name] || 0) > 0} highlighted={phase === 'drawing' && drawingIndex === index} dimmed={phase === 'drawing' && drawingIndex !== index} amount={bets[food.name] || 0} onPress={() => addBet(food.name)} />
              </View>)}
              <View style={{ width: centerSize, height: centerSize, borderRadius: centerSize / 2, backgroundColor: '#382455', borderWidth: 7, borderColor: '#B99BE8', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD978', shadowOpacity: 0.8, shadowRadius: 15, elevation: 14 }}>
                <View style={{ position: 'absolute', width: centerSize - 16, height: centerSize - 16, borderRadius: centerSize, borderWidth: 2, borderColor: '#A987D2' }} />
                <Image source={require('./assets/baby elephant face.png')} resizeMode="contain" style={{ width: centerSize * 0.66, height: centerSize * 0.59 }} />
                <View style={{ marginTop: 1, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12, backgroundColor: '#5A367F', borderWidth: 1.5, borderColor: '#E7BD61', minWidth: centerSize * 0.58, alignItems: 'center', shadowColor: '#FFD978', shadowOpacity: 0.55, shadowRadius: 6, elevation: 5 }}>
                  <Text style={{ color: '#170D2B', fontSize: 9, fontWeight: '900', letterSpacing: 1 }}>{phase === 'betting' ? 'BET TIME' : phase === 'drawing' ? 'DRAWING' : 'RESULT'}</Text>
                  <Text style={{ color: '#FFFFFF', fontSize: Math.max(17, centerSize * 0.17), fontWeight: '900', fontVariant: ['tabular-nums'], letterSpacing: 1 }}>{'00:' + String(countdown).padStart(2, '0')}</Text>
                </View>
              </View>
            </View>
          </View>

          <View style={{ marginHorizontal: 12, marginTop: 3, marginBottom: 2, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ width: 96, height: 96, borderRadius: 13, borderWidth: 1.5, borderColor: '#D6B36B', backgroundColor: '#2B1A49', alignItems: 'center', justifyContent: 'center', padding: 5, shadowColor: '#B98AF5', shadowOpacity: 0.22, shadowRadius: 6, elevation: 4 }}>
              <Image source={require('./assets/fruit_basket-removebg-preview.png')} resizeMode="contain" style={{ width: 72, height: 62 }} />
              <Text numberOfLines={1} style={{ color: '#F4D58A', fontSize: 10, fontWeight: '900', letterSpacing: 0.5, marginTop: 1 }}>FRUIT BASKET</Text>
            </View>
            <View style={{ width: 96, height: 96, borderRadius: 13, borderWidth: 1.5, borderColor: '#D6B36B', backgroundColor: '#2B1A49', alignItems: 'center', justifyContent: 'center', padding: 5, shadowColor: '#B98AF5', shadowOpacity: 0.22, shadowRadius: 6, elevation: 4 }}>
              <Image source={require('./assets/chicken-biryani-isoalated-on-transparent-background-png-removebg-preview.png')} resizeMode="contain" style={{ width: 72, height: 62 }} />
              <Text numberOfLines={1} style={{ color: '#F4D58A', fontSize: 10, fontWeight: '900', letterSpacing: 0.5, marginTop: 1 }}>CHICKEN BIRYANI</Text>
            </View>
          </View>

          <View style={{ marginHorizontal: 10, marginTop: 2, paddingHorizontal: 5, paddingVertical: 4, borderRadius: 12, borderWidth: 1.5, borderColor: '#A987D2', backgroundColor: '#2B1A49', borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.42)', shadowColor: '#B98AF5', shadowOpacity: 0.18, shadowRadius: 6, elevation: 4, opacity: phase === 'betting' ? 1 : 0.72 }}>
            <View style={{ flexDirection: 'row', gap: 5 }}>
              {COIN_AMOUNTS.map(value => <TouchableOpacity key={value} disabled={phase !== 'betting'} onPress={() => setStake(value)} style={{ flex: 1, height: 32, borderRadius: 9, borderWidth: stake === value ? 2 : 1, borderColor: stake === value ? '#E7D4FF' : '#A987D2', backgroundColor: stake === value ? '#956BCB' : '#4A285B', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: stake === value ? '#F4EBFF' : '#F4EDFF', fontSize: 15, fontWeight: '900' }}>{value >= 1000 ? (value / 1000) + 'K' : value}</Text>
              </TouchableOpacity>)}
            </View>
          </View>

          <View style={{ marginHorizontal: 12, marginTop: 'auto', marginBottom: 0, padding: 8, borderRadius: 18, borderWidth: 1.5, borderColor: '#8E6AB8', backgroundColor: '#2B1A49', borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.38)', shadowColor: '#B98AF5', shadowOpacity: 0.22, shadowRadius: 10, elevation: 5 }}>
            <Text style={{ color: '#E2D1FF', fontSize: 10, fontWeight: '900', letterSpacing: 1.1, marginBottom: 3 }}>RECENT WINNING SYMBOLS</Text>
            <View style={{ minHeight: 42, flexDirection: 'row', flexWrap: 'nowrap', alignItems: 'center', justifyContent: 'space-between', gap: 0 }}>
              {recentWinningSymbols.slice(0, 8).map((food, index) => (
                <View key={food.name + '-' + index} style={{ flex: 1, minWidth: 0, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                  {food.special === 'fruit_basket' ? (
                    <Image source={require('./assets/fruit_basket-removebg-preview.png')} resizeMode="contain" style={{ width: 36, height: 36 }} />
                  ) : food.special === 'chicken_biryani' ? (
                    <Image source={require('./assets/chicken-biryani-isoalated-on-transparent-background-png-removebg-preview.png')} resizeMode="contain" style={{ width: 36, height: 36 }} />
                  ) : (
                    <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 27, lineHeight: 36, includeFontPadding: false }}>{food.emoji}</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          </View>
          </>
          )}

          {activeSection === 'rules' && (
            <View style={{ marginHorizontal: 12, marginTop: 12, marginBottom: 18, padding: 14, borderRadius: 18, borderWidth: 1.5, borderColor: '#8E6AB8', backgroundColor: '#2B1A49', borderTopWidth: 1.5, borderTopColor: 'rgba(255,255,255,0.38)', shadowColor: '#B98AF5', shadowOpacity: 0.22, shadowRadius: 10, elevation: 5 }}>
              <Text style={{ color: '#E2D1FF', fontSize: 17, fontWeight: '900', marginBottom: 12 }}>LUCKY ELEPHANT RULES</Text>
              {[
                'Each round has 37 seconds for betting, followed by a 10-second drawing animation and a 5-second result display.',
                'The round number and daily winnings reset at midnight India Standard Time (IST).',
                'The eight food symbols are the only bettable choices. Fruit Basket and Chicken Biryani are occasional Founder-triggered special results, never betting tiles.',
                'A Fruit Basket special result pays accepted bets on Apple, Lemon, Strawberry and Mango; a Chicken Biryani special result pays accepted bets on Chicken, Fish, Burger and Half Pizza.',
                'The same winning result appears in the result popup and the recent winning symbols section. When no special result is triggered, one of the eight food symbols is selected randomly.',
                'Choose a coin amount, then tap any food symbol to place a bet.',
                'You can bet on multiple symbols and add repeated bets to the same symbol.',
                'The amount shown on a food cabin is the total of your accepted bets on that symbol.',
                'Rounds and winner selection are shared across all users. Your stake is deducted from your main TALKZY wallet immediately after the server accepts the bet.',
                'If your selected food wins, your accepted bet amount multiplied by that food’s displayed multiplier is credited automatically to your main TALKZY wallet. Losing bets are not refunded.',
                'All wallet deductions and winning payouts are processed once by the server; duplicate requests cannot charge or pay the same bet twice.'
              ].map((rule, index) => (
                <View key={index} style={{ flexDirection: 'row', marginBottom: 10 }}>
                  <Text style={{ color: '#B99BE8', width: 20, fontWeight: '900' }}>{index + 1}.</Text>
                  <Text style={{ color: '#F0E8FF', flex: 1, fontSize: 13, lineHeight: 19 }}>{rule}</Text>
                </View>
              ))}
              <View style={{ height: 1, backgroundColor: '#8E6AB8', marginVertical: 8 }} />
              <Text style={{ color: '#B99BE8', fontSize: 14, fontWeight: '900', marginBottom: 8 }}>SYMBOL PAYOUT MULTIPLIERS</Text>
              {FOODS.map(food => (
                <View key={food.name} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
                  <Text style={{ color: '#F0E8FF', fontSize: 13, fontWeight: '700' }}>{food.name}</Text>
                  <Text style={{ color: '#E6D8FF', fontSize: 14, fontWeight: '900' }}>{food.multiplier}×</Text>
                </View>
              ))}
            </View>
          )}

          {activeSection === 'history' && (
            <View style={{ marginHorizontal: 12, marginTop: 12, marginBottom: 18 }}>
              <Text style={{ color: '#E2D1FF', fontSize: 16, fontWeight: '900', textAlign: 'center', marginBottom: 10 }}>GAME HISTORY</Text>
              {historyLoading && historyRows.length === 0 ? (
                <Text style={{ color: '#C4B0E2', textAlign: 'center', padding: 24 }}>Loading your history…</Text>
              ) : historyError && historyRows.length === 0 ? (
                <Text style={{ color: '#FFD4C8', textAlign: 'center', padding: 20 }}>{historyError}</Text>
              ) : historyRows.length === 0 ? (
                <View style={{ padding: 20, minHeight: 130, borderRadius: 18, borderWidth: 1.5, borderColor: '#8E6AB8', backgroundColor: '#2B1A49', justifyContent: 'center', alignItems: 'center' }}>
                  <Text style={{ color: '#E2D1FF', fontWeight: '900', fontSize: 15 }}>NO COMPLETED BET ROUNDS YET</Text>
                  <Text style={{ color: '#C4B0E2', textAlign: 'center', marginTop: 8, lineHeight: 19 }}>Your completed Lucky Elephant rounds and bets will appear here.</Text>
                </View>
              ) : historyRows.map((item, index) => (
                <View key={String(item.round_number) + '-' + index} style={{ marginBottom: 10, padding: 13, borderRadius: 16, borderWidth: 1.3, borderColor: '#8E6AB8', backgroundColor: '#2B1A49' }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
                    <Text style={{ color: '#E2D1FF', fontWeight: '900', fontSize: 14 }}>ROUND #{item.round_number}</Text>
                    <Text style={{ color: '#C4B0E2', fontSize: 10 }}>{item.started_at ? new Date(item.started_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }) : ''}</Text>
                  </View>
                  {(Array.isArray(item.bets) ? item.bets : []).map((bet, betIndex) => (
                    <View key={bet.food + '-' + betIndex} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
                      <Text style={{ color: '#F0E8FF', fontSize: 12 }}>{bet.food === 'Pizza' ? 'Half Pizza' : bet.food}</Text>
                      <Text style={{ color: '#E6D8FF', fontSize: 12, fontWeight: '800' }}>{Number(bet.amount || 0).toLocaleString('en-IN')} coins</Text>
                    </View>
                  ))}
                  <View style={{ height: 1, backgroundColor: '#8E6AB8', marginVertical: 7 }} />
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ color: '#C4B0E2', fontSize: 12 }}>Winning result: <Text style={{ color: '#E2D1FF', fontWeight: '900' }}>{item.winning_food === 'Fruit Basket' ? 'Fruit Basket (VEG special)' : item.winning_food === 'Chicken Biryani' ? 'Chicken Biryani (NON-VEG special)' : item.winning_food === 'Pizza' ? 'Half Pizza' : item.winning_food || 'Pending'}</Text></Text>
                    {Number(item.winning_amount || 0) > 0 && <Text style={{ color: '#B8F2C8', fontSize: 12, fontWeight: '900' }}>Won {Number(item.winning_amount).toLocaleString('en-IN')}</Text>}
                  </View>
                </View>
              ))}
              {historyError ? <Text style={{ color: '#FFD4C8', textAlign: 'center', marginVertical: 8 }}>{historyError}</Text> : null}
              {historyHasMore && <TouchableOpacity onPress={loadMoreHistory} disabled={historyLoading} style={{ padding: 13, alignItems: 'center' }}><Text style={{ color: '#E2D1FF', fontWeight: '900' }}>{historyLoading ? 'Loading…' : 'LOAD MORE'}</Text></TouchableOpacity>}
            </View>
          )}

          {activeSection === 'top' && (
            <View style={{ marginHorizontal: 12, marginTop: 12, marginBottom: 18, gap: 10 }}>
              <Text style={{ color: '#E2D1FF', fontSize: 17, fontWeight: '900', textAlign: 'center', marginBottom: 3 }}>TODAY’S TOP WINNERS</Text>
              <Text style={{ color: '#C4B0E2', fontSize: 10, textAlign: 'center', marginBottom: 5 }}>DAILY RANKING · RESETS AT 00:00 IST</Text>
              {topWinners.map((winner, index) => (
                <View key={winner.user_id || index} style={{ flexDirection: 'row', alignItems: 'center', borderWidth: 1.2, borderColor: index === 0 ? '#C5A7F2' : '#8E6AB8', borderRadius: 15, backgroundColor: '#2B1A49', padding: 10 }}>
                  <Text style={{ color: '#C5A7F2', width: 27, fontSize: 16, fontWeight: '900' }}>{winner.rank || index + 1}</Text>
                  {winner.avatar_url ? (
                    <Image source={{ uri: winner.avatar_url }} style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#65452D' }} />
                  ) : (
                    <View style={{ width: 43, height: 43, borderRadius: 22, backgroundColor: '#70518F', alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: '#321B13', fontWeight: '900' }}>{String(winner.display_name || 'P').slice(0, 2).toUpperCase()}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text numberOfLines={1} style={{ color: '#F0E8FF', fontSize: 13, fontWeight: '900' }}>{winner.display_name || 'Player'}</Text>
                    <Text style={{ color: '#C4B0E2', fontSize: 10 }}>ID: {winner.talkzy_id || '—'}</Text>
                  </View>
                  <Text style={{ color: '#E6D8FF', fontSize: 12, fontWeight: '900' }}>{Number(winner.coins || 0).toLocaleString('en-IN')} coins</Text>
                </View>
              ))}
              {topWinnersError ? <Text style={{ color: '#FFD4C8', textAlign: 'center', padding: 8 }}>{topWinnersError}</Text> : null}
              {topWinners.length === 0 && !topWinnersLoading && !topWinnersError ? <Text style={{ color: '#C4B0E2', textAlign: 'center', paddingVertical: 28 }}>No winners yet today</Text> : null}
              {topWinnersLoading ? <Text style={{ color: '#C4B0E2', textAlign: 'center', padding: 12 }}>Loading…</Text> : null}
              <TouchableOpacity onPress={loadTopWinners} disabled={topWinnersLoading} style={{ alignSelf: 'center', borderWidth: 1, borderColor: '#8E6AB8', borderRadius: 12, paddingHorizontal: 22, paddingVertical: 10, marginTop: 4 }}>
                <Text style={{ color: '#E6D8FF', fontWeight: '900', fontSize: 12 }}>{topWinnersLoading ? 'LOADING…' : 'REFRESH'}</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
        {activeSection === 'game' && phase === 'winner' && winningFood && (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(23,13,43,0.90)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 18 }}>
            <View style={{ width: '90%', maxWidth: 460, borderRadius: 22, borderWidth: 2, borderColor: '#B99BE8', backgroundColor: '#24133F', paddingHorizontal: 12, paddingTop: 14, paddingBottom: 14, shadowColor: '#B98AF5', shadowOpacity: 1, shadowRadius: 30, shadowOffset: { width: 0, height: 0 }, elevation: 26, overflow: 'hidden' }}>
              <View pointerEvents="none" style={{ position: 'absolute', top: 2, left: 8, right: 8, height: 32, borderTopLeftRadius: 18, borderTopRightRadius: 18, backgroundColor: 'rgba(220,200,255,0.10)' }} />
              <Text style={{ color: '#E2D1FF', fontSize: 11, letterSpacing: 2, textAlign: 'center', marginBottom: 12 }}>ROUND RESULT</Text>
              <Text adjustsFontSizeToFit numberOfLines={1} style={{ color: '#F0E5FF', fontFamily: 'serif', fontWeight: '900', fontSize: 23, textAlign: 'center', marginBottom: 10 }}>{winningFood.special ? '✨ SPECIAL RESULT' : '👑 WINNING FOOD'}</Text>
              <View style={{ alignItems: 'center', justifyContent: 'center', marginBottom: 7 }}>
                <View style={{ width: 100, height: 88, alignItems: 'center', justifyContent: 'center' }}>
                  {winningFood.special === 'fruit_basket' ? (
                    <Image source={require('./assets/fruit_basket-removebg-preview.png')} resizeMode="contain" style={{ width: 96, height: 80 }} />
                  ) : winningFood.special === 'chicken_biryani' ? (
                    <Image source={require('./assets/chicken-biryani-isoalated-on-transparent-background-png-removebg-preview.png')} resizeMode="contain" style={{ width: 96, height: 78 }} />
                  ) : (
                    <Text style={{ fontSize: 68, lineHeight: 78, textShadowColor: '#4A2414', textShadowOffset: { width: 0, height: 5 }, textShadowRadius: 8, includeFontPadding: false }}>{winningFood.emoji}</Text>
                  )}
                </View>
              </View>
              <Text style={{ color: '#F0E5FF', fontSize: 14, fontWeight: '800', textAlign: 'center', marginBottom: 6 }}>
                {winningFood.special ? winningFood.name + ' — ' + winningFood.category + ' wins' : (winningFood.label || winningFood.name) + ' wins at ' + winningFood.multiplier + '×'}
              </Text>
              {winningFood.special ? (
                <Text style={{ color: '#E6D9F8', fontSize: 11, textAlign: 'center', marginBottom: 8 }}>{winningFood.description}</Text>
              ) : null}
              {winningAmount > 0 ? (
                <Text style={{ color: '#E6D9F8', fontSize: 14, textAlign: 'center', marginBottom: 12 }}>Your winning amount: {winningAmount.toLocaleString('en-IN')} coins</Text>
              ) : (
                <Text style={{ color: '#E6D9F8', fontSize: 14, fontWeight: '800', textAlign: 'center', marginTop: 6, marginBottom: 12 }}>YOU DID NOT WIN THIS ROUND</Text>
              )}
              {roundWinners.length > 0 ? (
                <>
                  <Text style={{ color: '#E2D1FF', fontSize: 11, letterSpacing: 1.5, textAlign: 'center', marginBottom: 9 }}>TOP 3 WINNERS THIS ROUND</Text>
                  <View style={{ flexDirection: 'row', gap: 5, marginBottom: 12 }}>
                    {roundWinners.slice(0, 3).map((winner, index) => (
                      <View key={winner.userId || index} style={{ flex: 1, minWidth: 0, borderWidth: 1, borderColor: '#8E6AB8', borderRadius: 10, backgroundColor: '#392653', alignItems: 'center', paddingVertical: 7, paddingHorizontal: 2 }}>
                        {winner.avatarUrl ? (
                          <Image source={{ uri: winner.avatarUrl }} style={{ width: 43, height: 43, borderRadius: 22, borderWidth: 2, borderColor: '#B99BE8', backgroundColor: '#70518F', marginBottom: 7 }} />
                        ) : (
                          <View style={{ width: 43, height: 43, borderRadius: 22, borderWidth: 2, borderColor: '#B99BE8', backgroundColor: '#70518F', alignItems: 'center', justifyContent: 'center', marginBottom: 7 }}>
                            <Text style={{ color: '#F0E5FF', fontSize: 16, fontWeight: '900' }}>{winner.initials || '—'}</Text>
                          </View>
                        )}
                        <Text numberOfLines={1} style={{ color: '#E6D9F8', fontSize: 10, marginBottom: 3 }}>{winner.name}</Text>
                        <Text style={{ color: '#E2D1FF', fontSize: 10, fontWeight: '900' }}>🪙 {winner.payout.toLocaleString('en-IN')}</Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : (
                <Text style={{ color: '#E6D9F8', fontSize: 17, fontWeight: '800', textAlign: 'center', marginTop: 10, marginBottom: 20 }}>NO ONE WINS IN THIS ROUND</Text>
              )}
              <Text style={{ color: '#E2D1FF', fontSize: 11, textAlign: 'center' }}>Next round starts automatically in {countdown} seconds</Text>
            </View>
          </View>
        )}
      </SafeAreaView>
      </ImageBackground>
    </Modal>
  );
}