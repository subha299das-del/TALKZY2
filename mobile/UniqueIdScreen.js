import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert } from 'react-native';

const GOLD = '#D8B15C';
const BG = '#211F1D';
const PANEL = '#171615';
const LEVELS = ['L1','L2','L3','L4','L5','L6','L7','L8'];
const DIGIT_GROUPS = {
  L1: ['7-8 Digits'],
  L2: ['6-7 Digits'],
  L3: ['5-6 Digits'],
  L4: ['5 Digits AB','6-8 Digits matching','6-8 Straights'],
  L5: ['4 Digits','5 Digits matching','5 Straights'],
  L6: ['3 Digits','4 Digits matching','4 Straights'],
  L7: ['3 Digit, 100 Increments','3 Digits matching','3 Straights'],
  L8: ['2 Digits','2 Digits matching','2 Straights'],
};

export default function UniqueIdScreen({ onClose, catalog = [], api, historicalRecharge, level = 0, onApply }) {
  const [verifiedPurchasedCoins, setVerifiedPurchasedCoins] = useState(0);
  const [rechargeLoading, setRechargeLoading] = useState(true);
  useEffect(() => {
    let active = true;
    if (!api) { setRechargeLoading(false); return () => { active = false; }; }
    api('/api/unique-id/historical-recharge').then(result => {
      if (active) setVerifiedPurchasedCoins(Math.max(0, Number(result?.eligible_coins) || 0));
    }).catch(() => {
      if (active) Alert.alert('Recharge history unavailable', 'Your verified Coin Seller recharge total could not be loaded. Please try again.');
    }).finally(() => { if (active) setRechargeLoading(false); });
    return () => { active = false; };
  }, [api]);
  const calculatedHistoricalRecharge = historicalRecharge == null
    ? verifiedPurchasedCoins / 4000000
    : Math.max(0, Number(historicalRecharge) || 0);
  const [tab, setTab] = useState('Digit');
  const [tier, setTier] = useState('L1');
  const [group, setGroup] = useState(DIGIT_GROUPS.L1[0]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const letterGroups = ['Ordinary Letters'];
  const groups = tab === 'Digit' ? (DIGIT_GROUPS[tier] || DIGIT_GROUPS.L1) : letterGroups;
  const items = useMemo(() => {
    const source = Array.isArray(catalog) ? catalog : [];
    return source.filter(item =>
      String(item.level || 'L1') === tier &&
      String(item.type || 'Digit') === tab &&
      String(item.category || groups[0]) === group &&
      (!query.trim() || String(item.id || '').toLowerCase().includes(query.trim().toLowerCase()))
    );
  }, [catalog, tier, tab, group, query, refreshKey]);
  const changeTab = value => {
    setTab(value);
    setSelected(null);
    const nextGroups = value === 'Digit' ? DIGIT_GROUPS[tier] : letterGroups;
    setGroup(nextGroups[0]);
  };
  const changeTier = value => {
    setTier(value);
    setSelected(null);
    setGroup((tab === 'Digit' ? DIGIT_GROUPS[value] : letterGroups)[0]);
  };
  const apply = () => {
    if (!selected) return;
    if (onApply) onApply(selected);
    else Alert.alert('ID application', 'ID application will be enabled when the Founder Panel publishes the application settings.');
  };
  const header = (label, onPress) => (
    <TouchableOpacity onPress={onPress} style={{paddingHorizontal:10,paddingVertical:7,borderRadius:7,backgroundColor:group===label?'#5B4A2C':'#302D29',marginRight:7,borderWidth:1,borderColor:group===label?GOLD:'#454039'}}>
      <Text style={{color:group===label?'#FFE2A0':'#AFA89B',fontSize:11,fontWeight:'800'}}>{label}</Text>
    </TouchableOpacity>
  );
  return (
    <View style={{flex:1,backgroundColor:BG,marginHorizontal:-15}}>
      <View style={{height:54,backgroundColor:'#FFFFFF',flexDirection:'row',alignItems:'center',justifyContent:'center',borderBottomWidth:1,borderBottomColor:'#ECECEC'}}>
        <TouchableOpacity onPress={onClose} style={{position:'absolute',left:15,padding:6}}><Text style={{fontSize:26,color:'#17191D'}}>‹</Text></TouchableOpacity>
        <Text style={{fontSize:18,fontWeight:'900',color:'#17191D'}}>Unique ID</Text>
        <TouchableOpacity onPress={()=>setRefreshKey(v=>v+1)} style={{position:'absolute',right:15,padding:7}}><Text style={{fontSize:22,color:'#252525'}}>⟳</Text></TouchableOpacity>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:30}}>
        <View style={{padding:16,paddingBottom:13,backgroundColor:'#3A2C18'}}>
          <View style={{backgroundColor:'#171615',borderRadius:10,borderWidth:1,borderColor:'#7D6336',padding:16,shadowColor:'#000',shadowOpacity:.5,shadowRadius:8,elevation:7}}>
            <TouchableOpacity onPress={()=>Alert.alert('Recharge level','Your historical eligible recharge determines which ID levels you can access.')} style={{position:'absolute',right:10,top:8}}><Text style={{color:'#D6C6A4',fontSize:17}}>ⓘ</Text></TouchableOpacity>
            <View style={{flexDirection:'row',justifyContent:'space-around'}}>
              <View style={{alignItems:'center',flex:1}}><Text style={{color:'#F4D99F',fontSize:14,fontWeight:'800'}}>Historical recharge</Text><Text style={{color:'#FFE0A0',fontSize:27,fontWeight:'900',marginTop:5}}>{rechargeLoading ? 'Loading…' : '$ ' + calculatedHistoricalRecharge.toFixed(2)}</Text></View>
              <View style={{alignItems:'center',flex:1}}><Text style={{color:'#F4D99F',fontSize:14,fontWeight:'800'}}>Your Level</Text><Text style={{color:'#FFE0A0',fontSize:27,fontWeight:'900',marginTop:5}}>L{Number(level||0)}</Text></View>
            </View>
            <View style={{height:7,backgroundColor:'#454545',borderRadius:8,marginTop:16,overflow:'hidden'}}><View style={{height:7,width:'0%',backgroundColor:GOLD}}/></View>
            <Text style={{color:'#EBD29B',fontSize:12,fontWeight:'700',textAlign:'center',marginTop:9}}>Recharge progress and next level will appear here</Text>
          </View>
          <View style={{marginTop:14,alignItems:'center',paddingVertical:9,borderTopWidth:1,borderBottomWidth:1,borderColor:'#806437',backgroundColor:'#201B15'}}>
            <Text style={{color:'#F2C978',fontSize:20,fontWeight:'500',letterSpacing:.5}}>❧  Apply Center  ❧</Text>
          </View>
        </View>
        <View style={{paddingHorizontal:14,paddingTop:12}}>
          <View style={{flexDirection:'row',alignItems:'center',backgroundColor:'#34312F',borderRadius:7,paddingHorizontal:12,borderWidth:1,borderColor:'#4D4842'}}>
            <TextInput value={query} onChangeText={setQuery} placeholder="Enter your desired Unique ID" placeholderTextColor="#89847E" style={{flex:1,height:43,color:'#FFFFFF',fontSize:13}} />
            <Text style={{fontSize:21,color:'#B7A987'}}>⌕</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginTop:12}} contentContainerStyle={{alignItems:'center',paddingVertical:3}}>
            {LEVELS.map(item=><TouchableOpacity key={item} onPress={()=>changeTier(item)} style={{paddingHorizontal:10,paddingVertical:8,marginRight:6,borderBottomWidth:tier===item?2:0,borderBottomColor:GOLD}}><Text style={{color:tier===item?'#FFE0A0':'#9D8B64',fontSize:tier===item?16:13,fontWeight:'900'}}>♙ {item}</Text></TouchableOpacity>)}
          </ScrollView>
          <View style={{flexDirection:'row',marginTop:5,backgroundColor:'#3B3934',borderRadius:5,overflow:'hidden',borderWidth:1,borderColor:'#66583C'}}>
            {['Digit','Letter'].map(item=><TouchableOpacity key={item} onPress={()=>changeTab(item)} style={{flex:1,paddingVertical:11,alignItems:'center',backgroundColor:tab===item?'#211E19':'#3B3934',borderBottomWidth:tab===item?2:0,borderBottomColor:GOLD}}><Text style={{fontSize:17,fontWeight:'900',color:tab===item?'#F1CB7C':'#84785D'}}>{item==='Letter'?'♙ ':''}{item}</Text></TouchableOpacity>)}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginTop:12}} contentContainerStyle={{paddingBottom:5}}>
            {groups.map(header)}
          </ScrollView>
          {tab==='Letter' && <TouchableOpacity onPress={()=>Alert.alert('Ordinary Letters','Search for a preferred 5–8 character letter ID. Availability and eligibility will be supplied by the Founder Panel.')} style={{marginTop:5,padding:14,backgroundColor:'#30291D',borderWidth:1,borderColor:'#66512D',borderRadius:7,flexDirection:'row',alignItems:'center'}}>
            <Text style={{fontSize:27,color:'#F0C65E',marginRight:13}}>🛡</Text><View style={{flex:1}}><Text style={{color:'#FFE0A0',fontWeight:'900',fontSize:15}}>Ordinary Letters</Text><Text style={{color:'#C6A95F',fontSize:11,marginTop:4}}>5–8 Digits + Letters · Search available IDs</Text></View><Text style={{color:GOLD,fontSize:22}}>›</Text>
          </TouchableOpacity>}
          {items.length>0 ? <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',marginTop:8}}>
            {items.map((item,index)=><TouchableOpacity key={String(item.id)+index} onPress={()=>setSelected(item)} style={{width:'48.5%',minHeight:65,marginBottom:10,padding:10,alignItems:'center',justifyContent:'center',backgroundColor:selected?.id===item.id?'#3A2B19':'#171615',borderWidth:1,borderColor:selected?.id===item.id?GOLD:'#51442D',borderRadius:6}}>
              <Text style={{color:'#F0C35E',fontSize:16,fontWeight:'900'}}>♛ <Text style={{color:'#F2C35D'}}>{item.id}</Text></Text>
              {!!item.price && <Text style={{color:'#BCA16B',fontSize:10,marginTop:4}}>{item.price}</Text>}
            </TouchableOpacity>)}
          </View> : <View style={{minHeight:150,justifyContent:'center',alignItems:'center',padding:20,marginTop:5}}>
            <Text style={{fontSize:30,color:'#8A754A'}}>♛</Text>
            <Text style={{color:'#D8C08D',fontSize:13,fontWeight:'800',marginTop:8}}>No IDs published yet</Text>
            <Text style={{color:'#898176',fontSize:11,textAlign:'center',lineHeight:17,marginTop:5}}>Available IDs, categories and prices will appear here when configured in the Founder Panel.</Text>
          </View>}
          {tab==='Digit' && <Text style={{color:'#82796A',fontSize:10,lineHeight:16,marginTop:6}}>Choose a level and ID format to browse available numbers. Inventory is managed centrally and refreshes without an app update.</Text>}
          {!!selected && <View style={{marginTop:12,padding:12,backgroundColor:'#302719',borderRadius:8,borderWidth:1,borderColor:GOLD}}>
            <Text style={{color:'#F5D99D',fontWeight:'800'}}>Selected ID: {selected.id}</Text>
            <TouchableOpacity onPress={apply} style={{marginTop:10,backgroundColor:'#B88B38',padding:12,borderRadius:7,alignItems:'center'}}><Text style={{color:'#17130D',fontWeight:'900'}}>Apply for this ID</Text></TouchableOpacity>
          </View>}
          <TouchableOpacity onPress={()=>setRefreshKey(v=>v+1)} style={{position:'absolute',right:7,bottom:12,width:48,height:48,borderRadius:24,backgroundColor:'#211E18',borderWidth:1,borderColor:'#806A3C',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:26,color:'#D6B45D'}}>⟳</Text></TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}
