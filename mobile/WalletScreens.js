import React, { useEffect, useMemo, useState } from 'react';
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
  const [taskTab, setTaskTab] = useState('weekly');
  const [weeklyPaid, setWeeklyPaid] = useState(0);
  const [monthlyPaid, setMonthlyPaid] = useState(0);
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
    if (screen !== 'wallet' && screen !== 'walletGold') return undefined;
    api('/api/wallet/task-progress', { method:'GET' })
      .then(result => {
        if (!active) return;
        setWeeklyPaid(Number(result.weekly_paid_usd || 0));
        setMonthlyPaid(Number(result.monthly_paid_usd || 0));
      })
      .catch(error => { if (active) console.log('Wallet task progress:', error.message); });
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
      <TouchableOpacity onPress={back} hitSlop={12} style={{width:34}}><Text style={{fontSize:28,color:'#222'}}>‹</Text></TouchableOpacity>
      <Text style={{flex:1,textAlign:'center',fontSize:16,fontWeight:'800',color:DARK}}>{title}</Text>
      <View style={{width:34}} />
    </View>
  );

  const tabHeader = (
    <View style={{height:48,flexDirection:'row',alignItems:'center',paddingHorizontal:12,backgroundColor:isDiamond?'#DFF2FF':'#FFF0C4',borderBottomWidth:1,borderBottomColor:'#F0F0F0'}}>
      <TouchableOpacity onPress={onBack} style={{width:30}}><Text style={{fontSize:27,color:'#252525'}}>‹</Text></TouchableOpacity>
      <View style={{flex:1,flexDirection:'row',justifyContent:'center',gap:32}}>
        <TouchableOpacity onPress={()=>{setExchangeOpen(false);setScreen('wallet');}}><Text style={{fontSize:15,fontWeight:!isDiamond?'900':'500',color:!isDiamond?'#222':'#888'}}>Coins</Text></TouchableOpacity>
        <TouchableOpacity onPress={()=>{setExchangeOpen(false);setScreen('walletDiamond');}}><Text style={{fontSize:15,fontWeight:isDiamond?'900':'500',color:isDiamond?'#222':'#888'}}>Diamonds</Text></TouchableOpacity>
      </View>
      <TouchableOpacity onPress={()=>{setDetailsCategory('');setScreen('walletHistory');}} style={{width:30,alignItems:'flex-end'}}><Text style={{fontSize:21,color:'#333'}}>▤</Text></TouchableOpacity>
    </View>
  );

  const balanceLine = (
    <View style={{height:40,flexDirection:'row',alignItems:'center',paddingHorizontal:16,backgroundColor:'#FFF8E6'}}>
      <Text style={{fontSize:11,color:'#7B6A43'}}>My coins</Text>
      <Text style={{fontSize:20,marginLeft:7}}>🪙</Text>
      <Text style={{fontSize:15,fontWeight:'900',color:'#3A3325',marginLeft:5}}>{format(walletBalance)}</Text>
      <TouchableOpacity onPress={async()=>{try{const b=await api('/api/wallet/balances',{method:'GET'});setWalletBalance?.(Number(b.coin_balance||0));setDiamondBalance?.(Number(b.diamond_balance||0));}catch(e){Alert.alert('Wallet refresh failed',e.message||'Try again.');}}} style={{marginLeft:9}}><Text style={{color:'#7E765F',fontSize:21}}>⟳</Text></TouchableOpacity>
      <View style={{flex:1}} />
      <TouchableOpacity onPress={()=>setScreen('walletHistory')}><Text style={{fontSize:18,color:'#766B55'}}>▤</Text></TouchableOpacity>
    </View>
  );

  const offerCard = (kind) => (
    <TouchableOpacity activeOpacity={0.85} onPress={()=>Alert.alert('Recharge unavailable','Payment checkout is not configured on the TALKZY backend yet. No payment has been taken.')} style={{flex:1,height:150,marginHorizontal:4,borderRadius:12,overflow:'hidden',backgroundColor:kind==='first'?'#F54D76':'#F59A42',alignItems:'center',justifyContent:'space-between',paddingTop:8,paddingBottom:8}}>
      <Text style={{fontSize:34}}>{kind==='first'?'🎁':'🧰'}</Text>
      <Text style={{fontSize:17,fontStyle:'italic',fontWeight:'900',color:'#FFFFFF',textAlign:'center',lineHeight:19}}>{kind==='first'?'First Buy Offer':'6M Coins'}</Text>
      <Text style={{fontSize:10,color:'#FFF7E8',fontWeight:'800'}}>{kind==='first'?'+300%':'2000% · Weekly Once'}</Text>
      <View style={{backgroundColor:'#FFD21D',borderRadius:22,width:'90%',paddingVertical:7,alignItems:'center'}}><Text style={{fontSize:14,fontWeight:'900',color:'#3D3020'}}>{kind==='first'?'$0.29':'$2.99'}</Text></View>
    </TouchableOpacity>
  );

  const packageCard = (coins, price) => (
    <TouchableOpacity key={coins} onPress={()=>Alert.alert('Recharge unavailable','Payment checkout is not configured on the TALKZY backend yet. No payment has been taken.')} style={{width:'48.5%',height:62,backgroundColor:'#FFFFFF',borderRadius:8,marginBottom:8,alignItems:'center',justifyContent:'center'}}>
      <Text style={{fontSize:13,fontWeight:'900',color:'#333'}}>🪙 {coins}</Text>
      <Text style={{fontSize:10,color:'#777',marginTop:4}}>{price}</Text>
    </TouchableOpacity>
  );

  const taskPanel = (
    <View style={{marginHorizontal:10,marginTop:13,backgroundColor:'#FFFFFF',borderRadius:12,padding:11}}>
      <View style={{height:39,flexDirection:'row',alignItems:'stretch',borderBottomWidth:1,borderBottomColor:'#F2F2F2'}}>
        <TouchableOpacity onPress={()=>setTaskTab('weekly')} style={{flex:1,alignItems:'center',justifyContent:'center',borderTopLeftRadius:10,backgroundColor:taskTab==='weekly'?'#FFFFFF':'#DDEEFF'}}><Text style={{fontSize:13,fontWeight:'900',color:taskTab==='weekly'?'#333':'#6C8EB4'}}>Weekly Tasks</Text></TouchableOpacity>
        <TouchableOpacity onPress={()=>setTaskTab('monthly')} style={{flex:1,alignItems:'center',justifyContent:'center',borderTopRightRadius:10,backgroundColor:taskTab==='monthly'?'#FFFFFF':'#DDEEFF'}}><Text style={{fontSize:13,fontWeight:'700',color:taskTab==='monthly'?'#333':'#6C8EB4'}}>Monthly Tasks</Text></TouchableOpacity>
      </View>
      <View style={{flexDirection:'row',justifyContent:'flex-end',paddingTop:10}}><Text style={{fontSize:12,color:'#888'}}>{taskTab==='weekly'?'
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
          <View style={{flex:1}}>
            <ScrollView contentContainerStyle={{paddingBottom:18}}>
              {balanceLine}
              <View style={{flexDirection:'row',marginHorizontal:6,marginTop:9}}>
                {offerCard('first')}
                {offerCard('monthly')}
              </View>
              {taskPanel}
              <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',marginHorizontal:10,marginTop:12}}>
                {packageCard('300000','$0.29')}
                {packageCard('1000000','$0.99')}
                {packageCard('10000000','$9.99')}
              </View>
            </ScrollView>
            <View style={{height:48,backgroundColor:'#FFFFFF',borderTopWidth:1,borderTopColor:'#EEEEEE',flexDirection:'row',alignItems:'center',justifyContent:'center'}}>
              <TouchableOpacity onPress={()=>Alert.alert('Recharge status','Recharge status is shown in Details → Recharge details after a payment is completed.')}><Text style={{fontSize:11,color:'#B5B5B5'}}>The recharge hasn't arrived yet?</Text></TouchableOpacity>
              <View style={{height:23,width:1,backgroundColor:'#E5E5E5',marginHorizontal:10}}/>
              <TouchableOpacity onPress={()=>Alert.alert('Recharge for friend','Friend recharge checkout is not configured yet. No payment has been taken.')}><Text style={{fontSize:12,color:'#23C9A7',fontWeight:'800'}}>Recharge for friend ›</Text></TouchableOpacity>
            </View>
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
            <Text style={{width:26,fontSize:15,color:'#555'}}>{icon}</Text>
            <Text style={{flex:1,fontSize:12,color:'#333'}}>{label}</Text>
            <Text style={{fontSize:18,color:'#B8B8B8'}}>›</Text>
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
+weeklyPaid.toFixed(2)+'/$5.00':'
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
          <View style={{flex:1}}>
            <ScrollView contentContainerStyle={{paddingBottom:18}}>
              {balanceLine}
              <View style={{flexDirection:'row',marginHorizontal:6,marginTop:9}}>
                {offerCard('first')}
                {offerCard('monthly')}
              </View>
              {taskPanel}
              <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',marginHorizontal:10,marginTop:12}}>
                {packageCard('300000','$0.29')}
                {packageCard('1000000','$0.99')}
                {packageCard('10000000','$9.99')}
              </View>
            </ScrollView>
            <View style={{height:48,backgroundColor:'#FFFFFF',borderTopWidth:1,borderTopColor:'#EEEEEE',flexDirection:'row',alignItems:'center',justifyContent:'center'}}>
              <TouchableOpacity onPress={()=>Alert.alert('Recharge status','Recharge status is shown in Details → Recharge details after a payment is completed.')}><Text style={{fontSize:11,color:'#B5B5B5'}}>The recharge hasn't arrived yet?</Text></TouchableOpacity>
              <View style={{height:23,width:1,backgroundColor:'#E5E5E5',marginHorizontal:10}}/>
              <TouchableOpacity onPress={()=>Alert.alert('Recharge for friend','Friend recharge checkout is not configured yet. No payment has been taken.')}><Text style={{fontSize:12,color:'#23C9A7',fontWeight:'800'}}>Recharge for friend ›</Text></TouchableOpacity>
            </View>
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
            <Text style={{width:26,fontSize:15,color:'#555'}}>{icon}</Text>
            <Text style={{flex:1,fontSize:12,color:'#333'}}>{label}</Text>
            <Text style={{fontSize:18,color:'#B8B8B8'}}>›</Text>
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
+monthlyPaid.toFixed(2)+' recharged this month'}</Text></View>
      {taskTab==='weekly' ? <View style={{height:8,backgroundColor:'#EEEEEE',borderRadius:5,marginTop:6,marginHorizontal:8}}><View style={{height:8,width:Math.min(100,weeklyPaid/5*100)+'%',backgroundColor:'#23C8A5',borderRadius:5}}/></View> : null}
      <View style={{flexDirection:'row',alignItems:'center',paddingTop:14}}>
        <View style={{flex:1}}><Text style={{fontSize:13,color:'#555'}}>{taskTab==='weekly'?(weeklyPaid>=5?'Weekly target completed.':'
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
          <View style={{flex:1}}>
            <ScrollView contentContainerStyle={{paddingBottom:18}}>
              {balanceLine}
              <View style={{flexDirection:'row',marginHorizontal:6,marginTop:9}}>
                {offerCard('first')}
                {offerCard('monthly')}
              </View>
              {taskPanel}
              <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',marginHorizontal:10,marginTop:12}}>
                {packageCard('300000','$0.29')}
                {packageCard('1000000','$0.99')}
                {packageCard('10000000','$9.99')}
              </View>
            </ScrollView>
            <View style={{height:48,backgroundColor:'#FFFFFF',borderTopWidth:1,borderTopColor:'#EEEEEE',flexDirection:'row',alignItems:'center',justifyContent:'center'}}>
              <TouchableOpacity onPress={()=>Alert.alert('Recharge status','Recharge status is shown in Details → Recharge details after a payment is completed.')}><Text style={{fontSize:11,color:'#B5B5B5'}}>The recharge hasn't arrived yet?</Text></TouchableOpacity>
              <View style={{height:23,width:1,backgroundColor:'#E5E5E5',marginHorizontal:10}}/>
              <TouchableOpacity onPress={()=>Alert.alert('Recharge for friend','Friend recharge checkout is not configured yet. No payment has been taken.')}><Text style={{fontSize:12,color:'#23C9A7',fontWeight:'800'}}>Recharge for friend ›</Text></TouchableOpacity>
            </View>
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
            <Text style={{width:26,fontSize:15,color:'#555'}}>{icon}</Text>
            <Text style={{flex:1,fontSize:12,color:'#333'}}>{label}</Text>
            <Text style={{fontSize:18,color:'#B8B8B8'}}>›</Text>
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
+Math.max(0,5-weeklyPaid).toFixed(2)+' left to reach:'):'Completed recharge amount this month:'}</Text></View>
        <View style={{width:64,height:56,borderRadius:8,backgroundColor:'#EAF4FF',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:28}}>🪙</Text><Text style={{fontSize:9,fontWeight:'900',color:'#A87919'}}>1M</Text></View>
        <TouchableOpacity onPress={()=>Alert.alert('Recharge task','Only completed USD recharge payments count toward this progress.')} style={{paddingLeft:9}}><Text style={{fontSize:21,color:'#888'}}>›</Text></TouchableOpacity>
      </View>
      <Text style={{fontSize:10,color:'#A3A3A3',marginTop:13,lineHeight:15}}>{taskTab==='weekly'?'*Based on the recharge amount this week, the highest-tier reward is distributed every Monday.':'*Monthly total reflects completed recharge payments this calendar month.'}</Text>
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
          <View style={{flex:1}}>
            <ScrollView contentContainerStyle={{paddingBottom:18}}>
              {balanceLine}
              <View style={{flexDirection:'row',marginHorizontal:6,marginTop:9}}>
                {offerCard('first')}
                {offerCard('monthly')}
              </View>
              {taskPanel}
              <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',marginHorizontal:10,marginTop:12}}>
                {packageCard('300000','$0.29')}
                {packageCard('1000000','$0.99')}
                {packageCard('10000000','$9.99')}
              </View>
            </ScrollView>
            <View style={{height:48,backgroundColor:'#FFFFFF',borderTopWidth:1,borderTopColor:'#EEEEEE',flexDirection:'row',alignItems:'center',justifyContent:'center'}}>
              <TouchableOpacity onPress={()=>Alert.alert('Recharge status','Recharge status is shown in Details → Recharge details after a payment is completed.')}><Text style={{fontSize:11,color:'#B5B5B5'}}>The recharge hasn't arrived yet?</Text></TouchableOpacity>
              <View style={{height:23,width:1,backgroundColor:'#E5E5E5',marginHorizontal:10}}/>
              <TouchableOpacity onPress={()=>Alert.alert('Recharge for friend','Friend recharge checkout is not configured yet. No payment has been taken.')}><Text style={{fontSize:12,color:'#23C9A7',fontWeight:'800'}}>Recharge for friend ›</Text></TouchableOpacity>
            </View>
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
            <Text style={{width:26,fontSize:15,color:'#555'}}>{icon}</Text>
            <Text style={{flex:1,fontSize:12,color:'#333'}}>{label}</Text>
            <Text style={{fontSize:18,color:'#B8B8B8'}}>›</Text>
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
