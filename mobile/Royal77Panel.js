import React, { useEffect, useRef, useState } from 'react';
import { Modal, SafeAreaView, ScrollView, View, Text, TouchableOpacity, Pressable, StatusBar, Alert, useWindowDimensions, Animated, Easing, Image, ImageBackground, Platform } from 'react-native';

const C = { bg: '#003F20', panel: '#00652D', panel2: '#07823C', gold: '#F4C94E', gold2: '#FFF3B8', pink: '#FF2B83', white: '#FFF8EC', green: '#27C978' };
const REEL_SYMBOLS = ['777', '77', '7', 'BAR3', 'BAR2', 'BAR1', 'CHERRY'];
const PAYOUT = { '777': 50, '77': 25, '7': 15, BAR3: 8, BAR2: 6, BAR1: 4, CHERRY: 2 };
const MULTIPLIERS = [2, 3, 5, 10];
const REEL_ASSETS = {
  '777': require('./assets/777.png'),
  '77': require('./assets/77.png'),
  '7': require('./assets/7.png'),
  BAR3: require('./assets/bar 3.png'),
  BAR2: require('./assets/bar 2.png'),
  BAR1: require('./assets/bar 1.png'),
};

function GoldButton({ children, onPress, style, textStyle }) {
  return <TouchableOpacity activeOpacity={0.82} onPress={onPress} style={[{ minWidth: 34, minHeight: 34, borderRadius: 10, borderWidth: 1.5, borderTopColor: '#FFF0B0', borderLeftColor: '#D7A34E', borderRightColor: '#98612E', borderBottomColor: '#68401F', backgroundColor: '#76502D', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7, shadowColor: '#FFD978', shadowOpacity: 0.65, shadowRadius: 7, elevation: 7 }, style]}>
    <Text style={[{ color: C.gold2, fontWeight: '900', fontSize: 18 }, textStyle]}>{children}</Text>
  </TouchableOpacity>;
}
function PayCell({ title, payout, emoji, symbol, height = 38 }) {
  return <View style={{ height, flex: 1, flexDirection: 'row', borderRadius: 7, borderWidth: 1, borderTopColor: '#FFE6A0', borderLeftColor: '#C9944D', borderRightColor: '#986331', borderBottomColor: '#633D25', backgroundColor: '#684B3E', alignItems: 'center', justifyContent: 'space-evenly', paddingHorizontal: 3, paddingVertical: 1, gap: 2, shadowColor: '#FFD36B', shadowOpacity: 0.42, shadowRadius: 5, elevation: 5, overflow: 'hidden' }}>
    {symbol && REEL_ASSETS[symbol] ? <Image source={REEL_ASSETS[symbol]} resizeMode="contain" style={{ width: 44, height: 42, flexShrink: 1 }} /> : <Text numberOfLines={3} style={{ color: '#F3D58C', flexShrink: 1, fontSize: 10, lineHeight: 11, fontWeight: '900', textAlign: 'center' }}>{emoji ? emoji + ' ' : ''}{title}</Text>}
    <Text numberOfLines={1} style={{ color: '#FFF8EC', flexShrink: 0, fontSize: 10, fontWeight: '900' }}>{payout}</Text>
  </View>;
}
const REEL_ITEM_HEIGHT = 68;
function ReelCylinder({ value, items, spinning, stopDelay, width, multiplier = false }) {
  const offset = useRef(new Animated.Value(0)).current;
  const animationRef = useRef(null);
  const [rolling, setRolling] = useState(false);

  useEffect(() => {
    let stopTimer;
    if (spinning) {
      setRolling(true);
      offset.setValue(0);
      animationRef.current = Animated.loop(Animated.timing(offset, {
        toValue: -REEL_ITEM_HEIGHT * items.length,
        duration: 520,
        easing: Easing.linear,
        useNativeDriver: true,
      }));
      animationRef.current.start();
      stopTimer = setTimeout(() => {
        animationRef.current?.stop();
        // Ease the moving cylinder into its final front-facing position instead of
        // abruptly resetting the reel to the top of its strip.
        offset.stopAnimation(() => {
          Animated.timing(offset, {
            toValue: -REEL_ITEM_HEIGHT * 0.22,
            duration: 160,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start(() => {
            offset.setValue(0);
            setRolling(false);
          });
        });
      }, stopDelay);
    } else {
      animationRef.current?.stop();
      offset.setValue(0);
      setRolling(false);
    }
    return () => {
      if (stopTimer) clearTimeout(stopTimer);
      animationRef.current?.stop();
    };
  }, [spinning, stopDelay, items.length, offset]);

  const renderToken = (token, index) => {
    const isBar = !multiplier && token.startsWith('BAR');
    const imageSource = !multiplier ? REEL_ASSETS[token] : null;
    const label = multiplier ? token + '×' : token === 'CHERRY' ? '🍒' : '';
    return <View key={index} style={{ height: REEL_ITEM_HEIGHT, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{
        width: 54, height: 54, borderRadius: 27, borderWidth: 3,
        borderColor: multiplier ? '#FFE08A' : '#B77A35',
        backgroundColor: multiplier ? '#A96A12' : (isBar ? '#B77A16' : '#D99A22'),
        alignItems: 'center', justifyContent: 'center',
        shadowColor: '#F3C45D', shadowOpacity: 0.5, shadowRadius: 5, elevation: 4,
      }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: multiplier ? '#FFF0A8' : '#FFE7A0', backgroundColor: multiplier ? '#E9A92E' : '#F4C64F', shadowColor: '#FFF4B8', shadowOpacity: 1, shadowRadius: 9, elevation: 8, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <View pointerEvents="none" style={{ position: 'absolute', top: 1, left: 4, right: 4, height: 12, borderRadius: 12, backgroundColor: 'rgba(255,255,230,0.62)' }} />
          {imageSource ? <Image source={imageSource} resizeMode="contain" style={{ width: 39, height: 39 }} /> : <Text numberOfLines={1} adjustsFontSizeToFit style={{
            color: '#FFE45C', fontSize: 19, fontWeight: '900', textAlign: 'center', textShadowColor: '#8C4B08', textShadowRadius: 3, textShadowOffset: { width: 0, height: 2 },
          }}>{label}</Text>}
          <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: 2, right: 2, height: 7, borderBottomLeftRadius: 20, borderBottomRightRadius: 20, backgroundColor: 'rgba(120,65,8,0.18)' }} />
        </View>
      </View>
    </View>;
  };

  return <View style={{
    flex: 1, aspectRatio: 1, marginHorizontal: 2, borderRadius: 12,
    borderWidth: 3, borderColor: multiplier ? '#FFF0A8' : '#E5B85D',
    backgroundColor: multiplier ? '#4B2A3E' : '#4A2B32',
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    shadowColor: '#FFD66B', shadowOpacity: 0.72, shadowRadius: 10, elevation: 9,
  }}>
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '48%', backgroundColor: 'rgba(255,236,175,0.13)', borderBottomLeftRadius: 18, borderBottomRightRadius: 18 }} />
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 5, backgroundColor: 'rgba(255,239,184,0.22)' }} />
    {rolling ? <>
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, transform: [{ translateY: offset }] }}>
        {[...items, ...items, ...items].map((token, index) => renderToken(token, index))}
      </Animated.View>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 16, backgroundColor: 'rgba(20,8,12,0.42)', borderBottomWidth: 1, borderBottomColor: 'rgba(255,226,150,0.45)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 16, backgroundColor: 'rgba(20,8,12,0.48)', borderTopWidth: 1, borderTopColor: 'rgba(255,226,150,0.4)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: '38%', left: 0, right: 0, height: 16, backgroundColor: 'rgba(255,238,180,0.09)', borderTopWidth: 1, borderBottomWidth: 1, borderColor: 'rgba(255,238,180,0.12)' }} />
    </> : renderToken(value, 'result')}
  </View>;
}
export default function Royal77Panel({ visible, onClose, api }) {
  const { width, height } = useWindowDimensions();
  const compact = width < 380;
  const [contentHeight, setContentHeight] = useState(0);
  const availableHeight = Math.max(320, height - 48);
  const fitScale = contentHeight > 0 ? Math.min(1, availableHeight / contentHeight) : 1;
  const [bet, setBet] = useState(100);
  const [balance, setBalance] = useState(0);
  const [todayWinningCoins, setTodayWinningCoins] = useState(0);
  const [reels, setReels] = useState(['BAR3', '7', '777']);
  const [multiplier, setMultiplier] = useState(2);
  const [lastWin, setLastWin] = useState(0);
  const [biggestWinAmount, setBiggestWinAmount] = useState(null);
  const biggestWinTimeoutRef = useRef(null);
  const [spinning, setSpinning] = useState(false);
  const [turboEnabled, setTurboEnabled] = useState(false);
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const [shortcutPage, setShortcutPage] = useState('menu');
  const [spinHistory, setSpinHistory] = useState([]);
  const [highestWinner, setHighestWinner] = useState(null);
  const spinTimeoutsRef = useRef([]);
  const [dailyLeaderboard, setDailyLeaderboard] = useState([]);

  useEffect(() => {
    let cancelled = false;
    if (!visible || typeof api !== 'function') return () => { cancelled = true; };
    (async () => {
      try {
        const [state, historyResult] = await Promise.all([
          api('/api/games/royal-77/state'),
          api('/api/games/royal-77/history?limit=50')
        ]);
        if (cancelled) return;
        setBalance(Number(state?.balance || 0));
        setTodayWinningCoins(Number(state?.today_wins || 0));
        setDailyLeaderboard((state?.top_winners || []).map(item => ({
          name: item.display_name || 'Player',
          talkzyId: item.talkzy_id || '',
          dpUri: item.avatar_url || null,
          totalWin: Number(item.coins || 0)
        })));
        setSpinHistory((historyResult?.history || []).map(item => ({
          id: item.id || item.spin_number,
          dateKey: item.created_at ? new Date(item.created_at).toLocaleDateString('en-CA') : '',
          time: item.created_at ? new Date(item.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '',
          bet: Number(item.bet || 0),
          reels: Array.isArray(item.reels) ? item.reels.join(' · ') : '',
          multiplier: Number(item.multiplier || 1),
          win: Number(item.win || 0)
        })));
      } catch (error) {
        if (!cancelled) Alert.alert('Royal 77', error?.message || 'Could not load your real coin balance.');
      }
    })();
    return () => { cancelled = true; };
  }, [visible, api]);

  useEffect(() => () => {
    spinTimeoutsRef.current.forEach(clearTimeout);
    if (biggestWinTimeoutRef.current) clearTimeout(biggestWinTimeoutRef.current);
  }, []);

  const spinRoyal77 = async () => {
    if (spinning) return;
    if (typeof api !== 'function') {
      Alert.alert('Royal 77 unavailable', 'Secure account connection is not available. Please reopen the game.');
      return;
    }
    if (balance < bet) {
      Alert.alert('Not enough coins', 'Your TALKZY wallet balance is too low for this bet.');
      return;
    }
    setSpinning(true);
    setLastWin(0);
    // Optimistically debit the visible main TALKZY wallet immediately on Spin.
    // The server remains authoritative and the catch path reloads its balance.
    setBalance(current => Math.max(0, current - bet));
    try {
      const result = await api('/api/games/royal-77/spin', {
        method: 'POST',
        body: JSON.stringify({
          amount: bet,
          requestKey: 'royal77-' + Date.now() + '-' + Math.random().toString(36).slice(2, 14)
        })
      });
      const finalReels = Array.isArray(result?.reels) ? result.reels : null;
      const nextMultiplier = Number(result?.multiplier || 1);
      if (!finalReels || finalReels.length !== 3) throw new Error('The server returned an invalid spin result.');
      // Keep the immediate stake deduction visible throughout the reel animation.
      // The confirmed server balance (including any payout) is applied when the spin ends.
      setTodayWinningCoins(Number(result.today_wins || 0));
      const reelStopTimes = turboEnabled ? [800, 1250, 1700] : [1600, 2600, 3600];
      const spinDuration = turboEnabled ? 2000 : 4000;
      finalReels.forEach((symbol, index) => {
        spinTimeoutsRef.current.push(setTimeout(() => {
          setReels(current => current.map((value, i) => i === index ? symbol : value));
          if (index === 2) setMultiplier(nextMultiplier);
        }, reelStopTimes[index]));
      });
      spinTimeoutsRef.current.push(setTimeout(() => {
        setReels(finalReels);
        setMultiplier(nextMultiplier);
        const win = Number(result.payout || 0);
        setLastWin(win);
        setBalance(Number(result.balance || 0));
        if (win >= bet * 20) {
          setBiggestWinAmount(win);
          if (biggestWinTimeoutRef.current) clearTimeout(biggestWinTimeoutRef.current);
          biggestWinTimeoutRef.current = setTimeout(() => setBiggestWinAmount(null), 3000);
        }
        const historyEntry = {
          id: result.spin_id || result.spin_number || Date.now(),
          dateKey: new Date().toLocaleDateString('en-CA'),
          time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
          bet, reels: finalReels.join(' · '), multiplier: nextMultiplier, win
        };
        setSpinHistory(current => [historyEntry, ...current].slice(0, 50));
        setSpinning(false);
        spinTimeoutsRef.current = [];
        api('/api/games/royal-77/state').then(state => {
          setBalance(Number(state?.balance || result.balance || 0));
          setTodayWinningCoins(Number(state?.today_wins || result.today_wins || 0));
          setDailyLeaderboard((state?.top_winners || []).map(item => ({
            name: item.display_name || 'Player',
            talkzyId: item.talkzy_id || '',
            dpUri: item.avatar_url || null,
            totalWin: Number(item.coins || 0)
          })));
        }).catch(() => {});
      }, spinDuration));
    } catch (error) {
      setSpinning(false);
      Alert.alert('Spin failed', error?.message || 'Your spin could not be processed. Your balance has not been assumed.');
      try {
        const state = await api('/api/games/royal-77/state');
        setBalance(Number(state?.balance || 0));
        setTodayWinningCoins(Number(state?.today_wins || 0));
      } catch {}
    }
  };

  return <Modal visible={!!visible} transparent animationType="fade" presentationStyle="overFullScreen" statusBarTranslucent onRequestClose={onClose}>
    <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
    <SafeAreaView style={{ flex: 1, backgroundColor: 'transparent' }}>
      <View style={{ flex: 1, overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.68)', justifyContent: 'center' }}>
        <View onLayout={event => { const next = event.nativeEvent.layout.height; if (contentHeight === 0 && next > 0) setContentHeight(next); }} style={{ width, top: 12, left: (width * (1 - fitScale)) / 2, paddingHorizontal: 10, paddingTop: 2, paddingBottom: 8, backgroundColor: 'rgba(0,63,32,0.97)', borderRadius: 20, borderWidth: 2, borderColor: C.gold, transform: [{ scale: fitScale }], transformOrigin: 'top left' }}>
        <View style={{ minHeight: 72, borderRadius: 17, borderWidth: 2, borderTopColor: '#FFF0B0', borderLeftColor: '#D6A04B', borderRightColor: '#A56C35', borderBottomColor: '#684020', backgroundColor: '#8A5A43', alignItems: 'center', justifyContent: 'center', marginBottom: 10, paddingHorizontal: 48, paddingVertical: 7, shadowColor: '#FFD36B', shadowOpacity: 0.62, shadowRadius: 13, elevation: 10 }}>
          <View pointerEvents="none" style={{ position: 'absolute', top: 2, left: 12, right: 12, height: 19, borderRadius: 14, backgroundColor: 'rgba(255,242,190,0.17)' }} />

          <View style={{ alignItems: 'center', justifyContent: 'center' }}>
            
            <Text style={{ color: '#FFD36A', fontSize: compact ? 27 : 32, fontWeight: '900', letterSpacing: 2.5, textShadowColor: '#A34E18', textShadowRadius: 7, textShadowOffset: { width: 0, height: 2 } }}>Talkzy lucky 77</Text>
            <View style={{ height: 1, width: compact ? 150 : 180, backgroundColor: '#B98A43', marginTop: 2 }} />
            
          </View>

          <TouchableOpacity onPress={onClose} activeOpacity={0.82} accessibilityRole="button" accessibilityLabel="Close game and return to room" style={{ position: 'absolute', left: 10, top: 14, width: 42, height: 42, borderRadius: 10, borderWidth: 1.5, borderTopColor: '#FFF0B0', borderLeftColor: '#D6A04B', borderRightColor: '#98612E', borderBottomColor: '#68401F', backgroundColor: '#76502D', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD978', shadowOpacity: 0.65, shadowRadius: 7, elevation: 8 }}><Text style={{ color: '#FFF0C2', fontSize: 23, lineHeight: 27, fontWeight: '900' }}>×</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => { setShortcutPage('menu'); setShortcutOpen(value => !value); }} activeOpacity={0.82} accessibilityRole="button" accessibilityLabel="Open shortcuts" style={{ position: 'absolute', right: 10, top: 14, width: 42, height: 42, borderRadius: 10, borderWidth: 1.5, borderTopColor: '#FFF0B0', borderLeftColor: '#D6A04B', borderRightColor: '#98612E', borderBottomColor: '#68401F', backgroundColor: '#76502D', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD978', shadowOpacity: 0.65, shadowRadius: 7, elevation: 8 }}>
            <Text style={{ color: '#FFF0C2', fontSize: 23, lineHeight: 27, fontWeight: '900' }}>☰</Text>
          </TouchableOpacity>
        </View>
        <Modal transparent visible={shortcutOpen} animationType="fade" statusBarTranslucent onRequestClose={() => setShortcutOpen(false)}>
          <Pressable onPress={() => setShortcutOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(5,2,12,0.82)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 24 }}>
            <Pressable onPress={() => {}} style={{ width: '100%', maxWidth: 440, maxHeight: '82%', borderRadius: 18, borderWidth: 1.5, borderColor: '#D8AD54', backgroundColor: '#241333', padding: 14, shadowColor: '#FFD76C', shadowOpacity: 0.45, shadowRadius: 22, elevation: 18 }}>
              {shortcutPage === 'menu' ? <>
                <View style={{ flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 8 }}>
                  <TouchableOpacity onPress={() => setShortcutOpen(false)} style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: '#C49343', backgroundColor: '#21112F', alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#FFE5A1', fontSize: 20, lineHeight: 22, fontWeight: '900' }}>×</Text>
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {[
                    { key: 'history', label: '📜 HISTORY' },
                    { key: 'rules', label: '📖 RULES' },
                    { key: 'winner', label: '🏆 HIGHEST WINNER' },
                  ].map(item => <TouchableOpacity key={item.key} onPress={() => setShortcutPage(item.key)} style={{ flex: 1, minHeight: 52, borderRadius: 10, borderWidth: 1, borderColor: '#C49343', backgroundColor: '#352047', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, paddingVertical: 7, shadowColor: '#D8AD54', shadowOpacity: 0.18, shadowRadius: 5, elevation: 3 }}>
                    <Text style={{ color: '#FFE5A1', fontSize: compact ? 9 : 10, fontWeight: '900', textAlign: 'center' }}>{item.label}</Text>
                  </TouchableOpacity>)}
                </View>
              </> : <>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
                  <TouchableOpacity onPress={() => setShortcutPage('menu')}><Text style={{ color: '#FFE49B', fontSize: 12, fontWeight: '900' }}>‹ BACK</Text></TouchableOpacity>
                  <Text style={{ color: '#FFE49B', fontSize: 13, fontWeight: '900' }}>{shortcutPage === 'history' ? 'SPIN HISTORY' : shortcutPage === 'rules' ? 'GAME RULES' : 'HIGHEST WINNER TODAY'}</Text>
                  <TouchableOpacity onPress={() => setShortcutOpen(false)}><Text style={{ color: '#FFE49B', fontSize: 20, fontWeight: '900' }}>×</Text></TouchableOpacity>
                </View>
                <ScrollView nestedScrollEnabled showsVerticalScrollIndicator persistentScrollbar contentContainerStyle={{ paddingBottom: 4 }}>
                  {shortcutPage === 'history' && (spinHistory.length ? spinHistory.map(entry => <View key={entry.id} style={{ flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderColor: '#765A87', paddingVertical: 8 }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#FFF4D9', fontSize: 11, fontWeight: '800' }}>{entry.reels}  ·  {entry.multiplier}×</Text>
                      <Text style={{ color: '#D9BD91', fontSize: 9 }}>{entry.time}  ·  Bet {entry.bet.toLocaleString('en-IN')}</Text>
                    </View>
                    <Text style={{ color: entry.win > 0 ? '#8CFFB5' : '#FFF0C2', fontSize: 11, fontWeight: '900' }}>Win {entry.win.toLocaleString('en-IN')}</Text>
                  </View>) : <Text style={{ color: '#FFF4D9', textAlign: 'center', paddingVertical: 12, fontSize: 11 }}>No spins recorded today.</Text>)}
                  {shortcutPage === 'rules' && <View style={{ gap: 6 }}>
                    {['Choose your bet using −, + or MAX.', 'Tap SPIN to roll the three symbol reels and multiplier reel.', 'A win is paid when all three symbol reels show the same symbol.', 'The matching symbol payout is multiplied by the displayed multiplier.', 'Turbo shortens the spin animation; it does not change the payout rules.'].map((rule, index) => <Text key={index} style={{ color: '#FFF4D9', fontSize: 11, lineHeight: 16 }}>{index + 1}. {rule}</Text>)}
                    <Text style={{ color: '#E8C98E', fontSize: 9, marginTop: 3 }}>Spin results are generated by the TALKZY server and shared with everyone who spins in the same one-second time slot.</Text>
                  </View>}
                  {shortcutPage === 'winner' && (dailyLeaderboard.length ? dailyLeaderboard.map((entry, index) => <View key={entry.name} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderColor: '#765A87', paddingVertical: 6, paddingHorizontal: 5 }}>
                    <View style={{ width: 29, height: 29, borderRadius: 15, borderWidth: 1, borderColor: index < 3 ? '#FFE49B' : '#A77A50', backgroundColor: index === 0 ? '#A87925' : '#503847', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
                      <Text style={{ color: '#FFF0C2', fontSize: 11, fontWeight: '900' }}>{index + 1}</Text>
                    </View>
                    <View style={{ width: 36, height: 36, borderRadius: 18, overflow: 'hidden', borderWidth: 1.5, borderColor: '#D6A04B', backgroundColor: '#A87550', alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
                      {entry.dpUri ? <Image source={{ uri: entry.dpUri }} resizeMode="cover" style={{ width: 36, height: 36 }} /> : <Text style={{ color: '#FFF0C2', fontSize: 13, fontWeight: '900' }}>{(entry.name || '?').slice(0, 1).toUpperCase()}</Text>}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: '#FFF4D9', fontSize: 12, fontWeight: '900' }}>{entry.name}</Text>
                      <Text style={{ color: '#D9BD91', fontSize: 9 }}>Talkzy ID: {entry.talkzyId || '—'}</Text>
                    </View>
                    <Text style={{ color: '#8CFFB5', fontSize: 12, fontWeight: '900' }}>{entry.totalWin.toLocaleString('en-IN')} coins</Text>
                  </View>) : <Text style={{ color: '#FFF4D9', textAlign: 'center', paddingVertical: 16, fontSize: 11 }}>No winning users recorded today yet.</Text>)}
                </ScrollView>
              </>}
            </Pressable>
          </Pressable>
        </Modal>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
          <View style={{ flex: 1, minHeight: 58, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 13, borderWidth: 1.5, borderTopColor: '#FFE7A0', borderLeftColor: '#C9944D', borderRightColor: '#986331', borderBottomColor: '#633D25', backgroundColor: '#68453F', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD36B', shadowOpacity: 0.5, shadowRadius: 8, elevation: 7 }}>
            <View pointerEvents="none" style={{ position: 'absolute', top: 1, left: 8, right: 8, height: 13, borderRadius: 12, backgroundColor: 'rgba(255,239,180,0.16)' }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minWidth: 0 }}>
              <View style={{ width: 32, height: 32, flexShrink: 0, borderRadius: 16, borderWidth: 2.5, borderColor: '#FFF0A8', backgroundColor: '#B87516', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD96A', shadowOpacity: 0.8, shadowRadius: 4, elevation: 4 }}><View style={{ width: 23, height: 23, borderRadius: 12, borderWidth: 1.5, borderColor: '#FFE9A0', backgroundColor: '#E9B83F', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#8A4C12', fontSize: 15, lineHeight: 18, fontWeight: '900', includeFontPadding: false }}>T</Text></View></View>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FFF1D7', fontSize: compact ? 17 : 20, fontWeight: '900', flexShrink: 1 }}>{balance.toLocaleString('en-IN')}</Text>
            </View>
          </View>
          <View style={{ flex: 1, minHeight: 58, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 13, borderWidth: 1.5, borderTopColor: '#FFE7A0', borderLeftColor: '#C9944D', borderRightColor: '#986331', borderBottomColor: '#633D25', backgroundColor: '#68453F', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD36B', shadowOpacity: 0.5, shadowRadius: 8, elevation: 7 }}>
            <View pointerEvents="none" style={{ position: 'absolute', top: 1, left: 8, right: 8, height: 13, borderRadius: 12, backgroundColor: 'rgba(255,239,180,0.16)' }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minWidth: 0 }}>
              <View style={{ width: 32, height: 32, flexShrink: 0, borderRadius: 16, borderWidth: 2.5, borderColor: '#FFF0A8', backgroundColor: '#B87516', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD96A', shadowOpacity: 0.8, shadowRadius: 4, elevation: 4 }}><View style={{ width: 23, height: 23, borderRadius: 12, borderWidth: 1.5, borderColor: '#FFE9A0', backgroundColor: '#E9B83F', alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: '#8A4C12', fontSize: 15, lineHeight: 18, fontWeight: '900', includeFontPadding: false }}>T</Text></View></View>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{ color: '#FFF1D7', fontSize: compact ? 17 : 20, fontWeight: '900', flexShrink: 1 }}>{todayWinningCoins.toLocaleString('en-IN')}</Text>
            </View>
          </View>
        </View>

        <View style={{ borderRadius: 13, borderWidth: 1, borderTopColor: '#FFE7A0', borderLeftColor: '#C9944D', borderRightColor: '#986331', borderBottomColor: '#633D25', padding: 4, backgroundColor: '#8A5A43', marginBottom: 7, shadowColor: '#FFD36B', shadowOpacity: 0.5, shadowRadius: 9, elevation: 7 }}>
          <View pointerEvents="none" style={{ position: 'absolute', top: 1, left: 8, right: 8, height: 17, borderRadius: 10, backgroundColor: 'rgba(255,239,180,0.12)' }} />
          <Text style={{ textAlign: 'center', color: '#F0D28B', fontSize: compact ? 13 : 15, fontWeight: '900', letterSpacing: 0.7, marginBottom: 4 }}>✦ ROYAL PAYTABLE ✦</Text>
          <View style={{ flexDirection: 'row', gap: 4, marginBottom: 4 }}>
            <PayCell title="777" symbol="777" payout="3 × 50" height={50} /><PayCell title="77" symbol="77" payout="3 × 25" height={50} /><PayCell title="7" symbol="7" payout="3 × 15" height={50} />
          </View>
          <View style={{ flexDirection: 'row', gap: 4, marginBottom: 4 }}>
            <PayCell title="BAR BAR BAR" symbol="BAR3" payout="3 × 8" height={50} /><PayCell title="BAR BAR" symbol="BAR2" payout="3 × 6" height={50} /><PayCell title="BAR" symbol="BAR1" payout="3 × 4" height={50} />
          </View>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            <PayCell title="CHERRY" emoji="🍒" payout="3 × 2" height={50} /><PayCell title="ANY 777" payout="3 × 5" height={50} /><PayCell title="ANY BAR" payout="3 × 1" height={50} />
          </View>
        </View>

        <View style={{ borderRadius: 13, borderWidth: 1, borderTopColor: '#FFE7A0', borderLeftColor: '#C9944D', borderRightColor: '#986331', borderBottomColor: '#633D25', padding: 5, backgroundColor: '#8A5A43', marginBottom: 7, shadowColor: '#FFD36B', shadowOpacity: 0.5, shadowRadius: 9, elevation: 7 }}>
          <View pointerEvents="none" style={{ position: 'absolute', top: 1, left: 8, right: 8, height: 15, borderRadius: 10, backgroundColor: 'rgba(255,239,180,0.12)' }} />
          <Text style={{ color: '#F0D28B', fontSize: compact ? 12 : 14, fontWeight: '900', letterSpacing: 0.5, textAlign: 'center', marginBottom: 4 }}>✦ MULTIPLIER ✦</Text>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {MULTIPLIERS.map((m, i) => <View key={m} style={{ flex: 1, minHeight: 36, borderRadius: 8, borderWidth: 1, borderTopColor: '#FFF0B0', borderLeftColor: '#D5A050', borderRightColor: '#986331', borderBottomColor: '#633D25', backgroundColor: '#80543C', alignItems: 'center', justifyContent: 'center', paddingVertical: 4, paddingHorizontal: 2, shadowColor: '#FFD36B', shadowOpacity: 0.55, shadowRadius: 6, elevation: 6 }}>
              <Text style={{ color: '#FFF0A8', fontSize: compact ? 12 : 14, fontWeight: '900' }}>{m}×</Text>
              <Text style={{ color: '#FFF8ED', fontSize: compact ? 6 : 7, fontWeight: '900', marginTop: 1 }}>{['DOUBLE WIN', 'TRIPLE WIN', 'FIVE TIMES', 'TEN TIMES'][i]}</Text>
            </View>)}
          </View>
        </View>

        <View style={{ borderRadius: 25, borderWidth: 3, borderTopColor: '#FFF1B5', borderLeftColor: '#D99B43', borderRightColor: '#B77A35', borderBottomColor: '#70401F', padding: 7, backgroundColor: '#A87550', marginBottom: 12, shadowColor: '#FFD66B', shadowOpacity: spinning ? 0.18 : 0.9, shadowRadius: spinning ? 4 : 18, elevation: spinning ? 5 : 14 }}>
          <View style={{ borderRadius: 19, borderWidth: 2, borderTopColor: '#FFE6A0', borderLeftColor: '#D69B55', borderRightColor: '#9D6537', borderBottomColor: '#63391F', padding: 7, backgroundColor: '#8A5A43', shadowColor: '#FFCF70', shadowOpacity: 0.35, shadowRadius: 8, elevation: 7 }}>
            <View style={{ height: 17, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginBottom: 7 }}>
              {Array.from({ length: 9 }, (_, i) => <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: i % 2 ? '#FFE6A0' : '#F5B83D', borderWidth: 1, borderColor: '#FFF8D8', opacity: spinning ? 0.22 : 1, shadowColor: '#FFD45C', shadowOpacity: spinning ? 0.08 : 1, shadowRadius: spinning ? 1 : 7, elevation: spinning ? 1 : 6 }} />)}
            </View>
            <View style={{ borderRadius: 15, borderWidth: 4, borderTopColor: '#FFE49A', borderLeftColor: '#B77A35', borderRightColor: '#B77A35', borderBottomColor: '#6E431F', padding: 5, backgroundColor: '#6B493A' }}>
              <View style={{ flexDirection: 'row', gap: 3, alignItems: 'stretch' }}>
                {reels.map((value, i) => <ReelCylinder key={i} value={value} items={REEL_SYMBOLS} spinning={spinning} stopDelay={(turboEnabled ? [1050, 1450, 1800] : [2200, 3000, 3700])[i]} width={width} />)}
                <ReelCylinder value={String(multiplier)} items={MULTIPLIERS.map(String)} spinning={spinning} stopDelay={turboEnabled ? 1800 : 3700} width={width} multiplier />
              </View>
            </View>
            <View style={{ height: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginTop: 7 }}>
              {Array.from({ length: 9 }, (_, i) => <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: i % 2 ? '#F7C85E' : '#FFF0BA', borderWidth: 1, borderColor: '#FFF0BE', opacity: spinning ? 0.22 : 1, shadowColor: '#FFD45C', shadowOpacity: spinning ? 0.08 : 1, shadowRadius: spinning ? 1 : 7, elevation: spinning ? 1 : 6 }} />)}
            </View>
          </View>
        </View>

        <Text style={{ textAlign: 'center', color: '#F0D28B', fontSize: compact ? 13 : 15, fontWeight: '900', marginTop: 1, marginBottom: 3 }}>WIN {lastWin.toLocaleString('en-IN')}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 5, marginBottom: 8 }}>
          <GoldButton onPress={() => setBet(v => Math.max(10, v - 10))} style={{ width: compact ? 29 : 32, height: 32 }}>−</GoldButton>
          <View style={{ minWidth: compact ? 72 : 84, height: 32, borderRadius: 14, borderWidth: 1.5, borderTopColor: '#FFF0B0', borderLeftColor: '#D5A050', borderRightColor: '#986331', borderBottomColor: '#633D25', backgroundColor: '#805344', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD36B', shadowOpacity: 0.55, shadowRadius: 7, elevation: 6 }}><Text style={{ color: '#FFF0C8', fontSize: compact ? 12 : 14, fontWeight: '900' }}>BET {bet}</Text></View>
          <GoldButton onPress={() => setBet(v => Math.min(50000, v + 10))} style={{ width: compact ? 38 : 44, height: 44 }}>+</GoldButton>
          <GoldButton onPress={() => setBet(Math.max(10, Math.min(50000, balance)))} style={{ minWidth: compact ? 43 : 50, height: 32, fontSize: 15 }}><Text style={{ color: C.gold2, fontSize: compact ? 13 : 15, fontWeight: '900' }}>MAX</Text></GoldButton>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TouchableOpacity onPress={() => setTurboEnabled(value => !value)} disabled={spinning} style={{ flex: 1, height: compact ? 36 : 40, borderRadius: 11, borderWidth: turboEnabled ? 2 : 1, borderTopColor: '#FFF3B5', borderLeftColor: '#D5A050', borderRightColor: '#986331', borderBottomColor: '#633D25', backgroundColor: turboEnabled ? '#C17A22' : '#68404E', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD36B', shadowOpacity: 0.58, shadowRadius: 8, elevation: 7, opacity: spinning ? 0.6 : 1 }}><Text style={{ color: '#FFE7A8', fontSize: compact ? 10 : 12, fontWeight: '900' }}>⚡ TURBO {turboEnabled ? 'ON' : 'OFF'}</Text></TouchableOpacity>
          <TouchableOpacity onPress={spinRoyal77} disabled={spinning} style={{ flex: 1.25, height: compact ? 52 : 58, borderRadius: 17, borderWidth: 3, borderTopColor: '#E8FFC8', borderLeftColor: '#A7D987', borderRightColor: '#176D4A', borderBottomColor: '#0B4A34', backgroundColor: '#1CA96E', alignItems: 'center', justifyContent: 'center', shadowColor: '#75F2B3', shadowOpacity: 0.72, shadowRadius: 12, elevation: 10, opacity: spinning ? 0.65 : 1 }}><Text style={{ color: 'white', fontSize: compact ? 18 : 23, fontWeight: '900' }}>{spinning ? 'SPINNING…' : 'SPIN ↻'}</Text></TouchableOpacity>
          <View style={{ flex: 1, height: compact ? 36 : 40, borderRadius: 11, borderWidth: 1, borderTopColor: '#FFF3B5', borderLeftColor: '#D5A050', borderRightColor: '#986331', borderBottomColor: '#633D25', backgroundColor: '#805344', alignItems: 'center', justifyContent: 'center', shadowColor: '#FFD36B', shadowOpacity: 0.55, shadowRadius: 7, elevation: 6 }}><Text style={{ color: '#FFE7A8', fontSize: compact ? 10 : 12, fontWeight: '900' }}>⟳ AUTO</Text></View>
        </View>
        </View>
      {biggestWinAmount !== null && <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.58)', zIndex: 50 }}>
        <View style={{ width: '82%', minHeight: 142, borderRadius: 22, borderWidth: 3, borderTopColor: '#FFF2B8', borderLeftColor: '#E0AD54', borderRightColor: '#A86B32', borderBottomColor: '#684020', backgroundColor: '#68453F', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 20, shadowColor: '#FFD66B', shadowOpacity: 0.9, shadowRadius: 18, elevation: 20 }}>
          <View pointerEvents="none" style={{ position: 'absolute', top: 5, left: 12, right: 12, height: 24, borderRadius: 16, backgroundColor: 'rgba(255,239,180,0.2)' }} />
          <Text style={{ color: '#FFE49B', fontSize: 23, fontWeight: '900', letterSpacing: 1, textShadowColor: '#8C4B08', textShadowRadius: 5 }}>Biggest win</Text>
          <Text style={{ color: '#FFF8EC', fontSize: 30, fontWeight: '900', marginTop: 13 }}>🪙 {biggestWinAmount.toLocaleString('en-IN')}</Text>
        </View>
      </View>}
      </View>
    </SafeAreaView>
  </Modal>;
}
