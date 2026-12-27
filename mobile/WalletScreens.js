import React, { useEffect, useMemo, useState } from 'react';
import HtmlCssIcon from './HtmlCssIcon';
import HtmlWalletOverview from './HtmlWalletOverview';
import { ActivityIndicator, Alert, FlatList, Image, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

const GOLD = '#F4B927';
const BLUE = '#29B8F2';
const DARK = '#242424';
const MUTED = '#969696';
const BG = '#F5F6F8';

const format = value => Number(value || 0).toLocaleString('en-IN');
const dateLabel = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString('en-IN', { dateStyle:'medium', timeStyle:'short' });
};
const amountLabel = value => (Number(value || 0) > 0 ? '+' : '') + format(value);

function makeRequestId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => {
    const r = Math.random() * 16 | 0;
    return (ch === 'x' ? r : (r & 3 | 8)).toString(16);
  });
}

export default function WalletScreens({
  screen, setScreen, onBack, api,
  walletBalance, diamondBalance, setWalletBalance, setDiamondBalance
}) {
  const [exchangeOpen, setExchangeOpen] = useState(false);
  const [detailsCategory, setDetailsCategory] = useState('');
  const [historyRows, setHistoryRows] = useState([]);
  const [rechargeRows, setRechargeRows] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [rechargeOffset, setRechargeOffset] = useState(0);
  const [rechargeHasMore, setRechargeHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [amount, setAmount] = useState('');
  const [converting, setConverting] = useState(false);
  const [requestId, setRequestId] = useState('');

  const isDiamond = screen === 'walletDiamond';
  const isHistory = screen === 'walletHistory';
  const isRecharge = screen === 'walletRecharge';
  const activeHistoryType = detailsCategory === 'diamond' ? 'diamonds' : 'coins';

  useEffect(() => {
    let active = true;
    if (!['wallet','walletGold','walletDiamond','walletHistory','walletRecharge'].includes(screen)) return undefined;
    api('/api/wallet/balances', { method:'GET' })
      .then(result => {
        if (!active) return;
        setWalletBalance?.(Number(result.coin_balance || 0));
        setDiamondBalance?.(Number(result.diamond_balance || 0));
      })
      .catch(error => { if (active) setHistoryError(error.message || 'Could not refresh wallet.'); });
    return () => { active = false; };
  }, [screen]);

  useEffect(() => {
    let active = true;
    async function loadLedger() {
      if (!isHistory || !detailsCategory || detailsCategory === 'recharge') return;
      setHistoryLoading(true); setHistoryError('');
      try {
        const result = await api('/api/wallet/history?type=' + activeHistoryType + '&limit=7000', { method:'GET' });
        if (active) setHistoryRows(Array.isArray(result.records) ? result.records : []);
      } catch (error) {
        if (active) setHistoryError(error.message || 'Could not load wallet details.');
      } finally { if (active) setHistoryLoading(false); }
    }
    loadLedger();
    return () => { active = false; };
  }, [isHistory, detailsCategory, activeHistoryType]);

  async function loadRecharge(reset = false) {
    if (loadingMore) return;
    const offset = reset ? 0 : rechargeOffset;
    setLoadingMore(true); setHistoryError('');
    try {
      const result = await api('/api/wallet/recharge-history?offset=' + offset + '&limit=100', { method:'GET' });
      const rows = Array.isArray(result.records) ? result.records : [];
      setRechargeRows(current => reset ? rows : [...current, ...rows]);
      setRechargeOffset(offset + rows.length);
      setRechargeHasMore(!!result.has_more);
    } catch (error) { setHistoryError(error.message || 'Could not load recharge history.'); }
    finally { setLoadingMore(false); }
  }

  useEffect(() => {
    if (isRecharge || (isHistory && detailsCategory === 'recharge')) {
      setRechargeRows([]); setRechargeOffset(0); setRechargeHasMore(true);
      loadRecharge(true);
    }
  }, [screen, detailsCategory]);

  async function convert() {
    const diamonds = Number(String(amount).replace(/,/g,'').trim());
    if (!Number.isSafeInteger(diamonds) || diamonds <= 0) {
      Alert.alert('Invalid amount','Enter a whole number of diamonds.');
      return;
    }
    if (diamonds < 100 || diamonds % 10 !== 0) { Alert.alert('Invalid amount','Exchange at least 100 diamonds in multiples of 10.'); return; }
    if (diamonds > Number(diamondBalance || 0)) {
      Alert.alert('Insufficient diamonds','Your available balance is ' + format(diamondBalance) + ' diamonds.');
      return;
    }
    if (converting) return;
    const id = requestId || makeRequestId();
    setRequestId(id); setConverting(true);
    try {
      const result = await api('/api/wallet/convert-diamonds', {
        method:'POST',
        body:JSON.stringify({ diamonds, request_id:id })
      });
      setDiamondBalance?.(Number(result.diamond_balance));
      setWalletBalance?.(Number(result.coin_balance));
      setAmount(''); setRequestId('');
      Alert.alert('Exchange successful', format(diamonds) + ' Diamonds converted into ' + format(diamonds) + ' Gold Coins.');
      setExchangeOpen(false);
    } catch (error) {
      Alert.alert('Exchange failed', error.message || 'No balance was changed. Please try again.');
    } finally { setConverting(false); }
  }

  const header = (title, back = onBack) => (
    <View style={{height:48,flexDirection:'row',alignItems:'center',paddingHorizontal:14,backgroundColor:'#FFFFFF'}}>
      <TouchableOpacity onPress={back} hitSlop={12} style={{width:34}}><HtmlCssIcon name="back" size={25} color="#222222" /></TouchableOpacity>
      <Text style={{flex:1,textAlign:'center',fontSize:16,fontWeight:'800',color:DARK}}>{title}</Text>
      <View style={{width:34}} />
    </View>
  );

  const tabHeader = (
    <View style={{height:48,flexDirection:'row',alignItems:'center',paddingHorizontal:12,backgroundColor:isDiamond?'#DFF2FF':'#FFF0C4',borderBottomWidth:1,borderBottomColor:'#F0F0F0'}}>
      <TouchableOpacity onPress={onBack} style={{width:30}}><HtmlCssIcon name="back" size={24} color="#252525" /></TouchableOpacity>
      <View style={{flex:1,flexDirection:'row',justifyContent:'center',gap:32}}>
        <TouchableOpacity onPress={()=>{setExchangeOpen(false);setScreen('wallet');}}><Text style={{fontSize:15,fontWeight:!isDiamond?'900':'500',color:!isDiamond?'#222':'#888'}}>Coins</Text></TouchableOpacity>
        <TouchableOpacity onPress={()=>{setExchangeOpen(false);setScreen('walletDiamond');}}><Text style={{fontSize:15,fontWeight:isDiamond?'900':'500',color:isDiamond?'#222':'#888'}}>Diamonds</Text></TouchableOpacity>
      </View>
      <TouchableOpacity onPress={()=>{setDetailsCategory('');setScreen('walletHistory');}} style={{width:30,alignItems:'flex-end'}}><HtmlCssIcon name="history" size={22} color="#333333" /></TouchableOpacity>
    </View>
  );

  const balanceLine = (
    <View style={{height:40,flexDirection:'row',alignItems:'center',paddingHorizontal:16,backgroundColor:'#FFF8E6'}}>
      <Text style={{fontSize:11,color:'#7B6A43'}}>My coins</Text>
      <Text style={{fontSize:20,marginLeft:7}}>🪙</Text>
      <Text style={{fontSize:15,fontWeight:'900',color:'#3A3325',marginLeft:5}}>{format(walletBalance)}</Text>
      <TouchableOpacity onPress={async()=>{try{const b=await api('/api/wallet/balances',{method:'GET'});setWalletBalance?.(Number(b.coin_balance||0));setDiamondBalance?.(Number(b.diamond_balance||0));}catch(e){Alert.alert('Wallet refresh failed',e.message||'Try again.');}}} style={{marginLeft:9}}><HtmlCssIcon name="refresh" size={22} color="#7E765F" /></TouchableOpacity>
      <View style={{flex:1}} />
      <TouchableOpacity onPress={()=>setScreen('walletHistory')}><HtmlCssIcon name="history" size={20} color="#766B55" /></TouchableOpacity>
    </View>
  );

  const sellerRechargePanel = (
    <View style={{marginHorizontal:12,marginTop:16}}>
      <View style={{backgroundColor:'#171D2E',borderRadius:16,padding:18,borderWidth:1,borderColor:'#343B52'}}>
        <View style={{flexDirection:'row',alignItems:'center'}}>
          <View style={{width:46,height:46,borderRadius:14,backgroundColor:'#3A2E16',alignItems:'center',justifyContent:'center'}}>
            <Text style={{fontSize:25}}>🪙</Text>
          </View>
          <View style={{flex:1,marginLeft:12}}>
            <Text style={{fontSize:16,fontWeight:'900',color:'#FFFFFF'}}>Recharge with Coin Sellers</Text>
            <Text style={{fontSize:10,color:'#B9C2D8',marginTop:4}}>Gold Coins are added by authorised TALKZY Coin Sellers.</Text>
          </View>
        </View>
        <View style={{height:1,backgroundColor:'#30384E',marginVertical:16}}/>
        {[
          ['1','Contact an authorised Coin Seller','Get the seller’s payment details and current coin rate.'],
          ['2','Complete your payment','Pay the seller using the payment method agreed with them.'],
          ['3','Receive your Gold Coins','The seller transfers coins to your TALKZY ID. Your wallet is credited after the transfer.']
        ].map(([number,title,description])=>(
          <View key={number} style={{flexDirection:'row',marginBottom:15}}>
            <View style={{width:25,height:25,borderRadius:13,backgroundColor:'#8D6B2E',alignItems:'center',justifyContent:'center'}}>
              <Text style={{fontSize:11,fontWeight:'900',color:'#FFFFFF'}}>{number}</Text>
            </View>
            <View style={{flex:1,marginLeft:10}}>
              <Text style={{fontSize:12,fontWeight:'800',color:'#FFFFFF'}}>{title}</Text>
              <Text style={{fontSize:10,lineHeight:15,color:'#AAB4CC',marginTop:3}}>{description}</Text>
            </View>
          </View>
        ))}
        <View style={{backgroundColor:'#242B3D',padding:11,borderRadius:10,marginTop:1}}>
          <Text style={{fontSize:10,lineHeight:15,color:'#E7D6A8'}}>Important: TALKZY does not accept direct in-app recharge payments. Pay only an authorised Coin Seller and verify the recipient TALKZY ID before payment.</Text>
        </View>
      </View>
      <TouchableOpacity onPress={()=>setScreen('walletRecharge')} style={{height:47,marginTop:13,borderRadius:12,backgroundColor:'#E9B94D',alignItems:'center',justifyContent:'center',flexDirection:'row'}}>
        <Text style={{fontSize:13,fontWeight:'900',color:'#302512'}}>View Recharge History</Text>
        <HtmlCssIcon name="arrowRight" size={18} color="#302512" />
      </TouchableOpacity>
      <Text style={{fontSize:10,color:'#8E97AD',textAlign:'center',marginTop:10}}>Coin Seller transfers are recorded in your lifetime recharge history.</Text>
    </View>
  );

  const ledgerRow = item => {
    const positive = Number(item.amount || 0) >= 0;
    return (
      <View key={String(item.id)} style={{paddingHorizontal:15,paddingVertical:13,backgroundColor:'#FFFFFF',borderBottomWidth:1,borderBottomColor:'#F1F1F1'}}>
        <View style={{flexDirection:'row',alignItems:'center'}}>
          <Text numberOfLines={1} style={{flex:1,fontSize:12,color:'#333',fontWeight:'700'}}>{item.note || String(item.event_type || 'Wallet transaction').replace(/_/g,' ')}</Text>
          <Text style={{fontSize:13,fontWeight:'900',color:positive?'#21B68A':'#E65D63'}}>{amountLabel(item.amount)}</Text>
        </View>
        <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:6}}>
          <Text style={{fontSize:10,color:'#A2A2A2'}}>{dateLabel(item.created_at)}</Text>
          <Text style={{fontSize:10,color:'#A2A2A2'}}>Balance: {format(item.balance_after)}</Text>
        </View>
      </View>
    );
  };

  const rechargeRow = item => (
    <View key={String(item.id)} style={{paddingHorizontal:15,paddingVertical:13,backgroundColor:'#FFFFFF',borderBottomWidth:1,borderBottomColor:'#F1F1F1'}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>
        <Text style={{fontSize:12,color:'#333',fontWeight:'800'}}>Recharge · {format(item.coins)} Coins</Text>
        <Text style={{fontSize:12,color:'#D9A323',fontWeight:'900'}}>{Number(item.amount_paid||0).toFixed(2)} {item.currency||'INR'}</Text>
      </View>
      <Text style={{fontSize:10,color:'#999',marginTop:6}}>{dateLabel(item.created_at)} · {item.status||'Status unavailable'}</Text>
      {item.payment_provider ? <Text style={{fontSize:10,color:'#AAA',marginTop:3}}>{item.payment_provider}</Text> : null}
    </View>
  );

  if ((screen === 'wallet' || screen === 'walletGold' || isDiamond) && !(isDiamond && exchangeOpen)) {
    return (
      <HtmlWalletOverview
        isDiamond={isDiamond}
        coinBalance={walletBalance}
        diamondBalance={diamondBalance}
        onBack={onBack}
        onNavigate={next => { setExchangeOpen(false); setScreen(next); }}
        onHistory={() => { setDetailsCategory(''); setScreen('walletHistory'); }}
        onRefresh={async () => {
          try {
            const balances = await api('/api/wallet/balances', { method: 'GET' });
            setWalletBalance?.(Number(balances.coin_balance || 0));
            setDiamondBalance?.(Number(balances.diamond_balance || 0));
          } catch (error) {
            Alert.alert('Wallet refresh failed', error.message || 'Try again.');
          }
        }}
        onExchange={() => { setAmount(''); setRequestId(''); setExchangeOpen(true); }}
        onRecharge={() => setScreen('walletRecharge')}
      />
    );
  }

  if (screen === 'wallet' || screen === 'walletGold' || isDiamond) {
    if (isDiamond && exchangeOpen) {
      return (
        <View style={{flex:1,backgroundColor:'#FFFFFF'}}>
          {header('Exchange',()=>setExchangeOpen(false))}
          <View style={{paddingHorizontal:15,paddingTop:8}}>
            <View style={{height:42,flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderBottomColor:'#F0F0F0'}}>
              <Text style={{flex:1,fontSize:11,color:'#777'}}>Diamond Balance</Text><Text style={{fontSize:11,fontWeight:'900',color:'#333'}}>{format(diamondBalance)} 💎</Text>
            </View>
            <View style={{height:42,flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderBottomColor:'#F0F0F0'}}>
              <Text style={{flex:1,fontSize:11,color:'#777'}}>Coin Balance</Text><Text style={{fontSize:11,fontWeight:'900',color:'#333'}}>{format(walletBalance)} 🪙</Text>
            </View>
            <Text style={{fontSize:11,color:'#333',fontWeight:'700',marginTop:19}}>Input quantity (no less than 100)</Text>
            <View style={{height:48,flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderBottomColor:'#E5E5E5',marginTop:5}}>
              <Text style={{fontSize:18}}>💎</Text>
              <TextInput value={amount} onChangeText={v=>setAmount(v.replace(/[^0-9]/g,''))} keyboardType="number-pad" placeholder="Please enter the quantity" placeholderTextColor="#B8B8B8" style={{flex:1,paddingHorizontal:9,color:'#333',fontSize:12}} editable={!converting}/>
              <TouchableOpacity onPress={()=>setAmount(String(Math.floor(Number(diamondBalance||0)/10)*10))}><Text style={{color:'#20C9A4',fontSize:11,fontWeight:'900'}}>Max</Text></TouchableOpacity>
            </View>
            <View style={{flexDirection:'row',alignItems:'center',marginTop:12}}>
              <Text style={{fontSize:17}}>🪙</Text><Text style={{fontSize:12,color:'#555',marginLeft:8}}>{format(amount || 0)}</Text>
            </View>
            <TouchableOpacity disabled={converting || Number(amount)<100 || Number(amount)%10!==0 || Number(amount)>Number(diamondBalance||0)} onPress={convert} style={{height:43,borderRadius:24,backgroundColor:converting || Number(amount)<100 || Number(amount)%10!==0 || Number(amount)>Number(diamondBalance||0)?'#D8E8E5':'#24C7A5',alignItems:'center',justifyContent:'center',marginTop:18}}>
              {converting?<ActivityIndicator color="#FFFFFF"/>:<Text style={{fontSize:13,fontWeight:'900',color:'#FFFFFF'}}>Exchange</Text>}
            </TouchableOpacity>
            <Text style={{fontSize:9,color:'#B4B4B4',textAlign:'center',marginTop:11}}>The amount of exchange needs to be 10 times.</Text>
            <Text style={{fontSize:10,color:'#8B8B8B',textAlign:'center',marginTop:5}}>Exchange rate: 1 Diamond = 1 Gold Coin</Text>
          </View>
        </View>
      );
    }
    return (
      <View style={{flex:1,backgroundColor:BG}}>
        {tabHeader}
        {isDiamond ? (
          <ScrollView contentContainerStyle={{paddingBottom:20}}>
            <View style={{height:112,margin:10,borderRadius:10,backgroundColor:'#199BE8',padding:16,overflow:'hidden'}}>
              <Text style={{fontSize:11,color:'#E7F8FF'}}>My diamonds</Text>
              <Text style={{fontSize:21,fontWeight:'900',color:'#FFFFFF',marginTop:3}}>{Number(diamondBalance||0).toFixed(2)}</Text>
              <Image source={require('./assets/diamond.png')} resizeMode="contain" style={{position:'absolute',right:-6,top:5,width:150,height:100,opacity:0.45}}/>
            </View>
            <Text style={{fontSize:11,color:'#888',marginHorizontal:16,marginTop:3}}>Receive gift to get diamond</Text>
            <TouchableOpacity onPress={()=>{setAmount('');setRequestId('');setExchangeOpen(true);}} style={{height:42,marginHorizontal:10,marginTop:12,borderRadius:24,borderWidth:1,borderColor:'#25C7A5',alignItems:'center',justifyContent:'center',backgroundColor:'#FFFFFF'}}>
              <Text style={{fontSize:12,color:'#21C6A5',fontWeight:'900'}}>Exchange</Text>
            </TouchableOpacity>
          </ScrollView>
        ) : (
          <View style={{flex:1,backgroundColor:'#090D18'}}>
            <ScrollView contentContainerStyle={{paddingBottom:24}}>
              {balanceLine}
              {sellerRechargePanel}
            </ScrollView>
          </View>
        )}
      </View>
    );
  }

  if (isHistory) {
    if (!detailsCategory) return (
      <View style={{flex:1,backgroundColor:'#FFFFFF'}}>
        {header('Details')}
        {[
          ['diamond','◇','Diamond details'],
          ['coin','ⓘ','Coin details'],
          ['recharge','▤','Recharge details']
        ].map(([key,icon,label])=>(
          <TouchableOpacity key={key} onPress={()=>{setDetailsCategory(key);setHistoryRows([]);}} style={{height:49,flexDirection:'row',alignItems:'center',paddingHorizontal:16,borderBottomWidth:1,borderBottomColor:'#F2F2F2'}}>
            <HtmlCssIcon name={key === "diamond" ? "diamond" : key === "coin" ? "coin" : "history"} size={21} color="#555555" />
            <Text style={{flex:1,fontSize:12,color:'#333'}}>{label}</Text>
            <HtmlCssIcon name="arrowRight" size={18} color="#B8B8B8" />
          </TouchableOpacity>
        ))}
      </View>
    );
    const isRechargeDetail = detailsCategory === 'recharge';
    const rows = isRechargeDetail ? rechargeRows : historyRows;
    return (
      <View style={{flex:1,backgroundColor:'#FFFFFF'}}>
        {header(detailsCategory==='diamond'?'Diamond details':detailsCategory==='coin'?'Coin details':'Recharge details',()=>setDetailsCategory(''))}
        {historyLoading ? <ActivityIndicator color="#24C7A5" style={{marginTop:25}}/> : null}
        {historyError ? <Text style={{color:'#D85E63',padding:12,fontSize:11}}>{historyError}</Text> : null}
        {isRechargeDetail ? (
          <FlatList data={rows} keyExtractor={item=>String(item.id)} renderItem={({item})=>rechargeRow(item)} ListEmptyComponent={!loadingMore?<Text style={{color:'#AAA',textAlign:'center',padding:25,fontSize:11}}>No recharge records yet.</Text>:null} onEndReached={()=>{if(rechargeHasMore&&!loadingMore)loadRecharge(false);}} onEndReachedThreshold={0.5} ListFooterComponent={loadingMore?<ActivityIndicator color="#24C7A5" style={{padding:15}}/>:null}/>
        ) : (
          <FlatList data={rows} keyExtractor={item=>String(item.id)} renderItem={({item})=>ledgerRow(item)} ListEmptyComponent={!historyLoading?<Text style={{color:'#AAA',textAlign:'center',padding:25,fontSize:11}}>No {activeHistoryType} transactions yet.</Text>:null}/>
        )}
        <Text style={{fontSize:9,color:'#B5B5B5',textAlign:'center',padding:8}}>{isRechargeDetail?'Lifetime recharge history':'Showing latest 7,000 records'}</Text>
      </View>
    );
  }

  if (isRecharge) return (
    <View style={{flex:1,backgroundColor:'#FFFFFF'}}>
      {header('Recharge details')}
      {historyError?<Text style={{color:'#D85E63',padding:12,fontSize:11}}>{historyError}</Text>:null}
      <FlatList data={rechargeRows} keyExtractor={item=>String(item.id)} renderItem={({item})=>rechargeRow(item)} ListEmptyComponent={!loadingMore?<Text style={{color:'#AAA',textAlign:'center',padding:25,fontSize:11}}>No recharge records yet.</Text>:null} onEndReached={()=>{if(rechargeHasMore&&!loadingMore)loadRecharge(false);}} onEndReachedThreshold={0.5} ListFooterComponent={loadingMore?<ActivityIndicator color="#24C7A5" style={{padding:15}}/>:null}/>
    </View>
  );
  return null;
}