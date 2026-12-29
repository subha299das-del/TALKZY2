import React, { useEffect, useMemo, useRef, useState } from 'react';
const JUNGLE_ANIMAL_IMAGES = {
  Lion: require('./assets/lion.png'),
  Rabbit: require('./assets/rabbit.png'),
  Monkey: require('./assets/monkey.png'),
  Tiger: require('./assets/tiger.png'),
  Sheep: require('./assets/sheep.png'),
  Bear: require('./assets/bear.png'),
  Wolf: require('./assets/wolf.png'),
  Horse: require('./assets/horse.png')
};
const JUNGLE_ANIMAL_ASSET_URIS = Object.fromEntries(Object.entries(JUNGLE_ANIMAL_IMAGES).map(([name, asset]) => [name, Image.resolveAssetSource(asset).uri]));
const JUNGLE_CENTER_IMAGE_URI = Image.resolveAssetSource(require('./assets/jungle kingdom.png')).uri;
import { useFonts } from 'expo-font';
import HtmlCasinoTitle from './HtmlCasinoTitle';
import HtmlJungleKingdomControls from './HtmlJungleKingdomControls';
import HtmlJungleKingdomWheel from './HtmlJungleKingdomWheel';
import HtmlJungleKingdomInfo from './HtmlJungleKingdomInfo';
import {
  Alert, Animated, Easing, Image, ImageBackground, Modal, SafeAreaView, ScrollView, StatusBar, Text,
  TouchableOpacity, View, useWindowDimensions, Platform
} from 'react-native';

const GOLD = '#7CFC00';
const ANIMALS = [
  { name: 'Lion', type: 'lion', emoji: '🦁', multiplier: 45, side: 'left', category: 'NON-VEG' },
  { name: 'Rabbit', type: 'rabbit', emoji: '🐰', multiplier: 5, side: 'right', category: 'VEG' },
  { name: 'Monkey', type: 'monkey', emoji: '🐵', multiplier: 5, side: 'right', category: 'VEG' },
  { name: 'Tiger', type: 'tiger', emoji: '🐯', multiplier: 25, side: 'left', category: 'NON-VEG' },
  { name: 'Sheep', type: 'sheep', emoji: '🐑', multiplier: 5, side: 'right', category: 'VEG' },
  { name: 'Bear', type: 'bear', emoji: '🐻', multiplier: 15, side: 'left', category: 'NON-VEG' },
  { name: 'Wolf', type: 'wolf', emoji: '🐺', multiplier: 10, side: 'left', category: 'NON-VEG' },
  { name: 'Horse', type: 'horse', emoji: '🐴', multiplier: 5, side: 'right', category: 'VEG' }
];
const COIN_AMOUNTS = [100, 500, 1000, 5000];

function AnimalArtwork({ animalName, size }) {
  const [imageFailed, setImageFailed] = useState(false);
  const source = JUNGLE_ANIMAL_IMAGES[animalName];
  if (!source || imageFailed) {
    return (
      <View pointerEvents="none" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: size * 0.58, height: size * 0.58, borderRadius: size, backgroundColor: '#174F22', borderWidth: 2, borderColor: '#B8FF70', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#E6FFD2', fontSize: size * 0.34, fontWeight: '900' }}>?</Text>
        </View>
      </View>
    );
  }
  return (
    <View pointerEvents="none" style={{ width: size, height: size, overflow: 'visible', alignItems: 'center', justifyContent: 'center' }}>
      <Image
        source={source}
        resizeMode="contain"
        onError={() => setImageFailed(true)}
        style={{ width: size, height: size }}
      />
    </View>
  );
}

function AnimalWheelArtwork({ animalName, position, cabinSize, dimmed }) {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.timing(opacity, { toValue: dimmed ? 0.22 : 1, duration: 280, useNativeDriver: true }).start();
    return () => opacity.stopAnimation();
  }, [dimmed, opacity]);
  return (
    <Animated.View pointerEvents="none" style={{
      position: 'absolute', left: position.left + cabinSize * 0.09,
      top: position.top + cabinSize * 0.015, width: cabinSize * 0.82,
      height: cabinSize * 0.82, zIndex: 20, opacity,
      alignItems: 'center', justifyContent: 'center'
    }}>
      <Image source={JUNGLE_ANIMAL_IMAGES[animalName]} resizeMode="contain"
        style={{ width: '100%', height: '100%' }} />
    </Animated.View>
  );
}

function FloatingJungleEmblem({ size }) {
  const float = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(float, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      Animated.timing(float, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.ease), useNativeDriver: true })
    ]));
    animation.start();
    return () => animation.stop();
  }, [float]);
  return (
    <Animated.View pointerEvents="none" style={{
      width: '100%', height: '100%',
      transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) },
        { scale: float.interpolate({ inputRange: [0, 1], outputRange: [1, 1.015] }) }]
    }}>
      <Image source={require('./assets/jungle kingdom.png')} resizeMode="contain"
        style={{ width: '100%', height: '100%' }} />
    </Animated.View>
  );
}

function SpecialFoodArtwork({ type, size = 82 }) {
  const isSalad = type === 'salad';
  return (
    <View pointerEvents="none" style={{ width: size, height: size * 0.82, alignItems: 'center', justifyContent: 'center' }}>
      {isSalad ? (
        <>
          <View style={{ position: 'absolute', bottom: size * 0.08, width: size * 0.76, height: size * 0.34, borderBottomLeftRadius: size * 0.42, borderBottomRightRadius: size * 0.42, backgroundColor: '#E9F0D1', borderWidth: 3, borderColor: '#B8C98B', shadowColor: '#071B0B', shadowOpacity: 0.35, shadowRadius: 5, elevation: 5 }} />
          {[
            { left: 0.20, top: 0.24, color: '#37B84A', rotate: '-32deg' },
            { left: 0.38, top: 0.12, color: '#80C943', rotate: '12deg' },
            { left: 0.56, top: 0.22, color: '#1E963E', rotate: '32deg' },
            { left: 0.30, top: 0.38, color: '#A5D94E', rotate: '-12deg' },
            { left: 0.51, top: 0.40, color: '#45A83A', rotate: '18deg' }
          ].map((leaf, index) => (
            <View key={index} style={{ position: 'absolute', left: size * leaf.left, top: size * leaf.top, width: size * 0.25, height: size * 0.34, borderRadius: size * 0.22, backgroundColor: leaf.color, borderWidth: 1.5, borderColor: '#D9F69A', transform: [{ rotate: leaf.rotate }], shadowColor: '#174F22', shadowOpacity: 0.4, shadowRadius: 3, elevation: 3 }} />
          ))}
          <View style={{ position: 'absolute', top: size * 0.18, left: size * 0.44, width: size * 0.07, height: size * 0.27, borderRadius: size, backgroundColor: '#F4D75B', transform: [{ rotate: '35deg' }] }} />
        </>
      ) : (
        <>
          <View style={{ position: 'absolute', left: size * 0.16, top: size * 0.20, width: size * 0.58, height: size * 0.50, borderRadius: size * 0.24, backgroundColor: '#A92F22', borderWidth: 3, borderColor: '#F1A15A', transform: [{ rotate: '-12deg' }], shadowColor: '#3A100B', shadowOpacity: 0.5, shadowRadius: 5, elevation: 5 }}>
            <View style={{ position: 'absolute', left: size * 0.10, top: size * 0.09, width: size * 0.36, height: size * 0.27, borderRadius: size, borderWidth: 3, borderColor: '#F6C27D', backgroundColor: '#C94A32' }} />
            <View style={{ position: 'absolute', left: size * 0.20, top: size * 0.16, width: size * 0.12, height: size * 0.09, borderRadius: size, backgroundColor: '#F7D08C' }} />
          </View>
          <View style={{ position: 'absolute', right: size * 0.06, top: size * 0.38, width: size * 0.25, height: size * 0.14, borderRadius: size, backgroundColor: '#F4E7C8', borderWidth: 2, borderColor: '#B9A27B', transform: [{ rotate: '-22deg' }] }} />
          <View style={{ position: 'absolute', right: size * 0.17, top: size * 0.26, width: size * 0.18, height: size * 0.20, borderRadius: size, backgroundColor: '#F4E7C8', borderWidth: 2, borderColor: '#B9A27B' }} />
          <View style={{ position: 'absolute', right: size * 0.00, top: size * 0.42, width: size * 0.18, height: size * 0.20, borderRadius: size, backgroundColor: '#F4E7C8', borderWidth: 2, borderColor: '#B9A27B' }} />
        </>
      )}
    </View>
  );
}

function AnimalCabin({ animal, size, selected, highlighted, dimmed, amount, onPress }) {
  const innerSize = size - 12;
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
    <Animated.View style={{ position: 'absolute', width: size, height: size, overflow: 'visible', opacity, zIndex: 3 }}>
      <TouchableOpacity activeOpacity={0.9} onPress={onPress} style={{
        width: size, height: size, borderRadius: size / 2, aspectRatio: 1,
        alignItems: 'center', justifyContent: 'center', overflow: 'visible'
      }}>
        <View pointerEvents="none" style={{
          position: 'absolute', left: 0, right: 0, top: 0, bottom: 0,
          borderRadius: size / 2, overflow: 'hidden',
          backgroundColor: '#80502B', borderWidth: highlighted ? 4 : 2.5,
          borderColor: highlighted ? '#FFFFFF' : selected ? '#FFFBE0' : '#C18A52',
          shadowColor: '#2B1A0D', shadowOpacity: highlighted ? 0.72 : 0.34,
          shadowRadius: highlighted ? 16 : 5, shadowOffset: { width: 0, height: 4 },
          elevation: highlighted ? 18 : 7
        }}>
          <View style={{
            position: 'absolute', width: innerSize, height: innerSize,
            left: (size - innerSize) / 2, top: (size - innerSize) / 2,
            borderRadius: innerSize / 2, backgroundColor: '#A96A35',
            borderWidth: 1.5, borderColor: '#D2A06B'
          }} />
          <View style={{
            position: 'absolute', width: innerSize * 0.78, height: innerSize * 0.30,
            top: size * 0.10, left: size * 0.11, borderRadius: innerSize / 2,
            backgroundColor: 'rgba(255,226,177,0.13)', transform: [{ rotate: '-18deg' }]
          }} />
          <View style={{ position: 'absolute', top: size * 0.13, left: size * 0.12, width: innerSize * 0.48, height: innerSize * 0.22, borderRadius: innerSize, backgroundColor: 'rgba(255,226,177,0.16)', transform: [{ rotate: '-32deg' }] }} />
        </View>
        <View pointerEvents="none" style={{
          position: 'absolute', top: -size * 0.14, left: size * 0.01,
          width: size * 0.98, height: size * 1.03,
          alignItems: 'center', justifyContent: 'center', overflow: 'visible',
          zIndex: 4, elevation: 10
        }}>
          <AnimalArtwork animalName={animal.name} size={size * 1.0} />
        </View>
        <Text pointerEvents="none" style={{
          position: 'absolute', bottom: size * 0.035, zIndex: 6, elevation: 12,
          color: '#FFFFFF', fontSize: Math.max(10, size * 0.14), fontWeight: '900',
          textShadowColor: 'rgba(0,0,0,0.85)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3
        }}>×{animal.multiplier}</Text>
        {amount > 0 && <View pointerEvents="none" style={{
          position: 'absolute', top: 3, right: 4, minWidth: 42, maxWidth: '88%',
          paddingHorizontal: 5, paddingVertical: 2, borderRadius: 9,
          backgroundColor: '#187A25', borderWidth: 1, borderColor: '#FFE9A5',
          zIndex: 8, elevation: 12
        }}>
          <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#F2FFE8', fontSize: 9, lineHeight: 12, fontWeight: '900', textAlign: 'center' }}>🪙 {amount.toLocaleString('en-IN')}</Text>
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
      backgroundColor: i % 2 ? '#B8FF70' : '#239A32',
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
      <View style={{ position: 'absolute', top: size * 0.02, width: size * 0.60, height: size * 0.40, borderTopWidth: 5, borderColor: '#9A6338', borderTopLeftRadius: size, borderTopRightRadius: size, opacity: 0.95 }} />
      <View style={{ position: 'absolute', top: size * 0.13, left: size * 0.18, width: size * 0.65, height: size * 0.42, borderRadius: size * 0.42, backgroundColor: '#4A9B47', borderWidth: 1, borderColor: '#A8D66D', transform: [{ rotate: '-8deg' }] }} />
      {fruit('#D51F37', size * 0.25, size * 0.16, size * 0.30, size * 0.34)}
      {fruit('#F7C52F', size * 0.49, size * 0.20, size * 0.28, size * 0.32)}
      {fruit('#F28B24', size * 0.37, size * 0.02, size * 0.31, size * 0.35)}
      {fruit('#A82B67', size * 0.16, size * 0.28, size * 0.18, size * 0.20)}
      {fruit('#7B3C9D', size * 0.66, size * 0.30, size * 0.16, size * 0.18)}
      <View style={{ position: 'absolute', bottom: size * 0.02, width: size * 0.84, height: size * 0.40, borderBottomLeftRadius: size * 0.28, borderBottomRightRadius: size * 0.28, borderTopLeftRadius: size * 0.12, borderTopRightRadius: size * 0.12, backgroundColor: '#A96A2D', borderWidth: 2.5, borderColor: '#C18A52', overflow: 'hidden', shadowColor: '#A96A35', shadowOpacity: 0.9, shadowRadius: 8, elevation: 10 }}>
        {Array.from({ length: 7 }, (_, i) => <View key={'weave-h-' + i} style={{ position: 'absolute', left: -4, right: -4, top: 5 + i * size * 0.047, height: 4, borderRadius: 4, backgroundColor: i % 2 ? '#9A6338' : '#7E471F', borderTopWidth: 1, borderColor: '#C18A52' }} />)}
        {Array.from({ length: 6 }, (_, i) => <View key={'weave-v-' + i} style={{ position: 'absolute', top: -4, bottom: -4, left: 5 + i * size * 0.14, width: 5, backgroundColor: i % 2 ? '#8A4D22' : '#A96A35', borderLeftWidth: 1, borderColor: '#C18A52', transform: [{ rotate: i % 2 ? '5deg' : '-5deg' }] }} />)}
        <View style={{ position: 'absolute', top: 3, left: 8, right: 8, height: 5, borderRadius: 9, backgroundColor: 'rgba(255,238,190,0.55)' }} />
      </View>
      <View style={{ position: 'absolute', bottom: size * 0.37, width: size * 0.90, height: 8, borderRadius: 8, backgroundColor: '#9A6338', borderWidth: 1.5, borderColor: '#D2A06B', shadowColor: '#D2A06B', shadowOpacity: 0.8, shadowRadius: 4, elevation: 6 }} />
    </View>
  );
}

function PremiumWholeHorse({ size = 104 }) {
  return (
    <View pointerEvents="none" style={{ width: size, height: size * 0.82, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.90, height: size * 0.76, borderRadius: size, backgroundColor: '#8E3F16', borderWidth: 3, borderColor: '#6B2B12', shadowColor: '#8A542E', shadowOpacity: 0.95, shadowRadius: 9, shadowOffset: { width: 0, height: 6 }, elevation: 12, transform: [{ rotate: '-8deg' }] }}>
        <View style={{ position: 'absolute', top: 2, left: 2, right: 2, bottom: 5, borderRadius: size, backgroundColor: '#E9A33D', borderWidth: 3, borderColor: '#FFD477' }}>
          <View style={{ position: 'absolute', top: 6, left: 6, right: 6, bottom: 8, borderRadius: size, backgroundColor: '#C94325', borderWidth: 2, borderColor: '#F8D36D' }} />
          <View style={{ position: 'absolute', top: 9, left: 9, right: 9, bottom: 11, borderRadius: size, backgroundColor: '#F5C34F', borderWidth: 1, borderColor: '#B8FF70' }} />
          {[[0.27,0.23],[0.57,0.19],[0.72,0.47],[0.43,0.58],[0.20,0.57],[0.54,0.42]].map(([x,y],i) => <View key={'pep-' + i} style={{ position: 'absolute', left: size * x, top: size * y, width: size * 0.12, height: size * 0.12, borderRadius: size, backgroundColor: '#B8202D', borderWidth: 2, borderColor: '#F48A63', shadowColor: '#7A171F', shadowOpacity: 0.8, shadowRadius: 3, elevation: 4 }} />)}
          {[[0.40,0.17],[0.68,0.34],[0.31,0.43],[0.57,0.62],[0.18,0.38]].map(([x,y],i) => <View key={'olive-' + i} style={{ position: 'absolute', left: size * x, top: size * y, width: size * 0.065, height: size * 0.065, borderRadius: size, backgroundColor: '#39743B', borderWidth: 1, borderColor: '#A4D56A' }} />)}
          <View style={{ position: 'absolute', top: size * 0.13, left: size * 0.20, width: size * 0.35, height: size * 0.075, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.48)', transform: [{ rotate: '-24deg' }] }} />
          <View style={{ position: 'absolute', top: size * 0.28, right: size * 0.15, width: size * 0.13, height: size * 0.055, borderRadius: 99, backgroundColor: 'rgba(255,255,255,0.32)', transform: [{ rotate: '35deg' }] }} />
        </View>
      </View>
      <View style={{ position: 'absolute', bottom: 1, width: size * 0.70, height: 5, borderRadius: 99, backgroundColor: 'rgba(154,99,56,0.65)' }} />
    </View>
  );
}

function resolveJungleKingdomResult(value) {
  if (value === 'Salad') return {
    name: 'Salad', special: 'salad', category: 'VEG',
    description: 'Rabbit, Monkey, Sheep and Horse bets win.'
  };
  if (value === 'Meat') return {
    name: 'Meat', special: 'meat', category: 'NON-VEG',
    description: 'Lion, Tiger, Bear and Wolf bets win.'
  };
  const animal = ANIMALS.find(item => item.name === value);
  return animal ? { ...animal, label: animal.displayName || animal.name } : null;
}


export default function JungleKingdomPanel({ visible, onClose, onOpenWallet, api, walletBalance = 0 }) {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [fontsLoaded] = useFonts({ DelicatePenScript: require('./assets/BadScript-Regular.ttf') });
  const [stake, setStake] = useState(100);
  const [bets, setBets] = useState({});
  const pendingBetsRef = useRef({});
  const pendingBetRequestsRef = useRef(0);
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
  useEffect(() => { setAccountBalance(Number(walletBalance) || 0); }, [walletBalance]);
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
    const syncGameState = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        const state = await api('/api/games/jungle-kingdom/state');
        if (cancelled) return;
        if (pendingBetRequestsRef.current === 0) setAccountBalance(Number(state?.balance || 0));
        setTodayWins(Number(state?.today_wins || 0));
        const recentSymbols = Array.isArray(state?.recent_winning_symbols) ? state.recent_winning_symbols : [];
        const nextRecentSymbols = recentSymbols.slice(0, 8).map(resolveJungleKingdomResult).filter(Boolean);
        setRecentWinningSymbols(current => JSON.stringify(current) === JSON.stringify(nextRecentSymbols) ? current : nextRecentSymbols);
        const nextRoundWinners = Array.isArray(state?.leaders) ? state.leaders.map(winner => ({
          userId: winner.user_id,
          name: winner.display_name || 'Player',
          talkzyId: winner.talkzy_id || '',
          avatarUrl: winner.avatar_url || null,
          initials: String(winner.display_name || 'P').slice(0, 2).toUpperCase(),
          payout: Number(winner.coins || 0)
        })) : [];
        setRoundWinners(current => JSON.stringify(current) === JSON.stringify(nextRoundWinners) ? current : nextRoundWinners);
        const round = state?.round;
        if (round) {
          setRoundNumber(Number(state?.daily_round_number ?? round.number ?? 1));
          setPhase(round.phase === 'betting' ? 'betting' : round.phase === 'drawing' ? 'drawing' : 'winner');
          const result = resolveJungleKingdomResult(round.winning_animal);
          setWinningFood(current => JSON.stringify(current) === JSON.stringify(result) ? current : result);
          setWinningAmount(Number(state?.my_winning_amount || 0));
          const deadline = round.phase === 'betting' ? round.bet_closes_at
            : round.phase === 'drawing' ? round.animation_ends_at : round.result_ends_at;
          setTimerDeadline(deadline ? new Date(deadline).getTime() : null);
          const nextBets = state?.my_bets && typeof state.my_bets === 'object' ? state.my_bets : {};
          const normalizedBets = Object.fromEntries(Object.entries(nextBets).map(([name, amount]) => [name, Number(amount || 0)]));
          const pending = pendingBetsRef.current;
          Object.entries(pending).forEach(([name, amount]) => { normalizedBets[name] = Number(normalizedBets[name] || 0) + Number(amount || 0); });
          setBets(current => JSON.stringify(current) === JSON.stringify(normalizedBets) ? current : normalizedBets);
        }
      } catch (error) {
        if (!cancelled) console.log('Jungle Kingdom live state:', error?.message || error);
      } finally {
        inFlight = false;
      }
    };
    syncGameState();
    const interval = setInterval(syncGameState, 2000);
    return () => { cancelled = true; clearInterval(interval); };
  }, [visible, api]);

  useEffect(() => {
    if (!visible || !timerDeadline) return undefined;
    const updateCountdown = () => setCountdown(Math.max(0, Math.ceil((timerDeadline - Date.now()) / 1000)));
    updateCountdown();
    const interval = setInterval(updateCountdown, 500);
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
      index = (index + 1) % ANIMALS.length;
      setDrawingIndex(index);
    }, 500);
    return () => clearInterval(animation);
  }, [phase]);

  // Match the original full-width Jungle Kingdom wheel shown in the approved screenshot.
  // Use the available screen width as the diameter; do not shrink it based on screen height.
  const wheelSize = Math.max(160, Math.min(screenWidth - 16, 700));
  const cabinSize = Math.max(44, Math.min(110, wheelSize * 0.235));
  const centerSize = wheelSize * 0.34;
  const wheelCenter = wheelSize / 2;
  const orbit = wheelSize * 0.375;
  const total = Object.values(bets).reduce((sum, value) => sum + value, 0);
  const selectedCount = Object.values(bets).filter(value => value > 0).length;
  const positions = useMemo(() => ANIMALS.map(animal => {
    const sameSide = ANIMALS.filter(item => item.side === animal.side);
    const sideIndex = sameSide.findIndex(item => item.name === animal.name);
    const angle = animal.side === 'left'
      ? Math.PI / 2 + (Math.PI * (sideIndex + 0.5) / sameSide.length)
      : -Math.PI / 2 + (Math.PI * (sideIndex + 0.5) / sameSide.length);
    return { left: wheelCenter + Math.cos(angle) * orbit - cabinSize / 2, top: wheelCenter + Math.sin(angle) * orbit - cabinSize / 2 };
  }), [wheelCenter, orbit, cabinSize]);

  useEffect(() => {
    if (!visible || activeSection !== 'history' || typeof api !== 'function') return undefined;
    let cancelled = false;
    const loadHistory = async () => {
      setHistoryLoading(true);
      setHistoryError('');
      try {
        const result = await api('/api/games/jungle-kingdom/history?limit=20&offset=0');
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

  const retryHistory = async () => {
    if (historyLoading || typeof api !== 'function') return;
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const result = await api('/api/games/jungle-kingdom/history?limit=20&offset=0');
      const rows = Array.isArray(result?.history) ? result.history : [];
      setHistoryRows(rows);
      setHistoryHasMore(Boolean(result?.hasMore));
      setHistoryOffset(rows.length);
    } catch (error) {
      setHistoryError(error?.message || 'Could not load game history.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadMoreHistory = async () => {
    if (historyLoading || !historyHasMore || typeof api !== 'function') return;
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const result = await api('/api/games/jungle-kingdom/history?limit=20&offset=' + historyOffset);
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
      const result = await api('/api/games/jungle-kingdom/top-winners');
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
    pendingBetRequestsRef.current += 1;
    pendingBetsRef.current[name] = Number(pendingBetsRef.current[name] || 0) + selectedStake;
    setBets(current => ({ ...current, [name]: Number(current[name] || 0) + selectedStake }));
    setAccountBalance(current => Math.max(0, Number(current || 0) - selectedStake));
    try {
      const result = await api('/api/games/jungle-kingdom/bet', {
        method: 'POST',
        body: JSON.stringify({
          animal: name,
          amount: selectedStake,
          requestKey: 'jungle-kingdom-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12)
        })
      });
      if (!result?.accepted) throw new Error('The server did not confirm this bet.');
      const remaining = Number(pendingBetsRef.current[name] || 0) - selectedStake;
      if (remaining > 0) pendingBetsRef.current[name] = remaining;
      else delete pendingBetsRef.current[name];
      pendingBetRequestsRef.current = Math.max(0, pendingBetRequestsRef.current - 1);
      if (pendingBetRequestsRef.current === 0 && result.balance != null) setAccountBalance(Number(result.balance));
    } catch (error) {
      const remaining = Number(pendingBetsRef.current[name] || 0) - selectedStake;
      if (remaining > 0) pendingBetsRef.current[name] = remaining;
      else delete pendingBetsRef.current[name];
      pendingBetRequestsRef.current = Math.max(0, pendingBetRequestsRef.current - 1);
      setBets(current => ({ ...current, [name]: Math.max(0, Number(current[name] || 0) - selectedStake) }));
      setAccountBalance(current => Number(current || 0) + selectedStake);
      Alert.alert('Bet not accepted', error?.message || 'Please try again.');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      <StatusBar barStyle="light-content" backgroundColor="#12351A" />
      <ImageBackground source={require("./assets/lush-jungle-scene-full-green-plants-trees-with-sunlight_43633-13079.jpg")} resizeMode="cover" style={{ flex: 1 }} imageStyle={{ opacity: 0.92 }}>
      <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent', paddingBottom: Platform.OS === 'android' ? 24 : 0 }}>
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '58%', backgroundColor: 'rgba(57,211,83,0.14)', borderBottomLeftRadius: 90, borderBottomRightRadius: 90 }} />
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 12, right: 12, height: 3, borderRadius: 3, backgroundColor: 'rgba(184,255,112,0.30)' }} />
        <ScrollView key={'jungle-section-' + activeSection} scrollEnabled showsVerticalScrollIndicator={false} bounces contentContainerStyle={{ paddingBottom: Platform.OS === 'android' ? 30 : 12, backgroundColor: 'transparent', flexGrow: 1 }}>
          <View style={{ minHeight: 132, paddingHorizontal: 18, paddingTop: 7, alignItems: 'center', backgroundColor: 'rgba(22, 77, 31, 0.88)' }}>
            <View style={{ position: 'absolute', top: 18, right: 14, zIndex: 20, alignItems: 'flex-end' }}>
              <View style={{ flexDirection: 'row', gap: 7 }}>
                <TouchableOpacity onPress={() => setSoundOn(value => !value)} style={{ width: 42, height: 42, borderRadius: 24, backgroundColor: '#1D6E2A', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: '#E6FFD2', fontSize: 19 }}>{soundOn ? '◖))' : '×'}</Text>
                </TouchableOpacity>
                {activeSection === 'game' ? (
                  <TouchableOpacity onPress={() => setShowQuickMenu(value => !value)} style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: '#218C2E', borderWidth: 1.3, borderColor: '#7CFC00', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#C18A52', fontSize: 22, fontWeight: '900' }}>⋮</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity onPress={() => { setActiveSection('game'); setShowQuickMenu(false); }} style={{ minWidth: 58, height: 42, paddingHorizontal: 10, borderRadius: 14, backgroundColor: '#218C2E', borderWidth: 1.3, borderColor: '#7CFC00', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#C18A52', fontSize: 11, fontWeight: '900' }}>GAME</Text>
                  </TouchableOpacity>
                )}
              </View>
              {showQuickMenu && activeSection === 'game' && (
                <View style={{ marginTop: 7, width: 142, padding: 5, borderRadius: 13, backgroundColor: '#164D1F', borderWidth: 1.4, borderColor: '#7CFC00', shadowColor: '#000000', shadowOpacity: 0.4, shadowRadius: 9, elevation: 18 }}>
                  {[
                    { key: 'rules', label: 'RULES', icon: '📜' },
                    { key: 'history', label: 'HISTORY', icon: '🕘' },
                    { key: 'top', label: 'TOP WINNER', icon: '🏆' }
                  ].map(item => (
                    <TouchableOpacity key={item.key} onPress={() => { setActiveSection(item.key); setShowQuickMenu(false); }} style={{ minHeight: 40, paddingHorizontal: 9, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 9 }}>
                      <Text style={{ fontSize: 16 }}>{item.icon}</Text>
                      <Text style={{ color: '#F2FFE8', fontSize: 11, fontWeight: '900', letterSpacing: 0.5 }}>{item.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>
            <View style={{ width: '100%', marginTop: 17, paddingHorizontal: 58 }}>
              <HtmlCasinoTitle title="TALKZY" subtitle="JUNGLE KINGDOM" caption={'ROUND ' + roundNumber} compact={screenWidth < 380} height={88} />
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: 'rgba(22,77,31,0.94)', borderBottomWidth: 1, borderBottomColor: '#66D943' }}>
            {[
              { key: 'game', label: 'GAME' },
              { key: 'rules', label: 'RULES' },
              { key: 'history', label: 'HISTORY' },
              { key: 'top', label: "TODAY'S WINNERS" }
            ].map(item => (
              <TouchableOpacity key={item.key} onPress={() => { setActiveSection(item.key); setShowQuickMenu(false); }} style={{ flex: 1, minWidth: 0, minHeight: 38, paddingHorizontal: 3, borderRadius: 9, borderWidth: 1.2, borderColor: activeSection === item.key ? '#B8FF70' : '#4D9B42', backgroundColor: activeSection === item.key ? '#287B30' : '#164D1F', alignItems: 'center', justifyContent: 'center' }}>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#F2FFE8', fontSize: 9, fontWeight: '900', letterSpacing: 0.25 }}>{item.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeSection === 'game' && (
          <>


          <View style={{ alignItems: 'center', marginTop: -3 }}>
            <View style={{ width: wheelSize, height: wheelSize, position: 'relative' }}>
              <HtmlJungleKingdomWheel
                size={wheelSize}
                cabinSize={cabinSize}
                centerSize={centerSize}
                positions={positions}
                animals={ANIMALS}
                bets={bets}
                phase={phase}
                drawingIndex={drawingIndex}
                countdown={countdown}
                animalAssets={JUNGLE_ANIMAL_IMAGES}
                centerImage=""
                onAnimalBet={addBet}
              />
              {/* Render bundled artwork with native Android Image views. Android WebView cannot
                  reliably load Metro/packaged file:// asset URIs from inline HTML. */}
              {ANIMALS.map((animal, index) => (
                <AnimalWheelArtwork key={'native-art-' + animal.name}
                  animalName={animal.name} position={positions[index]} cabinSize={cabinSize}
                  dimmed={phase === 'drawing' && drawingIndex !== index} />
              ))}
              {/* Keep the inner medallion/rim behind the hunter. The artwork deliberately
                  extends beyond the circle: head above the upper rim, feet meeting the lower rim. */}
              <View pointerEvents="none" style={{
                position: 'absolute',
                left: (wheelSize - centerSize * 1.08) / 2,
                top: (wheelSize - centerSize * 1.48) / 2,
                width: centerSize * 1.08,
                height: centerSize * 1.48,
                overflow: 'visible',
                zIndex: 21,
                elevation: 21,
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <FloatingJungleEmblem size={centerSize * 1.08} />
              </View>
              {ANIMALS.map((animal, index) => {
                const position = positions[index];
                return (
                  <TouchableOpacity key={'bet-hit-' + animal.name}
                    activeOpacity={1}
                    disabled={phase !== 'betting'}
                    onPress={() => addBet(animal.name)}
                    accessibilityRole="button"
                    accessibilityLabel={'Bet on ' + animal.name + ' at ' + animal.multiplier + ' times'}
                    style={{
                      position: 'absolute',
                      left: position.left,
                      top: position.top,
                      width: cabinSize,
                      height: cabinSize,
                      borderRadius: cabinSize / 2,
                      backgroundColor: 'transparent',
                      zIndex: 40,
                      elevation: 40
                    }}
                  />
                );
              })}
            </View>
          </View>

          <View style={{ width: '100%', height: 270, position: 'relative' }}>
            <HtmlJungleKingdomControls
              balance={accountBalance}
              todayWins={todayWins}
              stake={stake}
              coinAmounts={COIN_AMOUNTS}
              phase={phase}
              recent={recentWinningSymbols}
              animalAssets={JUNGLE_ANIMAL_IMAGES}
              onWallet={onOpenWallet}
              onStake={setStake}
              height={270}
            />
            {/* Native artwork overlays keep the two special-result pictures visible above Android WebView. */}
            <View pointerEvents="none" style={{ position: 'absolute', top: 2, left: 0, width: '50%', height: 65, zIndex: 30, elevation: 30, alignItems: 'center', justifyContent: 'center' }}>
              <SpecialFoodArtwork type="salad" size={58} />
            </View>
            <View pointerEvents="none" style={{ position: 'absolute', top: 2, right: 0, width: '50%', height: 65, zIndex: 30, elevation: 30, alignItems: 'center', justifyContent: 'center' }}>
              <SpecialFoodArtwork type="meat" size={58} />
            </View>
          </View>
          </>
          )}

          {activeSection === 'rules' && <HtmlJungleKingdomInfo section="rules" />}

          {activeSection === 'history' && (
            <HtmlJungleKingdomInfo
              section="history"
              historyRows={historyRows}
              historyLoading={historyLoading}
              historyError={historyError}
              historyHasMore={historyHasMore}
              onLoadMore={loadMoreHistory}
              onRetryHistory={retryHistory}
            />
          )}

          {activeSection === 'top' && (
            <HtmlJungleKingdomInfo
              section="top"
              topWinners={topWinners}
              topWinnersLoading={topWinnersLoading}
              topWinnersError={topWinnersError}
              onRefresh={loadTopWinners}
            />
          )}
        </ScrollView>
        {activeSection === 'game' && phase === 'winner' && winningFood && (
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(5,18,8,0.90)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 18 }}>
            <View style={{ width: '90%', maxWidth: 460, borderRadius: 22, borderWidth: 2, borderColor: '#7CFC00', backgroundColor: '#174A20', paddingHorizontal: 12, paddingTop: 14, paddingBottom: 14, shadowColor: '#39D353', shadowOpacity: 1, shadowRadius: 30, shadowOffset: { width: 0, height: 0 }, elevation: 26, overflow: 'hidden' }}>
              <View pointerEvents="none" style={{ position: 'absolute', top: 2, left: 8, right: 8, height: 32, borderTopLeftRadius: 18, borderTopRightRadius: 18, backgroundColor: 'rgba(220,255,200,0.10)' }} />
              <Text style={{ color: '#E6FFD2', fontSize: 11, letterSpacing: 2, textAlign: 'center', marginBottom: 12 }}>ROUND RESULT</Text>
              <Text adjustsFontSizeToFit numberOfLines={1} style={{ color: '#F2FFE8', fontFamily: 'serif', fontWeight: '900', fontSize: 23, textAlign: 'center', marginBottom: 10 }}>{winningFood.special ? '✨ SPECIAL RESULT' : '👑 WINNING ANIMAL'}</Text>
              <View style={{ alignItems: 'center', justifyContent: 'center', marginBottom: 7 }}>
                <View style={{ width: 100, height: 88, alignItems: 'center', justifyContent: 'center' }}>
                  {winningFood.special === 'salad' ? (
                    <SpecialFoodArtwork type="salad" size={92} />
                  ) : winningFood.special === 'meat' ? (
                    <SpecialFoodArtwork type="meat" size={92} />
                  ) : (
                    <AnimalArtwork animalName={winningFood.name} size={82} />
                  )}
                </View>
              </View>
              <Text style={{ color: '#F2FFE8', fontSize: 14, fontWeight: '800', textAlign: 'center', marginBottom: 6 }}>
                {winningFood.special ? winningFood.name + ' — ' + winningFood.category + ' wins' : (winningFood.label || winningFood.name) + ' wins at ' + winningFood.multiplier + '×'}
              </Text>
              {winningFood.special ? (
                <Text style={{ color: '#E3FFD5', fontSize: 11, textAlign: 'center', marginBottom: 8 }}>{winningFood.description}</Text>
              ) : null}
              {winningAmount > 0 ? (
                <Text style={{ color: '#E3FFD5', fontSize: 14, textAlign: 'center', marginBottom: 12 }}>Your winning amount: {winningAmount.toLocaleString('en-IN')} coins</Text>
              ) : (
                <Text style={{ color: '#E3FFD5', fontSize: 14, fontWeight: '800', textAlign: 'center', marginTop: 6, marginBottom: 12 }}>YOU DID NOT WIN THIS ROUND</Text>
              )}
              {roundWinners.length > 0 ? (
                <>
                  <Text style={{ color: '#E6FFD2', fontSize: 11, letterSpacing: 1.5, textAlign: 'center', marginBottom: 9 }}>TOP 3 WINNERS THIS ROUND</Text>
                  <View style={{ flexDirection: 'row', gap: 5, marginBottom: 12 }}>
                    {roundWinners.slice(0, 3).map((winner, index) => (
                      <View key={winner.userId || index} style={{ flex: 1, minWidth: 0, borderWidth: 1, borderColor: '#66D943', borderRadius: 10, backgroundColor: '#20652B', alignItems: 'center', paddingVertical: 7, paddingHorizontal: 2 }}>
                        {winner.avatarUrl ? (
                          <Image source={{ uri: winner.avatarUrl }} style={{ width: 43, height: 43, borderRadius: 22, borderWidth: 2, borderColor: '#7CFC00', backgroundColor: '#278E35', marginBottom: 7 }} />
                        ) : (
                          <View style={{ width: 43, height: 43, borderRadius: 22, borderWidth: 2, borderColor: '#7CFC00', backgroundColor: '#278E35', alignItems: 'center', justifyContent: 'center', marginBottom: 7 }}>
                            <Text style={{ color: '#F2FFE8', fontSize: 16, fontWeight: '900' }}>{winner.initials || '—'}</Text>
                          </View>
                        )}
                        <Text numberOfLines={1} style={{ color: '#E3FFD5', fontSize: 10, marginBottom: 3 }}>{winner.name}</Text>
                        <Text style={{ color: '#E6FFD2', fontSize: 10, fontWeight: '900' }}>🪙 {winner.payout.toLocaleString('en-IN')}</Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : (
                <Text style={{ color: '#E3FFD5', fontSize: 17, fontWeight: '800', textAlign: 'center', marginTop: 10, marginBottom: 20 }}>NO ONE WINS IN THIS ROUND</Text>
              )}
              <Text style={{ color: '#E6FFD2', fontSize: 11, textAlign: 'center' }}>Next round starts automatically in {countdown} seconds</Text>
            </View>
          </View>
        )}
      </SafeAreaView>
      </ImageBackground>
    </Modal>
  );
}