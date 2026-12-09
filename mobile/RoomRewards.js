import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Alert, RefreshControl, Animated, BackHandler, Keyboard } from 'react-native';

const coinRows = [
  ['/', '/', '5%', '3M'], ['10M', '🥇', '6%', '4M'], ['30M', '🥇', '7%', '5M'],
  ['100M', '🥇', '8%', '5M'], ['300M', '🥇', '9%', '6M'], ['600M', '🥇', '10%', '6M'],
  ['1000M', '🏆', '11%', '7M'], ['5000M', '🏆', '11%', '15M'], ['10000M', '🏆', '11%', '30M']
];
const supportRows = [
  ['>200K','7,000','16,000','2–4','4K (4) ~ 8K (2)'],
  ['>1M','40,000','80,000','2–4','20K (4) ~ 40K (2)'],
  ['>4M','200,000','240,000','3–6','40K (6) ~ 80K (3)'],
  ['>10M','500,000','640,000','4–8','80K (8) ~ 160K (4)'],
  ['>30M','1,500,000','1,800,000','6–12','150K (12) ~ 300K (6)'],
  ['>60M','1,800,000','3,000,000','6–15','200K (15) ~ 500K (6)'],
  ['>100M','2,000,000','6,000,000','10–20','300K (20) ~ 600K (10)'],
  ['>200M','4,000,000','7,000,000','10–20','350K (20) ~ 700K (10)'],
  ['>400M','6,000,000','10,000,000','10–20','500K (20) ~ 1M (10)'],
  ['>600M','7,500,000','15,000,000','10–20','750K (20) ~ 1.5M (10)'],
  ['>1000M','10,000,000','20,000,000','10–20','1M (20) ~ 2M (10)']
];
const fmt = n => Number(n || 0).toLocaleString('en-IN');
const card = { backgroundColor:'#171D30', borderRadius:16, borderWidth:1, borderColor:'#303A59', padding:14, marginBottom:12 };
const th = { color:'#F5D58A', fontSize:10, fontWeight:'900', textAlign:'center', paddingVertical:8, paddingHorizontal:3, flex:1 };
const td = { color:'#E8EAF2', fontSize:10, textAlign:'center', paddingVertical:10, paddingHorizontal:2, flex:1, borderTopWidth:1, borderTopColor:'#30364C' };

export default function RoomRewards({ api, roomId, page, onBack }) {
  const headerGiftMotion = React.useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(headerGiftMotion,{toValue:1,duration:105,useNativeDriver:true}),
      Animated.timing(headerGiftMotion,{toValue:-1,duration:105,useNativeDriver:true}),
      Animated.timing(headerGiftMotion,{toValue:1,duration:105,useNativeDriver:true}),
      Animated.timing(headerGiftMotion,{toValue:0,duration:180,useNativeDriver:true}),
      Animated.delay(650)
    ]));
    loop.start();
    return () => loop.stop();
  },[headerGiftMotion]);
  // Handle Android system Back locally while Room Coins / Room Support is open.
  // This keeps the page's own navigation reliable even if the app-wide handler changes.
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      Keyboard.dismiss();
      onBack?.();
      return true;
    });
    return () => subscription.remove();
  }, [onBack]);
  const [data,setData]=useState(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [rules,setRules]=useState(false);
  const [refreshing,setRefreshing]=useState(false);
  const load=useCallback(async()=>{
    try { const result=await api(page==='coins'?'/api/rooms/'+roomId+'/coins':'/api/rooms/'+roomId+'/support'); setData(result); }
    catch(e){ Alert.alert('Could not load',e.message); }
    finally { setLoading(false); setRefreshing(false); }
  },[api,roomId,page]);
  useEffect(()=>{load();},[load]);
  const action=async(path)=>{
    setBusy(true);
    try {
      const result=await api(path,{method:'POST',body:JSON.stringify({})});
      await load();
      if (path.endsWith('/coins/claim')) {
        const received=Number(result?.reward_coins || 0);
        Alert.alert(
          'Room Coins Received!',
          fmt(received) + ' coins have been successfully added to your main account balance.'
        );
      } else {
        Alert.alert('TALKZY', 'Your request was processed.');
      }
    }
    catch(e){Alert.alert('TALKZY',e.message);}
    finally{setBusy(false);}
  };
  const title=page==='coins'?'Room reward':'Room Support';
  if(loading) return <View style={{flex:1,backgroundColor:'#0B1020',alignItems:'center',justifyContent:'center'}}><ActivityIndicator color="#B89BFF"/><Text style={{color:'#AAB2C7',marginTop:10}}>Loading {title}…</Text></View>;
  return <View style={{flex:1,backgroundColor:'#0B1020'}}>
    <View style={{height:56,flexDirection:'row',alignItems:'center',paddingHorizontal:16,borderBottomWidth:1,borderBottomColor:'#252D43'}}>
      <TouchableOpacity onPress={() => { Keyboard.dismiss(); onBack?.(); }} accessibilityRole="button" accessibilityLabel="Back to room settings" style={{padding:8,minWidth:40,minHeight:44,justifyContent:'center'}}><Text style={{color:'#FFF',fontSize:24}}>‹</Text></TouchableOpacity>
      <View style={{flex:1,flexDirection:'row',alignItems:'center',justifyContent:'center'}}>
        <Animated.View style={{transform:[{rotate:headerGiftMotion.interpolate({inputRange:[-1,1],outputRange:['-12deg','12deg']})},{scale:headerGiftMotion.interpolate({inputRange:[-1,0,1],outputRange:[1.04,1.12,1.04]})}]}}>
          <Text style={{fontSize:24,lineHeight:29,marginRight:7}}>🎁</Text>
        </Animated.View>
        <Text style={{color:'#FFF',fontSize:18,fontWeight:'900'}}>{title}</Text>
      </View>
      <TouchableOpacity onPress={load} style={{padding:8}}><Text style={{color:'#C8B5FF',fontSize:17}}>↻</Text></TouchableOpacity>
    </View>
    <ScrollView contentContainerStyle={{padding:14,paddingBottom:30}} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{setRefreshing(true);load();}} tintColor="#C7B2FF"/>}>
    {page==='coins'?<>
      <View style={{...card,backgroundColor:'#211C3A',borderColor:'#584A86'}}>
        <Text style={{color:'#D2C6FF',fontSize:12}}>Room reward · reward ratio {data?.ratio ?? 5}%</Text>
        <View style={{flexDirection:'row',alignItems:'center',marginTop:8}}>
          <Text style={{color:'#FFF',fontSize:28,fontWeight:'900',flex:1}}>{fmt(data?.claimable)} 🪙</Text>
          <TouchableOpacity disabled={busy || !data?.isOwner || !(data?.claimable>0)} onPress={()=>action('/api/rooms/'+roomId+'/coins/claim')} style={{backgroundColor:'#E9E9F0',paddingHorizontal:28,paddingVertical:11,borderRadius:25,opacity:data?.isOwner && data?.claimable>0?1:.45}}><Text style={{color:'#242438',fontWeight:'900'}}>Get</Text></TouchableOpacity>
        </View>
        <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:18}}>
          {[['Today',data?.todayReward],['This Week',data?.weekReward],['Last Week',data?.lastWeekReward]].map(x=><View key={x[0]} style={{alignItems:'center',flex:1}}><Text style={{color:'#AEB2C4',fontSize:11}}>{x[0]} reward</Text><Text style={{color:'#FFF',fontWeight:'800',marginTop:5}}>{fmt(x[1])}</Text></View>)}
        </View>
      </View>
      <View style={{backgroundColor:'#FFF',borderRadius:16,padding:12}}>
        <Text style={{color:'#252535',fontSize:16,fontWeight:'900',textAlign:'center',marginBottom:12}}>Trophy in the current room: {fmt(data?.roomTrophy)}</Text>
        <View style={{flexDirection:'row',backgroundColor:'#26213C',borderRadius:8}}>{['Room Trophy','Room Medal','Reward Ratio','Weekly Reward Limit'].map(x=><Text key={x} style={th}>{x}</Text>)}</View>
        {coinRows.map((r,i)=><View key={i} style={{flexDirection:'row'}}>{r.map((v,k)=><Text key={k} style={{...td,color:k===3?'#B96A2D':'#292A34'}}>{v}</Text>)}</View>)}
      </View>
      <TouchableOpacity onPress={()=>setRules(!rules)} style={{padding:14,alignItems:'center'}}><Text style={{color:'#BBAAFF',fontWeight:'800'}}>ⓘ Reward rules {rules?'−':'+'}</Text></TouchableOpacity>
      {rules&&<View style={card}><Text style={{color:'#E5E7F0',lineHeight:21}}>1. The room owner can obtain corresponding coins according to the room trophy. After reaching the weekly reward limit, the reward ratio for excess gifting coins is 0%.{"\n"}2. The higher the room trophy, the higher the room reward ratio.{"\n"}3. From 300M to 1000M, each additional 100M updates the room medal style.</Text></View>}
    </>:<>
      <View style={{...card,backgroundColor:'#5514A5',borderColor:'#E6C15E',padding:18}}>
        <Text style={{color:'#FFE16E',fontSize:22,fontWeight:'900',textAlign:'center'}}>★ STAR ROOM SUPPORT ★</Text>
        <Text style={{color:'#FFF',fontSize:13,lineHeight:21,marginTop:12}}>Register with weekly room trophies of at least 200K. No room-popularity requirement applies.</Text>
        <Text style={{color:'#FFE16E',fontWeight:'900',marginTop:12}}>Support rewards</Text>
        <Text style={{color:'#FFF',fontSize:12,lineHeight:20,marginTop:6}}>After successful registration, if the room meets the weekly trophy requirement, both the room owner and registered room admins receive rewards. Admin rewards follow the suggested quantity rules. Rewards are distributed every Monday at 00:00 (GMT+3).</Text>
      </View>
      <View style={card}>
        <Text style={{color:'#FFF',fontSize:16,fontWeight:'900'}}>This week's room trophies</Text>
        <Text style={{color:'#FFD66E',fontSize:25,fontWeight:'900',marginTop:6}}>{fmt(data?.roomTrophy)}</Text>
        <Text style={{color:'#C5CAD8',fontSize:11,marginTop:4}}>Registration minimum: 200,000</Text>
        <TouchableOpacity disabled={busy || data?.registered || data?.roomTrophy<200000} onPress={()=>action('/api/rooms/'+roomId+'/support/register')} style={{backgroundColor:'#F5D05E',padding:14,borderRadius:28,alignItems:'center',marginTop:14,opacity:(data?.registered || Number(data?.roomTrophy||0)<200000) ? 0.45 : 1}}><Text style={{color:'#642C00',fontWeight:'900',fontSize:16}}>{data?.registered?'Registered':'Register'}</Text></TouchableOpacity>
      </View>
      <View style={card}>
        <Text style={{color:'#FFF',fontSize:15,fontWeight:'900',marginBottom:10}}>My List · Registered candidates</Text>
        {(data?.candidates||[]).length===0?<Text style={{color:'#AAB2C7'}}>No candidates registered yet.</Text>:(data.candidates||[]).map((x)=><View key={x.user_id} style={{flexDirection:'row',alignItems:'center',paddingVertical:9,borderTopWidth:1,borderTopColor:'#303A59'}}><View style={{flex:1}}><Text style={{color:'#FFF',fontWeight:'800'}}>{x.display_name||'TALKZY User'}</Text><Text style={{color:'#AAB2C7',fontSize:10}}>{x.candidate_role==='owner'?'Room Owner':'Room Admin'} · {x.talkzy_id||''}</Text></View>{x.user_id===data?.me?<TouchableOpacity disabled={busy} onPress={()=>action('/api/rooms/'+roomId+'/support/quit')}><Text style={{color:'#FFB3A7',fontWeight:'800'}}>Quit</Text></TouchableOpacity>:data?.isOwner && x.candidate_role==='admin'?<TouchableOpacity disabled={busy} onPress={()=>Alert.alert('Remove candidate?','This admin will be removed from the weekly support list.',[{text:'Cancel',style:'cancel'},{text:'Remove',style:'destructive',onPress:async()=>{setBusy(true);try{await api('/api/rooms/'+roomId+'/support/candidates/'+x.id,{method:'DELETE'});await load();}catch(e){Alert.alert('TALKZY',e.message);}finally{setBusy(false);}}}])}><Text style={{color:'#FFB3A7',fontWeight:'800'}}>Remove</Text></TouchableOpacity>:null}</View>)}
      </View>
      <View style={card}>
        <Text style={{color:'#FFF',fontSize:15,fontWeight:'900',marginBottom:10}}>Room Reward</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator><View style={{minWidth:590}}><View style={{flexDirection:'row',backgroundColor:'#7628B9'}}>{['Weekly Trophy','Owner Reward','Admin Total','Suggested Admins','Each Admin Reward'].map(x=><Text key={x} style={{...th,flex:1.15}}>{x}</Text>)}</View>{supportRows.map((r,i)=><View key={i} style={{flexDirection:'row',backgroundColor:'#4B1689'}}>{r.map((v,k)=><Text key={k} style={{...td,color:'#FFF',flex:1.15}}>{v}</Text>)}</View>)}</View></ScrollView>
      </View>
      <View style={card}><Text style={{color:'#FFF',fontWeight:'900'}}>Important rules</Text><Text style={{color:'#D5D8E4',fontSize:12,lineHeight:20,marginTop:7}}>• Maximum 20 candidates per room.{"\n"}• A candidate can register in only one room.{"\n"}• Registration requires at least 200K weekly room trophies only.{"\n"}• Rewards are distributed Monday 00:00 GMT+3 when weekly trophy requirements are met.</Text></View>
    </>}
    </ScrollView>
  </View>;
}
