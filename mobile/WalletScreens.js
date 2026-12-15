import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Text, TextInput, TouchableOpacity, View } from 'react-native';

const GOLD = '#FFD27A';
const DIAMOND = '#8EDBFF';
const MUTED = '#9CA9C9';

function money(value, currency = 'INR') {
  const amount = Number(value || 0);
  try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount); }
  catch { return amount.toLocaleString('en-IN') + ' ' + currency; }
}
function dateLabel(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}
function amountLabel(value) {
  const n = Number(value || 0);
  return (n > 0 ? '+' : '') + n.toLocaleString('en-IN');
}

export default function WalletScreens({ screen, setScreen, onBack, supabase, api, userId, walletBalance, diamondBalance, setWalletBalance, setDiamondBalance }) {
  const [historyTab, setHistoryTab] = useState('coins');
  const [coinRows, setCoinRows] = useState([]);
  const [diamondRows, setDiamondRows] = useState([]);
  const [rechargeRows, setRechargeRows] = useState([]);
  const [rechargePage, setRechargePage] = useState(0);
  const [rechargeHasMore, setRechargeHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [convertAmount, setConvertAmount] = useState('');
  const [converting, setConverting] = useState(false);
  const [conversionRequestId, setConversionRequestId] = useState('');

  useEffect(() => {
    let active = true;
    if (!userId || !['wallet', 'walletGold', 'walletDiamond'].includes(screen)) return undefined;
    Promise.all([
      supabase.from('talkzy_wallets').select('balance').eq('user_id', userId).maybeSingle(),
      supabase.from('talkzy_diamond_wallets').select('balance').eq('user_id', userId).maybeSingle()
    ]).then(([coins, diamonds]) => {
      if (!active) return;
      if (!coins.error) setWalletBalance?.(Number(coins.data?.balance || 0));
      if (!diamonds.error) setDiamondBalance?.(Number(diamonds.data?.balance || 0));
    }).catch(() => {});
    return () => { active = false; };
  }, [screen, userId, supabase, setWalletBalance, setDiamondBalance]);

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      if (screen !== 'walletHistory' || !userId) return;
      setLoading(true); setError('');
      try {
        const [coins, diamonds] = await Promise.all([
          supabase.from('talkzy_coin_ledger').select('id,amount,balance_after,event_type,note,created_at').eq('user_id', userId).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(7000),
          supabase.from('talkzy_diamond_ledger').select('id,amount,balance_after,event_type,note,created_at').eq('user_id', userId).order('created_at', { ascending: false }).order('id', { ascending: false }).limit(7000)
        ]);
        if (coins.error) throw coins.error;
        if (diamonds.error) throw diamonds.error;
        if (!active) return;
        setCoinRows(coins.data || []); setDiamondRows(diamonds.data || []);
      } catch (e) { if (active) setError(e.message || 'Could not load wallet history.'); }
      finally { if (active) setLoading(false); }
    }
    loadHistory();
    return () => { active = false; };
  }, [screen, userId, supabase]);

  async function loadRechargePage(reset = false) {
    if (!userId || loadingMore) return;
    const page = reset ? 0 : rechargePage;
    setLoadingMore(true); setError('');
    try {
      const from = page * 500;
      const { data, error: queryError } = await supabase.from('talkzy_recharge_history')
        .select('id,coins,amount_paid,currency,payment_provider,provider_order_id,provider_payment_id,status,created_at')
        .eq('user_id', userId).order('created_at', { ascending: false }).order('id', { ascending: false })
        .range(from, from + 499);
      if (queryError) throw queryError;
      const rows = data || [];
      setRechargeRows(current => reset ? rows : [...current, ...rows]);
      setRechargePage(page + 1);
      setRechargeHasMore(rows.length === 500);
    } catch (e) { setError(e.message || 'Could not load recharge history.'); }
    finally { setLoadingMore(false); }
  }

  useEffect(() => {
    if (screen !== 'walletRecharge' || !userId) return;
    setRechargeRows([]); setRechargePage(0); setRechargeHasMore(true);
    loadRechargePage(true);
  }, [screen, userId]);

  async function convertDiamonds() {
    const amount = Number(String(convertAmount).replace(/,/g, '').trim());
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      Alert.alert('Invalid amount', 'Enter the whole number of diamonds you want to convert.');
      return;
    }
    if (amount > Number(diamondBalance || 0)) {
      Alert.alert('Insufficient diamonds', 'Your available balance is ' + Number(diamondBalance || 0).toLocaleString('en-IN') + ' diamonds.');
      return;
    }
    if (converting) return;
    setConverting(true);
    try {
      const requestId = conversionRequestId || 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => { const r = Math.random() * 16 | 0; return (ch === 'x' ? r : (r & 3 | 8)).toString(16); });
      if (!conversionRequestId) setConversionRequestId(requestId);
      const result = await api('/api/wallet/convert-diamonds', {
        method: 'POST',
        body: JSON.stringify({ diamonds: amount, request_id: requestId })
      });
      setDiamondBalance?.(Number(result.diamond_balance));
      setWalletBalance?.(Number(result.coin_balance));
      setConvertAmount('');
      setConversionRequestId('');
      Alert.alert('Conversion successful', amount.toLocaleString('en-IN') + ' Diamonds converted into ' + amount.toLocaleString('en-IN') + ' Gold Coins.');
    } catch (e) {
      Alert.alert('Conversion failed', e.message || 'Please try again.');
    } finally {
      setConverting(false);
    }
  }

  const title = screen === 'walletGold' ? 'Gold Coins' : 'Diamonds';
  const balance = screen === 'walletGold' ? walletBalance : diamondBalance;
  const color = screen === 'walletGold' ? GOLD : DIAMOND;
  const isHistory = screen === 'walletHistory';
  const isRecharge = screen === 'walletRecharge';
  const rows = historyTab === 'coins' ? coinRows : diamondRows;

  const header = (name, back = onBack) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 18 }}>
      <TouchableOpacity onPress={back} style={{ paddingRight: 13, paddingVertical: 4 }}><Text style={{ color: '#F5F6FF', fontSize: 27 }}>‹</Text></TouchableOpacity>
      <Text style={{ color: '#F5F6FF', fontSize: 19, fontWeight: '900' }}>{name}</Text>
    </View>
  );
  const rowCard = (item, kind) => {
    const positive = Number(item.amount ?? item.coins ?? 0) >= 0;
    const value = kind === 'recharge' ? Number(item.coins || 0).toLocaleString('en-IN') + ' coins' : amountLabel(item.amount);
    return (
      <View key={item.id} style={{ backgroundColor: '#141B2B', borderColor: '#293453', borderWidth: 1, borderRadius: 12, padding: 13, marginBottom: 9 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text numberOfLines={1} style={{ color: '#F5F6FF', fontSize: 12, fontWeight: '800', flex: 1, marginRight: 8 }}>{kind === 'recharge' ? 'Recharge' : (item.note || String(item.event_type || 'Wallet transaction').replace(/_/g, ' '))}</Text>
          <Text style={{ color: kind === 'recharge' ? GOLD : (positive ? '#65D6A5' : '#FF8295'), fontSize: 13, fontWeight: '900' }}>{value}</Text>
        </View>
        <Text style={{ color: MUTED, fontSize: 10, marginTop: 7 }}>{dateLabel(item.created_at)}</Text>
        {kind === 'recharge' ? <Text style={{ color: MUTED, fontSize: 10, marginTop: 5 }}>{money(item.amount_paid, item.currency || 'INR')} · {item.status || 'Status unavailable'}{item.payment_provider ? ' · ' + item.payment_provider : ''}</Text> : <Text style={{ color: MUTED, fontSize: 10, marginTop: 5 }}>Balance after: {Number(item.balance_after || 0).toLocaleString('en-IN')}</Text>}
      </View>
    );
  };

  if (screen === 'wallet') return (
    <View>
      {header('Wallet')}
      <View style={{ backgroundColor: '#141B2B', borderColor: '#293453', borderWidth: 1, borderRadius: 16, padding: 17, marginBottom: 12 }}>
        <Text style={{ color: MUTED, fontSize: 11, fontWeight: '700' }}>TOTAL GOLD COINS</Text>
        <Text style={{ color: GOLD, fontSize: 27, fontWeight: '900', marginTop: 7 }}>{Number(walletBalance || 0).toLocaleString('en-IN')} 🪙</Text>
        <TouchableOpacity onPress={() => setScreen('walletGold')} style={{ marginTop: 13, alignSelf: 'flex-start', backgroundColor: '#2B2A35', borderRadius: 18, paddingHorizontal: 15, paddingVertical: 8 }}><Text style={{ color: GOLD, fontWeight: '800', fontSize: 11 }}>View coin wallet ›</Text></TouchableOpacity>
      </View>
      <View style={{ backgroundColor: '#141B2B', borderColor: '#293453', borderWidth: 1, borderRadius: 16, padding: 17, marginBottom: 12 }}>
        <Text style={{ color: MUTED, fontSize: 11, fontWeight: '700' }}>TOTAL DIAMONDS</Text>
        <Text style={{ color: DIAMOND, fontSize: 27, fontWeight: '900', marginTop: 7 }}>{Number(diamondBalance || 0).toLocaleString('en-IN')} 💎</Text>
        <TouchableOpacity onPress={() => setScreen('walletDiamond')} style={{ marginTop: 13, alignSelf: 'flex-start', backgroundColor: '#1D303D', borderRadius: 18, paddingHorizontal: 15, paddingVertical: 8 }}><Text style={{ color: DIAMOND, fontWeight: '800', fontSize: 11 }}>View diamond wallet ›</Text></TouchableOpacity>
      </View>
      <TouchableOpacity onPress={() => setScreen('walletHistory')} style={{ backgroundColor: '#141B2B', borderColor: '#293453', borderWidth: 1, borderRadius: 13, padding: 16, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: '#F5F6FF', fontWeight: '800' }}>Coin & Diamond History</Text><Text style={{ color: MUTED, fontSize: 18 }}>›</Text></TouchableOpacity>
      <TouchableOpacity onPress={() => setScreen('walletRecharge')} style={{ backgroundColor: '#141B2B', borderColor: '#293453', borderWidth: 1, borderRadius: 13, padding: 16, flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ color: '#F5F6FF', fontWeight: '800' }}>Recharge History · Lifetime</Text><Text style={{ color: MUTED, fontSize: 18 }}>›</Text></TouchableOpacity>
    </View>
  );

  if (screen === 'walletGold' || screen === 'walletDiamond') return (
    <View>
      {header(title)}
      <View style={{ backgroundColor: '#141B2B', borderColor: color, borderWidth: 1, borderRadius: 16, padding: 22, alignItems: 'center', marginBottom: 14 }}>
        <Text style={{ fontSize: 38 }}>{screen === 'walletGold' ? '🪙' : '💎'}</Text>
        <Text style={{ color, fontSize: 16, fontWeight: '900', marginTop: 7 }}>{title}</Text>
        <Text style={{ color: '#F5F6FF', fontSize: 30, fontWeight: '900', marginTop: 12 }}>{Number(balance || 0).toLocaleString('en-IN')}</Text>
      </View>
      {screen === 'walletDiamond' ? (
        <View style={{ backgroundColor: '#141B2B', borderColor: '#34536A', borderWidth: 1, borderRadius: 14, padding: 15, marginBottom: 12 }}>
          <Text style={{ color: DIAMOND, fontSize: 13, fontWeight: '900' }}>Convert Diamonds to Gold Coins</Text>
          <Text style={{ color: MUTED, fontSize: 11, marginTop: 6 }}>Exchange rate: 1 Diamond = 1 Gold Coin</Text>
          <TextInput
            value={convertAmount}
            onChangeText={value => setConvertAmount(value.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            placeholder="Enter diamonds"
            placeholderTextColor="#75829D"
            editable={!converting}
            style={{ color: '#F5F6FF', backgroundColor: '#0D1422', borderWidth: 1, borderColor: '#293453', borderRadius: 10, paddingHorizontal: 13, paddingVertical: 12, marginTop: 12, fontSize: 15 }}
          />
          <Text style={{ color: MUTED, fontSize: 10, marginTop: 7 }}>You receive {Number(convertAmount || 0).toLocaleString('en-IN')} Gold Coins.</Text>
          <TouchableOpacity disabled={converting || !convertAmount || Number(convertAmount) <= 0} onPress={convertDiamonds} style={{ marginTop: 12, backgroundColor: converting || !convertAmount || Number(convertAmount) <= 0 ? '#41485A' : '#24516A', borderRadius: 10, padding: 13, alignItems: 'center' }}>
            {converting ? <ActivityIndicator color="#FFFFFF" /> : <Text style={{ color: '#FFFFFF', fontWeight: '900' }}>Convert to Gold Coins</Text>}
          </TouchableOpacity>
        </View>
      ) : null}
      <TouchableOpacity onPress={() => { setHistoryTab(screen === 'walletGold' ? 'coins' : 'diamonds'); setScreen('walletHistory'); }} style={{ backgroundColor: '#141B2B', borderRadius: 12, borderWidth: 1, borderColor: '#293453', padding: 15 }}><Text style={{ color: '#F5F6FF', fontWeight: '800' }}>View {screen === 'walletGold' ? 'Coin' : 'Diamond'} History ›</Text></TouchableOpacity>
      {screen === 'walletGold' ? <TouchableOpacity onPress={() => setScreen('walletRecharge')} style={{ marginTop: 10, backgroundColor: '#2A2440', borderRadius: 12, padding: 15 }}><Text style={{ color: GOLD, fontWeight: '900' }}>Recharge ›</Text></TouchableOpacity> : null}
    </View>
  );

  if (isHistory) return (
    <View style={{ flex: 1 }}>
      {header('History')}
      <View style={{ flexDirection: 'row', backgroundColor: '#141B2B', borderRadius: 12, padding: 4, marginBottom: 12 }}>
        {['coins', 'diamonds'].map(tab => <TouchableOpacity key={tab} onPress={() => setHistoryTab(tab)} style={{ flex: 1, padding: 10, borderRadius: 9, backgroundColor: historyTab === tab ? '#34304A' : 'transparent', alignItems: 'center' }}><Text style={{ color: historyTab === tab ? (tab === 'coins' ? GOLD : DIAMOND) : MUTED, fontWeight: '800', fontSize: 12 }}>{tab === 'coins' ? 'Coins' : 'Diamonds'}</Text></TouchableOpacity>)}
      </View>
      <Text style={{ color: MUTED, fontSize: 10, marginBottom: 9 }}>Showing the latest {rows.length.toLocaleString('en-IN')} of up to 7,000 {historyTab} records.</Text>
      {loading ? <ActivityIndicator color={color} style={{ marginTop: 25 }} /> : error ? <Text style={{ color: '#FF8295', padding: 12 }}>{error}</Text> : <FlatList data={rows} keyExtractor={item => String(item.id)} renderItem={({ item }) => rowCard(item, 'ledger')} ListEmptyComponent={<Text style={{ color: MUTED, textAlign: 'center', padding: 25 }}>No {historyTab} transactions yet.</Text>} /> }
    </View>
  );

  if (isRecharge) return (
    <View style={{ flex: 1 }}>
      {header('Recharge History')}
      <Text style={{ color: MUTED, fontSize: 10, marginBottom: 10 }}>Lifetime recharge records. Older transactions remain available.</Text>
      {error ? <Text style={{ color: '#FF8295', padding: 10 }}>{error}</Text> : null}
      <FlatList data={rechargeRows} keyExtractor={item => String(item.id)} renderItem={({ item }) => rowCard(item, 'recharge')} ListEmptyComponent={loadingMore ? null : <Text style={{ color: MUTED, textAlign: 'center', padding: 25 }}>No recharge records yet.</Text>} onEndReached={() => { if (rechargeHasMore && !loadingMore) loadRechargePage(false); }} onEndReachedThreshold={0.5} ListFooterComponent={loadingMore ? <ActivityIndicator color={GOLD} style={{ padding: 15 }} /> : rechargeHasMore && rechargeRows.length ? <TouchableOpacity onPress={() => loadRechargePage(false)} style={{ padding: 14, alignItems: 'center' }}><Text style={{ color: GOLD, fontWeight: '800' }}>Load older records</Text></TouchableOpacity> : null} />
    </View>
  );
  return null;
}
