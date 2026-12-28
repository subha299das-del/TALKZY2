import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import HtmlCssIcon from './HtmlCssIcon';
import {
  ActivityIndicator, Animated, Dimensions, Image, Modal, Pressable, SafeAreaView,
  ScrollView, StatusBar, StyleSheet, Text, View
} from 'react-native';

/*
 * Native 3 Patti panel.
 * This deliberately removes the WebView/HTML message bridge entirely.
 * Round state, winning seat, hands, wallet balance and payouts remain server-authoritative.
 */
const CHIPS = [100, 1000, 10000, 50000, 100000];
const SEATS = ['A', 'B', 'C'];
const fmt = value => Number(value || 0).toLocaleString('en-IN');
const rankLabel = rank => ({ 14: 'A', 13: 'K', 12: 'Q', 11: 'J' }[Number(rank)] || String(rank));
const suitLabel = suit => ({ 1: '♠', 2: '♥', 3: '♦', 4: '♣' }[Number(suit)] || '♠');
const cardLabel = card => rankLabel(card?.rank) + suitLabel(card?.suit);


function RuleHand({ cards, label, caption, compact = false, tiny = false }) {
  return (
    <View style={[styles.ruleHand, compact && styles.ruleHandCompact, tiny && styles.ruleHandTiny]}>
      <View style={styles.ruleCards}>
        {cards.map(([rank, suit], index) => (
          <View key={index} style={styles.ruleCard}>
            <Text style={[styles.ruleCardRank, (suit === '♥' || suit === '♦') && styles.ruleRed]}>{rank}</Text>
            <Text style={[styles.ruleCardSuit, (suit === '♥' || suit === '♦') && styles.ruleRed]}>{suit}</Text>
          </View>
        ))}
      </View>
      {!!label && <View style={styles.ruleRibbon}><Text numberOfLines={1} style={styles.ruleRibbonText}>{label}</Text></View>}
      {!!caption && <Text style={styles.ruleCaption}>{caption}</Text>}
    </View>
  );
}

export default function ThreePattiPanel({ visible, onClose, onOpenWallet, balance = 0, api }) {
  const [selectedChip, setSelectedChip] = useState(100);
  const [pendingBets, setPendingBets] = useState([]);
  const [state, setState] = useState(null);
  useEffect(() => { setState(current => current ? { ...current, balance: Number(balance) || 0 } : current); }, [balance]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [now, setNow] = useState(Date.now());
  const sirenAnim = useRef(new Animated.Value(0)).current;
  const [winnerPopup, setWinnerPopup] = useState(null);
  const [spotlightSeat, setSpotlightSeat] = useState(null);
  const [revealedCardCount, setRevealedCardCount] = useState(0);
  const [revealAnimationDone, setRevealAnimationDone] = useState(false);
  const animationRound = useRef(null);
  const animationTimers = useRef([]);
  const pollBusy = useRef(false);
  const lastPopupRound = useRef(null);
  const popupTimeout = useRef(null);
  const mountedRef = useRef(false);

  const loadState = useCallback(async (showSpinner = false) => {
    if (!api || pollBusy.current || !mountedRef.current) return;
    pollBusy.current = true;
    if (showSpinner) setLoading(true);
    try {
      const result = await api('/api/games/three-patti/state');
      if (mountedRef.current) {
        setState(result || null);
        setError('');
      }
    } catch (e) {
      if (mountedRef.current) setError(e?.message || '3 Patti could not connect to the server.');
    } finally {
      pollBusy.current = false;
      if (mountedRef.current && showSpinner) setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    mountedRef.current = visible;
    if (!visible) {
      pollBusy.current = false;
      setLoading(false);
      setWinnerPopup(null);
      setSpotlightSeat(null);
      setRevealedCardCount(0);
      setRevealAnimationDone(false);
      animationRound.current = null;
      animationTimers.current.forEach(clearTimeout);
      animationTimers.current = [];
      if (popupTimeout.current) clearTimeout(popupTimeout.current);
      popupTimeout.current = null;
      return undefined;
    }
    loadState(true);
    const poll = setInterval(() => loadState(false), 900);
    const clock = setInterval(() => setNow(Date.now()), 200);
    return () => {
      mountedRef.current = false;
      clearInterval(poll);
      clearInterval(clock);
      if (popupTimeout.current) clearTimeout(popupTimeout.current);
    };
  }, [visible, loadState]);

  const round = state?.round || null;
  const phase = round?.phase || 'connecting';
  const startMs = round?.started_at ? Date.parse(round.started_at) : NaN;
  const elapsed = Number.isFinite(startMs) ? Math.max(0, (now - startMs) / 1000) : 0;
  const secondsLeft = Math.max(0, Math.ceil(30 - elapsed));
  const bettingOpen = phase === 'betting' && secondsLeft > 0;

  const sirenActive = visible && phase !== 'betting' && phase !== 'connecting';
  useEffect(() => {
    if (!sirenActive) {
      sirenAnim.stopAnimation();
      sirenAnim.setValue(0);
      return undefined;
    }
    const siren = Animated.loop(
      Animated.sequence([
        Animated.timing(sirenAnim, { toValue: 1, duration: 240, useNativeDriver: false }),
        Animated.timing(sirenAnim, { toValue: 0, duration: 240, useNativeDriver: false })
      ])
    );
    siren.start();
    return () => {
      siren.stop();
      sirenAnim.stopAnimation();
      sirenAnim.setValue(0);
    };
  }, [sirenActive, sirenAnim]);

  const sirenBorder = sirenAnim.interpolate({ inputRange: [0, 1], outputRange: ['#ff2020', '#168bff'] });
  const sirenFill = sirenAnim.interpolate({ inputRange: [0, 1], outputRange: ['#641018', '#082d68'] });
  const sirenGlow = sirenAnim.interpolate({ inputRange: [0, 1], outputRange: [8, 22] });
  const pendingBySeat = pendingBets.reduce((totals, item) => ({ ...totals, [item.seat]: (totals[item.seat] || 0) + item.amount }), {});
  const pendingTotal = pendingBets.reduce((total, item) => total + item.amount, 0);
  const myBets = state?.my_bets || {};
  const hands = state?.hands || null;
  const hasHands = !!hands;
  const winningSeat = state?.winning_seat || null;
  const roundKey = String(round?.round_id || round?.id || round?.daily_round_number || '');

  useEffect(() => {
    if (!visible || !roundKey || !hasHands || phase === 'betting' || phase === 'connecting') return;
    if (animationRound.current === roundKey) return;
    animationRound.current = roundKey;
    setSpotlightSeat(null);
    setRevealedCardCount(0);
    setRevealAnimationDone(false);
    animationTimers.current.forEach(clearTimeout);
    animationTimers.current = [];

    // Sweep a bright highlight across A, B and C, then reveal all nine cards in order.
    SEATS.forEach((seat, index) => {
      animationTimers.current.push(setTimeout(() => setSpotlightSeat(seat), index * 280));
    });
    animationTimers.current.push(setTimeout(() => setSpotlightSeat(null), 840));
    for (let cardIndex = 0; cardIndex < 9; cardIndex += 1) {
      animationTimers.current.push(setTimeout(() => setRevealedCardCount(cardIndex + 1), 900 + cardIndex * 155));
    }
    animationTimers.current.push(setTimeout(() => {
      setRevealedCardCount(9);
      setSpotlightSeat(null);
      setRevealAnimationDone(true);
    }, 900 + 9 * 155 + 80));

    return () => {
      animationTimers.current.forEach(clearTimeout);
      animationTimers.current = [];
    };
  }, [visible, roundKey, phase, hasHands]);

  const winnerHand = (hands?.[winningSeat] || []).map(cardLabel).join('  ');

  useEffect(() => {
    if (!visible || !roundKey || !winningSeat || !revealAnimationDone || !['result', 'completed'].includes(phase)) return;
    if (lastPopupRound.current === roundKey) return;
    lastPopupRound.current = roundKey;
    // Allow the two losing seats to dim before displaying the winner popup.
    const timer = setTimeout(() => {
      setWinnerPopup({ seat: winningSeat, hand: winnerHand });
      if (popupTimeout.current) clearTimeout(popupTimeout.current);
      popupTimeout.current = setTimeout(() => setWinnerPopup(null), 3000);
    }, 350);
    return () => clearTimeout(timer);
  }, [visible, roundKey, winningSeat, phase, winnerHand, revealAnimationDone]);

  const placeBet = useCallback(async seat => {
    if (!bettingOpen || !api) return;
    const amount = selectedChip;
    const optimisticId = 'pending-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
    const requestKey = '3p-' + Date.now() + '-' + Math.random().toString(36).slice(2, 12);
    // Reflect the stake instantly; the server remains authoritative and a rejected bet is rolled back.
    setPendingBets(current => [...current, { id: optimisticId, seat, amount }]);
    setError('');
    try {
      const result = await api('/api/games/three-patti/bet', {
        method: 'POST',
        body: JSON.stringify({ seat, amount, requestKey })
      });
      // Fetch canonical wallet and per-seat totals before removing the instant on-screen overlay.
      try {
        const latest = await api('/api/games/three-patti/state');
        if (mountedRef.current && latest) setState(latest);
      } catch (_) {}
      setPendingBets(current => current.filter(item => item.id !== optimisticId));
    } catch (e) {
      setPendingBets(current => current.filter(item => item.id !== optimisticId));
      setError(e?.message || 'Bet could not be placed. Please try again.');
      loadState(false);
    }
  }, [api, bettingOpen, selectedChip, loadState]);

  const loadHistory = useCallback(async () => {
    if (!api) return;
    setShowHistory(true);
    try {
      const result = await api('/api/games/three-patti/history?limit=50');
      setHistory(Array.isArray(result?.history) ? result.history : []);
    } catch (e) {
      setError(e?.message || 'Could not load bet history.');
      setHistory([]);
    }
  }, [api]);

  const leaders = useMemo(() => Array.isArray(state?.hourly_winners) ? state.hourly_winners.slice(0, 3) : [], [state?.hourly_winners]);
  const modalHeight = Math.round(Dimensions.get('window').height * 0.70); // 70% of the visible app screen

  const renderSeat = seat => {
    const cards = hands?.[seat] || [];
    const isWinner = !!winningSeat && winningSeat === seat;
    const isLoser = !!winningSeat && winningSeat !== seat;
    return (
      <View key={seat} style={[styles.seat, spotlightSeat === seat && styles.seatSweep]}>
        <View style={[styles.cards, spotlightSeat === seat && styles.seatSpotlight]}>
          {[0, 1, 2].map(index => {
            const card = cards[index];
            const globalCardIndex = SEATS.indexOf(seat) * 3 + index;
            const isRevealed = globalCardIndex < revealedCardCount;
            const shouldDim = revealAnimationDone && !!winningSeat && winningSeat !== seat;
            return (
              <View key={index} style={[styles.card, isRevealed && card && styles.faceCard, shouldDim && styles.dimCard, revealAnimationDone && isWinner && styles.winningCard]}>
                <Text style={[styles.cardText, isRevealed && card && (Number(card.suit) === 2 || Number(card.suit) === 3) && styles.redCardText]}>
                  {isRevealed && card ? cardLabel(card) : '✦'}
                </Text>
              </View>
            );
          })}
        </View>
        <View style={[styles.chair, spotlightSeat === seat && styles.chairSpotlight, isWinner && revealAnimationDone && styles.winnerChair]}>
          <Text style={styles.chairText}>{seat}</Text>
        </View>
        <View style={styles.betTotalBox}>
          <Text style={styles.potText}>Pot</Text>
          <Text style={styles.potValue}>{fmt(state?.pot_by_seat?.[seat] || 0)}</Text>
          <View style={styles.betDivider} />
          <Text style={styles.myBetText}>You: {fmt(Number(myBets[seat] || 0) + Number(pendingBySeat[seat] || 0))}</Text>
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <SafeAreaView style={styles.backdrop}>
        <StatusBar barStyle="light-content" backgroundColor="#160c27" />
        <View style={[styles.sheet, { height: modalHeight }]}>
          <View style={styles.header}>
            <Pressable onPress={loadHistory} style={styles.headerButton}><HtmlCssIcon name="history" size={22} color="#F7D98B" /></Pressable>
            <Text style={styles.logo}>3 PATTI</Text>
            <Pressable onPress={() => setShowRules(true)} style={styles.headerButton}><HtmlCssIcon name="info" size={22} color="#F7D98B" /></Pressable>
            <Pressable onPress={onClose} style={styles.headerButton}><Text style={styles.headerButtonText}>×</Text></Pressable>
          </View>

          <View style={styles.summary}>
            <Text style={styles.today}>🏆 Today’s Win  <Text style={styles.gold}>{fmt(state?.today_winning || 0)}</Text></Text>
            <Text style={styles.roundHeader}>ROUND {round?.daily_round_number ?? '—'}</Text>
            <View style={styles.leaders}>
              {leaders.map(item => (
                <View key={item.user_id} style={styles.leader}>
                  {item.avatar_url
                    ? <Image source={{ uri: item.avatar_url }} style={styles.leaderAvatar} />
                    : <View style={styles.leaderAvatarFallback}><Text style={styles.leaderInitial}>{String(item.display_name || 'U').trim().charAt(0).toUpperCase()}</Text></View>}
                  <Text numberOfLines={1} style={styles.leaderName}>{item.display_name || 'Player'}</Text>
                  <Text numberOfLines={1} style={styles.leaderCoins}>{fmt(item.total_won || 0)} coins</Text>
                </View>
              ))}
            </View>
            <Text style={styles.online}>● Online  {fmt(state?.total_online || 0)}</Text>
          </View>

          <View style={styles.progressTrack}><View style={[styles.progressFill, { width: (Math.max(0, Math.min(1, secondsLeft / 30)) * 100) + '%' }]} /></View>

          <ScrollView style={styles.gameScroll} contentContainerStyle={styles.gameContent} bounces={false}>
            <View style={styles.tableStage}>
              <View style={styles.tableOuter}>
                <View style={styles.tableInner}>
                  <Animated.View style={[styles.timerCircle, sirenActive && { borderColor: sirenBorder, backgroundColor: sirenFill, shadowColor: sirenBorder, shadowOpacity: 1, shadowRadius: sirenGlow, elevation: 18 }]}>
                    <Text style={styles.phase}>{String(phase).toUpperCase()}</Text>
                    <Text style={styles.timerText}>{phase === 'betting' ? secondsLeft : phase === 'revealing' ? '2.5' : phase === 'highlight' ? '1' : '—'}</Text>
                  </Animated.View>
                  <View style={styles.seats}>{SEATS.map(renderSeat)}</View>
                </View>
              </View>
            </View>
            <View style={styles.betActions}>{SEATS.map(seat => (
              <Pressable key={seat} disabled={!bettingOpen} onPress={() => placeBet(seat)}
                style={({ pressed }) => [styles.betButton, !bettingOpen && styles.disabledButton, pressed && bettingOpen && styles.pressed]}>
                <Text style={styles.betButtonText}>BET AMOUNT</Text>
              </Pressable>
            ))}</View>
            <View style={styles.walletRow}>
              <Pressable accessibilityRole="button" accessibilityLabel="Open Wallet" onPress={onOpenWallet} style={styles.walletBox}>
                <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={styles.walletAmount}>🪙 {fmt(Math.max(0, Number((Number(state?.balance) > 0 || Number(balance) === 0) ? state?.balance : balance) - pendingTotal))}</Text>
                <Text style={styles.walletLabel}>My Coins</Text>
              </Pressable>
              <View style={styles.chips}>
                {CHIPS.map(amount => (
                  <Pressable key={amount} onPress={() => setSelectedChip(amount)} style={[styles.chip, styles['chip' + amount], selectedChip === amount && styles.selectedChip]}>
                    <Text style={styles.chipText}>{amount >= 1000 ? (amount / 1000) + 'K' : amount}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <Text style={styles.hint}>{bettingOpen ? 'Select a chip, then tap seat A, B or C.' : 'Betting is closed. The next round starts automatically.'}</Text>
            {!!error && <Text style={styles.error}>{error}</Text>}
            {loading && !state && <View style={styles.loading}><ActivityIndicator color="#ffe08a" /><Text style={styles.loadingText}>Connecting to 3 Patti…</Text></View>}
          </ScrollView>

          {showHistory && (
            <View style={styles.overlay}>
              <View style={styles.dialog}>
                <Text style={styles.dialogTitle}>BET HISTORY</Text>
                <ScrollView style={{ maxHeight: 260 }}>
                  {history.length ? history.map(row => {
                    const related = row.talkzy_three_patti_rounds || {};
                    return <Text key={row.id} style={styles.historyRow}>Round {related.daily_round_number || '—'} · Seat {row.seat} · {fmt(row.amount)} · {related.winning_seat ? 'Winner ' + related.winning_seat : 'Pending'}</Text>;
                  }) : <Text style={styles.dialogBody}>No bets recorded yet.</Text>}
                </ScrollView>
                <Pressable onPress={() => setShowHistory(false)} style={styles.dialogButton}><Text style={styles.dialogButtonText}>CLOSE</Text></Pressable>
              </View>
            </View>
          )}
          {showRules && (
            <View style={styles.rulesScreen}>
              <View style={styles.rulesHeader}>
                <Pressable onPress={() => setShowRules(false)} style={styles.rulesBack}>
                  <HtmlCssIcon name="back" size={22} color="#F7D98B" />
                </Pressable>
                <Text style={styles.rulesHeaderTitle}>Rules</Text>
                <View style={styles.rulesBackSpacer} />
              </View>
              <ScrollView style={styles.rulesScroll} contentContainerStyle={styles.rulesContent} showsVerticalScrollIndicator={false}>
                <Text style={styles.rulesIntro}>1. A, B and C will each get 3 cards. The biggest hand is the winner and win 2.9x your chaal.</Text>

                <Text style={styles.rulesSectionTitle}>2. Hand Ranking.</Text>
                <View style={styles.ruleHandsGrid}>
                  <RuleHand label="Trail" caption="3 same rank cards" cards={[['A','♦'],['A','♣'],['A','♠']]} />
                  <RuleHand label="Pure Sequence" caption="3 consecutive cards of same suit" cards={[['A','♠'],['K','♠'],['Q','♠']]} />
                  <RuleHand label="Color" caption="3 cards of the same suit" cards={[['A','♠'],['K','♠'],['J','♠']]} />
                  <RuleHand label="Sequence" caption="Consecutive cards of different suits" cards={[['A','♣'],['K','♥'],['Q','♠']]} />
                  <RuleHand label="Pair" caption="2 same rank cards" cards={[['A','♥'],['A','♣'],['K','♥']]} />
                  <RuleHand label="High Card" caption="Not sequence/same suit/same rank" cards={[['A','♠'],['K','♠'],['J','♦']]} />
                </View>

                <Text style={styles.rulesParagraph}>3. When hands have the same ranking, the highest card value wins: A &gt; K &gt; Q &gt; J &gt; 10 &gt; 9 &gt; ... &gt; 3 &gt; 2</Text>
                <View style={styles.rulesCompareRow}>
                  <RuleHand compact cards={[['A','♣'],['K','♣'],['Q','♣']]} />
                  <Text style={styles.rulesGreater}>&gt;</Text>
                  <RuleHand compact cards={[['4','♠'],['3','♣'],['2','♠']]} />
                </View>

                <Text style={styles.rulesParagraph}>4. When hands have the same ranking and card values, the suit order decides the winner: ♠ &gt; ♥ &gt; ♣ &gt; ♦</Text>
                <View style={styles.rulesSuitRow}>
                  <RuleHand compact cards={[['A','♠'],['K','♠'],['Q','♠']]} />
                  <Text style={styles.rulesGreater}>&gt;</Text>
                  <RuleHand compact cards={[['A','♥'],['K','♥'],['Q','♥']]} />
                  <Text style={styles.rulesGreater}>&gt;</Text>
                  <RuleHand compact cards={[['A','♣'],['K','♣'],['Q','♣']]} />
                  <Text style={styles.rulesGreater}>&gt;</Text>
                  <RuleHand compact cards={[['A','♦'],['K','♦'],['J','♦']]} />
                </View>

                <Text style={styles.rulesIntro}>5. This game has nothing to do with Google or Apple Inc. (AAPL).</Text>
              </ScrollView>
            </View>
          )}
          {!!winnerPopup && (
            <View style={styles.overlay}>
              <View style={styles.dialog}>
                <Text style={styles.dialogTitle}>SEAT {winnerPopup.seat} WINS!</Text>
                <Text style={styles.dialogBody}>{winnerPopup.hand}{'\n'}Payout: 2.9×</Text>

              </View>
            </View>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.42)', justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { width: '100%', overflow: 'hidden', borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: 1.5, borderColor: '#d9a84e', backgroundColor: '#160c27', elevation: 20 },
  header: { height: 43, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, backgroundColor: '#1c102d' },
  logo: { flex: 1, textAlign: 'center', color: '#ffe08a', fontSize: 23, fontWeight: '900', letterSpacing: 1.2 },
  headerButton: { minWidth: 34, height: 32, borderRadius: 7, borderWidth: 1, borderColor: '#d77b9d', backgroundColor: '#681536', alignItems: 'center', justifyContent: 'center', marginHorizontal: 2 },
  headerButtonText: { color: '#fff', fontSize: 18, fontWeight: '900' },
  summary: { paddingHorizontal: 10, paddingTop: 4, paddingBottom: 2 },
  today: { alignSelf: 'flex-start', color: '#fff', backgroundColor: '#241336', borderColor: '#65457c', borderWidth: 1, borderRadius: 7, paddingHorizontal: 7, paddingVertical: 4, fontSize: 10, overflow: 'hidden' },
  gold: { color: '#ffe05d', fontWeight: '900' },
  roundHeader: { alignSelf: 'center', color: '#ffe45b', fontSize: 12, fontWeight: '900', marginTop: 2, marginBottom: 1 },
  leaders: { flexDirection: 'row', justifyContent: 'space-around', minHeight: 70 },
  leader: { width: '32%', alignItems: 'center', paddingVertical: 2 },
  leaderAvatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: '#ffe08a', backgroundColor: '#39234d' },
  leaderAvatarFallback: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: '#ffe08a', backgroundColor: '#39234d', alignItems: 'center', justifyContent: 'center' },
  leaderInitial: { color: '#ffe08a', fontSize: 20, fontWeight: '900' },
  leaderName: { color: '#fff', fontSize: 9, maxWidth: '95%', marginTop: 2 },
  leaderCoins: { color: '#ffe08a', fontSize: 9, fontWeight: '900', maxWidth: '98%' },
  online: { textAlign: 'right', color: '#cdbbe3', fontSize: 9, marginTop: -1 },
  progressTrack: { height: 4, marginHorizontal: 10, backgroundColor: '#38234a', borderRadius: 5, overflow: 'hidden' },
  progressFill: { height: 4, backgroundColor: '#ffe45b' },
  gameScroll: { flex: 1 },
  gameContent: { flexGrow: 1, paddingBottom: 7 },
  tableStage: { height: 218, marginTop: 18, marginHorizontal: -7, justifyContent: 'center' },
  tableOuter: { flex: 1, borderRadius: 130, borderWidth: 8, borderColor: '#10131d', backgroundColor: '#022f2a', padding: 5, shadowColor: '#00ffd0', shadowOpacity: 0.35, shadowRadius: 12, elevation: 10 },
  tableInner: { flex: 1, borderRadius: 120, borderWidth: 2, borderColor: '#20dca5', backgroundColor: '#07835f', justifyContent: 'flex-end', paddingTop: 42, paddingBottom: 7, overflow: 'visible' },
  timerCircle: { position: 'absolute', zIndex: 3, top: -34, alignSelf: 'center', width: 68, height: 68, borderRadius: 34, borderWidth: 4, borderColor: '#ffe45b', backgroundColor: '#7b20a5', alignItems: 'center', justifyContent: 'center', shadowColor: '#ffe45b', shadowOpacity: 0.65, shadowRadius: 8, elevation: 12 },
  phase: { color: '#fff0b0', fontSize: 6, fontWeight: '900' },
  timerText: { color: '#ffe68a', fontSize: 25, fontWeight: '900', lineHeight: 27 },
  seats: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', flex: 1 },
  seat: { width: '32%', alignItems: 'center', justifyContent: 'flex-end', minHeight: 145 },
  cards: { height: 69, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 3, borderRadius: 9, borderWidth: 2, borderColor: 'transparent', paddingHorizontal: 3 },
  seatSweep: { backgroundColor: 'rgba(255,235,75,0.10)', borderRadius: 12, shadowColor: '#fff36a', shadowOpacity: 1, shadowRadius: 14, elevation: 14 },
  seatSpotlight: { borderColor: '#fff36a', backgroundColor: 'rgba(255,235,75,0.30)', shadowColor: '#fff36a', shadowOpacity: 1, shadowRadius: 15, elevation: 15 },
  chairSpotlight: { borderColor: '#fff36a', backgroundColor: '#e6a91b', shadowColor: '#fff36a', shadowOpacity: 1, shadowRadius: 14, elevation: 14, transform: [{ scale: 1.12 }] },
  card: { width: 40, height: 60, marginHorizontal: -1, borderWidth: 1.5, borderColor: '#f7d5dc', borderRadius: 6, backgroundColor: '#a51c42', alignItems: 'center', justifyContent: 'center' },
  faceCard: { backgroundColor: '#fff' },
  dimCard: { opacity: 0.25 },
  winningCard: { borderColor: '#ffe45b', borderWidth: 2 },
  cardText: { color: '#17111c', fontSize: 13, fontWeight: '900' },
  redCardText: { color: '#d21d37' },
  chair: { width: 48, height: 49, borderWidth: 4, borderColor: '#ff7ee5', borderRadius: 15, backgroundColor: '#a900ad', alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  winnerChair: { borderColor: '#ffe45b', backgroundColor: '#a56a08' },
  chairText: { color: '#fff', fontSize: 22, fontWeight: '900' },
  betTotalBox: { width: '95%', minHeight: 42, marginTop: 4, paddingHorizontal: 3, paddingVertical: 3, borderRadius: 7, borderWidth: 1, borderColor: '#6be3b7', backgroundColor: 'rgba(0,55,43,0.72)', alignItems: 'center', justifyContent: 'center' },
  potText: { color: '#e5fff5', fontSize: 8 },
  potValue: { color: '#fff', fontSize: 10, fontWeight: '900' },
  betDivider: { width: '88%', height: 1, backgroundColor: 'rgba(160,255,220,0.35)', marginVertical: 2 },
  myBetText: { color: '#fff', fontSize: 9, fontWeight: '700' },
  betActions: { flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', marginHorizontal: 8, marginTop: 4, gap: 8 },
  betButton: { flex: 1, paddingVertical: 8, borderRadius: 8, borderWidth: 2, borderColor: '#ffca3b', backgroundColor: '#c20b36', alignItems: 'center', shadowColor: '#ffca3b', shadowOpacity: 0.28, shadowRadius: 4, elevation: 3 },
  betButtonText: { color: '#fff', fontSize: 9, fontWeight: '900' },
  disabledButton: { opacity: 0.42 },
  pressed: { opacity: 0.7 },
  walletRow: { minHeight: 61, marginHorizontal: 7, marginTop: 5, borderWidth: 1, borderColor: '#61427c', borderRadius: 12, backgroundColor: '#211333', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 5, gap: 3 },
  walletBox: { minWidth: 112, maxWidth: 150, flexShrink: 1, paddingHorizontal: 8, paddingVertical: 7, borderWidth: 1, borderColor: '#75528f', borderRadius: 7, backgroundColor: '#160d2b' },
  walletAmount: { color: '#ffe08a', fontSize: 14, fontWeight: '900', includeFontPadding: true },
  walletLabel: { color: '#fff', fontSize: 10, fontWeight: '700' },
  chips: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  chip: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderStyle: 'dashed', borderColor: '#b9f9ff', alignItems: 'center', justifyContent: 'center' },
  chip100: { backgroundColor: '#0878a5' },
  chip1000: { backgroundColor: '#168d38' },
  chip10000: { backgroundColor: '#0753ae' },
  chip50000: { backgroundColor: '#d45b12' },
  chip100000: { backgroundColor: '#a40028' },
  selectedChip: { borderColor: '#ffe45b', borderStyle: 'solid', borderWidth: 3, transform: [{ scale: 1.08 }] },
  chipText: { color: '#fff', fontSize: 8, fontWeight: '900' },
  hint: { color: '#d7c4ed', textAlign: 'center', fontSize: 9, paddingTop: 5 },
  error: { color: '#ff9cae', textAlign: 'center', fontSize: 10, paddingHorizontal: 8, paddingVertical: 3 },
  loading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 8 },
  loadingText: { color: '#fff', fontSize: 10, marginLeft: 7 },
  rulesScreen: { ...StyleSheet.absoluteFillObject, zIndex: 30, backgroundColor: '#fff' },
  rulesHeader: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, backgroundColor: '#1b1b1b' },
  rulesBack: { width: 42, height: 48, justifyContent: 'center' },
  rulesBackText: { color: '#fff', fontSize: 42, lineHeight: 46, fontWeight: '300' },
  rulesBackSpacer: { width: 42 },
  rulesHeaderTitle: { color: '#fff', fontSize: 20, fontWeight: '700' },
  rulesScroll: { flex: 1, backgroundColor: '#fff' },
  rulesContent: { paddingHorizontal: 15, paddingTop: 20, paddingBottom: 28 },
  rulesIntro: { color: '#222', fontSize: 14, lineHeight: 19, fontWeight: '700', marginBottom: 24 },
  rulesSectionTitle: { color: '#222', fontSize: 14, lineHeight: 19, fontWeight: '700', marginBottom: 10 },
  ruleHandsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 26 },
  ruleHand: { width: '32%', alignItems: 'center', marginBottom: 18 },
  ruleCards: { height: 57, width: '100%', flexDirection: 'row', justifyContent: 'center', alignItems: 'stretch', borderWidth: 2, borderColor: '#bd914e', borderRadius: 8, padding: 3, backgroundColor: '#fff' },
  ruleCard: { flex: 1, borderRightWidth: 1, borderRightColor: '#ddd', paddingLeft: 2, paddingTop: 1 },
  ruleCardRank: { color: '#151515', fontSize: 19, lineHeight: 21, fontWeight: '700' },
  ruleCardSuit: { color: '#151515', fontSize: 17, lineHeight: 18, fontWeight: '700' },
  ruleRed: { color: '#d51f32' },
  ruleRibbon: { marginTop: -20, width: '100%', minHeight: 20, paddingHorizontal: 2, justifyContent: 'center', alignItems: 'center', backgroundColor: '#c91d2d', borderTopWidth: 2, borderBottomWidth: 2, borderColor: '#e8a74b', transform: [{ skewY: '-2deg' }] },
  ruleRibbonText: { color: '#ffe45b', fontSize: 10, lineHeight: 14, fontWeight: '800' },
  ruleCaption: { color: '#555', fontSize: 11, lineHeight: 15, textAlign: 'center', marginTop: 8, minHeight: 32 },
  rulesParagraph: { color: '#222', fontSize: 14, lineHeight: 19, fontWeight: '700', marginTop: 10, marginBottom: 12 },
  rulesCompareRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 28 },
  rulesGreater: { color: '#222', fontSize: 26, fontWeight: '500' },
  ruleHandCompact: { width: 106, marginBottom: 0 },
  ruleHandCompact: { width: 106, marginBottom: 0 },
  rulesSuitRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 },
  rulesSuitRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 },
  overlay: { ...StyleSheet.absoluteFillObject, zIndex: 20, backgroundColor: 'rgba(0,0,0,0.78)', alignItems: 'center', justifyContent: 'center', padding: 15 },
  dialog: { width: '100%', maxHeight: '85%', padding: 14, borderRadius: 14, borderWidth: 2, borderColor: '#d9a84e', backgroundColor: '#241336' },
  dialogTitle: { color: '#ffe08a', fontSize: 18, fontWeight: '900', textAlign: 'center', marginBottom: 10 },
  dialogBody: { color: '#fff', fontSize: 12, lineHeight: 19, textAlign: 'center' },
  historyRow: { color: '#fff', fontSize: 11, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#6a4a7c' },
  dialogButton: { alignSelf: 'center', marginTop: 14, paddingHorizontal: 24, paddingVertical: 9, borderRadius: 7, backgroundColor: '#c87919', borderWidth: 1, borderColor: '#ffe08a' },
  dialogButtonText: { color: '#301600', fontSize: 11, fontWeight: '900' }
});
