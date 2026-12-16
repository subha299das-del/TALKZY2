import React, { useEffect, useState } from 'react';
import HtmlCssIcon from './HtmlCssIcon';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';

const BG = '#090D18';
const PANEL = '#141B2B';
const GOLD = '#FFD27A';

function newRequestId() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, ch => {
    const r = Math.random() * 16 | 0;
    return (ch === 'x' ? r : (r & 3 | 8)).toString(16);
  });
}

export default function CoinSellerPanel({ api, onClose }) {
  const [checking, setChecking] = useState(true);
  const [allowed, setAllowed] = useState(false);
  const [talkzyId, setTalkzyId] = useState('');
  const [coins, setCoins] = useState('');
  const [sending, setSending] = useState(false);
  const [balance, setBalance] = useState(null);
  const [requestId, setRequestId] = useState('');

  useEffect(() => {
    let active = true;
    api('/api/coin-seller/status').then(result => {
      if (active) setAllowed(!!result?.is_coin_seller);
    }).catch(error => {
      if (active) Alert.alert('Coin Seller', error.message || 'Could not verify seller access.');
    }).finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, [api]);

  async function sendCoins() {
    const receiver = talkzyId.trim();
    const amount = Number(String(coins).replace(/,/g, '').trim());
    if (!/^\d{7}$/.test(receiver)) return Alert.alert('Invalid TALKZY ID', 'Enter the receiver’s 7-digit TALKZY ID.');
    if (!Number.isSafeInteger(amount) || amount <= 0) return Alert.alert('Invalid amount', 'Enter a positive whole number of Gold Coins.');
    if (sending) return;
    Alert.alert(
      'Confirm Coin Transfer',
      'Receiver TALKZY ID: ' + receiver + '\n\nGold Coins: ' + amount.toLocaleString('en-IN') + '\n\nAre you sure you want to send these coins?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Confirm & Send', onPress: () => executeTransfer(receiver, amount) }
      ]
    );
  }

  async function executeTransfer(receiver, amount) {
    if (sending) return;
    setSending(true);
    const stableRequestId = requestId || newRequestId();
    if (!requestId) setRequestId(stableRequestId);
    try {
      const result = await api('/api/coin-seller/transfers', {
        method: 'POST',
        body: JSON.stringify({ recipient_talkzy_id: receiver, coins: amount, request_id: stableRequestId })
      });
      setBalance(Number(result.seller_balance));
      setTalkzyId('');
      setCoins('');
      setRequestId('');
      Alert.alert('Coins sent successfully', amount.toLocaleString('en-IN') + ' Gold Coins sent to ' + receiver + '. The receiver has been notified.');
    } catch (error) {
      Alert.alert('Transfer failed', error.message || 'Please try again.');
    } finally { setSending(false); }
  }

  const card = { backgroundColor: PANEL, borderColor: '#34405D', borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 13 };
  if (checking) return <View style={{ flex:1, backgroundColor:BG, alignItems:'center', justifyContent:'center' }}><ActivityIndicator color={GOLD}/><Text style={{color:'#AAB4CA',marginTop:10}}>Checking Coin Seller access…</Text></View>;
  if (!allowed) return <View style={{flex:1,backgroundColor:BG,padding:18}}><TouchableOpacity onPress={onClose}><Text style={{color:'#FFFFFF',fontSize:18}}>‹ Back</Text></TouchableOpacity><Text style={{color:'#FFFFFF',fontSize:20,fontWeight:'900',marginTop:25}}>Coin Seller access required</Text><Text style={{color:'#AAB4CA',marginTop:8}}>This panel is available only to accounts designated as active Coin Sellers by TALKZY.</Text></View>;

  return <View style={{flex:1,backgroundColor:BG,marginHorizontal:-15}}>
    <View style={{paddingHorizontal:17,paddingTop:12,paddingBottom:15,flexDirection:'row',alignItems:'center'}}>
      <TouchableOpacity onPress={onClose} style={{paddingRight:14}}><HtmlCssIcon name="back" size={28} color="#FFFFFF" /></TouchableOpacity>
      <Text style={{color:'#FFFFFF',fontSize:20,fontWeight:'900'}}>Coin Selling Panel</Text>
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,paddingBottom:35}}>
      <View style={card}>
        <Text style={{color:GOLD,fontSize:11,fontWeight:'900',letterSpacing:1}}>MANUAL GOLD COIN TRANSFER</Text>
        <Text style={{color:'#F5F6FF',fontSize:13,lineHeight:20,marginTop:8}}>Send coins directly from your Coin Seller wallet to a user’s TALKZY account. The receiver is notified automatically.</Text>
        {balance !== null && <Text style={{color:GOLD,fontSize:12,fontWeight:'800',marginTop:10}}>Seller balance after last transfer: {balance.toLocaleString('en-IN')} coins</Text>}
      </View>
      <View style={card}>
        <Text style={{color:'#E9EDFA',fontWeight:'800',fontSize:12,marginBottom:8}}>RECEIVER TALKZY ID</Text>
        <TextInput value={talkzyId} editable={!sending} onChangeText={v=>{setTalkzyId(v.replace(/\D/g,'').slice(0,7));setRequestId('');}} keyboardType="number-pad" maxLength={7} placeholder="Enter 7-digit TALKZY ID" placeholderTextColor="#7D89A4" style={{backgroundColor:'#0D1423',borderRadius:11,borderWidth:1,borderColor:'#35415D',padding:14,color:'#FFFFFF',fontSize:16,letterSpacing:2}}/>
        <Text style={{color:'#E9EDFA',fontWeight:'800',fontSize:12,marginTop:18,marginBottom:8}}>GOLD COINS TO SEND</Text>
        <TextInput value={coins} editable={!sending} onChangeText={v=>{setCoins(v);setRequestId('');}} keyboardType="number-pad" placeholder="Enter coin amount" placeholderTextColor="#7D89A4" style={{backgroundColor:'#0D1423',borderRadius:11,borderWidth:1,borderColor:'#35415D',padding:14,color:'#FFFFFF',fontSize:16}}/>
        <TouchableOpacity disabled={sending} onPress={sendCoins} style={{backgroundColor:sending?'#5A5260':'#9B7736',padding:15,borderRadius:12,alignItems:'center',marginTop:20}}>
          {sending ? <ActivityIndicator color="#FFFFFF"/> : <Text style={{color:'#FFFFFF',fontWeight:'900',fontSize:14}}>Send Gold Coins</Text>}
        </TouchableOpacity>
      </View>
      <Text style={{color:'#7F8BA5',fontSize:11,lineHeight:17}}>Every transfer requires confirmation. Sending the same amount again is allowed; accidental retries of the same request cannot credit coins twice.</Text>
    </ScrollView>
  </View>;
}
