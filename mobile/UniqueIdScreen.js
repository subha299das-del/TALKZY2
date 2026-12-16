import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, Modal } from 'react-native';

const GOLD = '#D8B15C';
const BG = '#211F1D';
const PANEL = '#171615';
const LEVELS = ['L1','L2','L3','L4','L5','L6','L7','L8'];
const EMPTY_CATALOG = [];
const LEVEL_THRESHOLDS_USD = [300, 1000, 3000, 10000, 20000, 40000, 80000, 200000];
const LEVEL_FORMATS = {
  L1: '11112222',
  L2: '111222',
  L3: '11223',
  L4: 'AAA1111',
  L5: '11111',
  L6: '1111',
  L7: '111',
  L8: '1',
};
const getUnlockedLevel = amount => {
  let unlocked = 0;
  LEVEL_THRESHOLDS_USD.forEach((threshold, index) => {
    if (amount >= threshold) unlocked = index + 1;
  });
  return unlocked;
};
const DIGIT_GROUPS = {
  L1: ['7-8 Digits'],
  L2: ['6 Digits'],
  L3: ['5-6 Digits'],
  L4: ['5 Digits AB','6-8 Digits matching','6-8 Straights'],
  L5: ['4 Digits','5 Digits matching','5 Straights'],
  L6: ['3 Digits','4 Digits matching','4 Straights'],
  L7: ['3 Digit, 100 Increments','3 Digits matching','3 Straights'],
  L8: ['2 Digits','2 Digits matching','2 Straights'],
};

export default function UniqueIdScreen({ onClose, catalog = EMPTY_CATALOG, api, historicalRecharge, level = 0, onApply }) {
  const [verifiedPurchasedCoins, setVerifiedPurchasedCoins] = useState(0);
  const [liveCatalog, setLiveCatalog] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [rechargeLoading, setRechargeLoading] = useState(true);
  const [applicationChance, setApplicationChance] = useState(false);
  const [applicationSubmitting, setApplicationSubmitting] = useState(false);
  useEffect(() => {
    let active = true;
    if (!api) { setRechargeLoading(false); return () => { active = false; }; }
    api('/api/unique-id/historical-recharge').then(result => {
      if (active) {
        setVerifiedPurchasedCoins(Math.max(0, Number(result?.eligible_coins) || 0));
        setApplicationChance(!!result?.application_chance);
      }
    }).catch(() => {
      if (active) Alert.alert('Recharge history unavailable', 'Your verified Coin Seller recharge total could not be loaded. Please try again.');
    }).finally(() => { if (active) setRechargeLoading(false); });
    return () => { active = false; };
  }, [api]);
  const calculatedHistoricalRecharge = historicalRecharge == null
    ? verifiedPurchasedCoins / 4000000
    : Math.max(0, Number(historicalRecharge) || 0);
  const unlockedLevel = getUnlockedLevel(calculatedHistoricalRecharge);
  const [tab, setTab] = useState('Digit');
  const [tier, setTier] = useState('L1');
  const [group, setGroup] = useState(DIGIT_GROUPS.L1[0]);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [showRules, setShowRules] = useState(false);
  const letterGroups = ['Ordinary Letters'];
  const groups = tab === 'Digit' ? (DIGIT_GROUPS[tier] || DIGIT_GROUPS.L1) : letterGroups;
  useEffect(() => {
    let active = true;
    if (!api) { setLiveCatalog(Array.isArray(catalog) ? catalog : []); return () => { active = false; }; }
    setCatalogLoading(true);
    const params = new URLSearchParams({ type: tab, level: String(Number(tier.slice(1))), category: group, search: query.trim() });
    api('/api/unique-id/catalog?' + params.toString())
      .then(result => { if (active) setLiveCatalog(Array.isArray(result?.items) ? result.items : []); })
      .catch(error => { if (active) { setLiveCatalog([]); Alert.alert('Catalogue unavailable', error?.message || 'Could not load the Special ID catalogue.'); } })
      .finally(() => { if (active) setCatalogLoading(false); });
    return () => { active = false; };
  }, [api, tab, tier, group, query, refreshKey]);
  const items = useMemo(() => {
    const source = Array.isArray(liveCatalog) ? liveCatalog : [];
    return source.filter(item =>
      String(item.level_label || ('L' + item.level)) === tier &&
      String(item.type || 'Digit') === tab &&
      String(item.category || groups[0]) === group &&
      (!query.trim() || String(item.id || '').toLowerCase().includes(query.trim().toLowerCase()))
    );
  }, [liveCatalog, tier, tab, group, query, refreshKey]);
  const changeTab = value => {
    if (value === 'Letter' && unlockedLevel < 4) {
      Alert.alert('Letter IDs locked', 'Letter IDs unlock when you reach L4 ($10,000 historical recharge).');
      return;
    }
    setTab(value);
    setSelected(null);
    const nextGroups = value === 'Digit' ? DIGIT_GROUPS[tier] : letterGroups;
    setGroup(nextGroups[0]);
  };
  const changeTier = value => {
    const requestedLevel = Number(String(value).replace('L','')) || 1;
    if (requestedLevel > unlockedLevel) {
      Alert.alert('Level locked', `Reach the ${value} historical recharge requirement of ${LEVEL_THRESHOLDS_USD[requestedLevel - 1].toLocaleString('en-US')} to open this level.`);
      return;
    }
    setTier(value);
    setSelected(null);
    setGroup((tab === 'Digit' ? DIGIT_GROUPS[value] : letterGroups)[0]);
  };
  const apply = async () => {
    if (!selected || applicationSubmitting) return;
    const requiredLevel = Number(String(selected.level || tier).replace('L','')) || 1;
    if (requiredLevel > unlockedLevel) {
      Alert.alert('Level requirement', `Reach L${requiredLevel} by completing $${LEVEL_THRESHOLDS_USD[requiredLevel - 1].toLocaleString('en-US')} in historical recharge to apply for this Special ID.`);
      return;
    }
    if (!applicationChance) {
      Alert.alert('No application chance', 'You need an unused Special ID application chance. Reach the next level after using your current chance.');
      return;
    }
    if (!api) {
      Alert.alert('Unable to apply', 'The secure Special ID application service is not connected.');
      return;
    }
    setApplicationSubmitting(true);
    try {
      const result = await api('/api/unique-id/applications', {
        method: 'POST',
        body: JSON.stringify({ special_id: String(selected.id), type: tab, level: requiredLevel })
      });
      setApplicationChance(false);
      if (onApply) onApply({ ...selected, application: result });
      Alert.alert('Application submitted', 'Your Special ID application has been submitted for review. Your application chance has been used.');
      setSelected(null);
    } catch (error) {
      Alert.alert('Application failed', error?.message || 'Your application was not submitted. Your application chance has not been consumed.');
    } finally {
      setApplicationSubmitting(false);
    }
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
        <Text style={{fontSize:18,fontWeight:'900',color:'#17191D'}}>Apply Center</Text>
        <TouchableOpacity onPress={()=>setRefreshKey(v=>v+1)} style={{position:'absolute',right:15,padding:7}}><Text style={{fontSize:22,color:'#252525'}}>⟳</Text></TouchableOpacity>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:30}}>
        <View style={{padding:16,paddingBottom:13,backgroundColor:'#3A2C18'}}>
          <View style={{backgroundColor:'#171615',borderRadius:10,borderWidth:1,borderColor:'#7D6336',padding:16,shadowColor:'#000',shadowOpacity:.5,shadowRadius:8,elevation:7}}>
            <View style={{flexDirection:'row',justifyContent:'space-around'}}>
              <View style={{alignItems:'center',flex:1}}><Text style={{color:'#F4D99F',fontSize:14,fontWeight:'800'}}>Historical recharge</Text><Text style={{color:'#FFE0A0',fontSize:27,fontWeight:'900',marginTop:5}}>{rechargeLoading ? 'Loading…' : '$ ' + calculatedHistoricalRecharge.toFixed(2)}</Text></View>
              <View style={{alignItems:'center',flex:1}}><View style={{flexDirection:'row',alignItems:'center'}}><Text style={{color:'#F4D99F',fontSize:14,fontWeight:'800'}}>Your Level</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel="Open Special ID rules" onPress={()=>setShowRules(true)} hitSlop={{top:10,bottom:10,left:10,right:10}} style={{marginLeft:5,padding:2}}><Text style={{color:'#D6C6A4',fontSize:16,fontWeight:'900'}}>ⓘ</Text></TouchableOpacity></View><Text style={{color:'#FFE0A0',fontSize:27,fontWeight:'900',marginTop:5}}>L{unlockedLevel}</Text></View>
            </View>
            <View style={{height:7,backgroundColor:'#454545',borderRadius:8,marginTop:16,overflow:'hidden'}}><View style={{height:7,width:'0%',backgroundColor:GOLD}}/></View>
            <Text style={{color:'#EBD29B',fontSize:12,fontWeight:'700',textAlign:'center',marginTop:9}}>{rechargeLoading ? 'Checking verified recharge…' : unlockedLevel >= 8 ? 'All Special ID levels unlocked' : `${Math.max(0, LEVEL_THRESHOLDS_USD[unlockedLevel] - calculatedHistoricalRecharge).toFixed(2)} left until L${unlockedLevel + 1}`}</Text>
          </View>
          <View style={{marginTop:14,alignItems:'center',paddingVertical:9,borderTopWidth:1,borderBottomWidth:1,borderColor:'#806437',backgroundColor:'#201B15'}}>
            <Text style={{color:'#F2C978',fontSize:20,fontWeight:'500',letterSpacing:.5}}>❧  Apply Center  ❧</Text>
            <Text style={{color:applicationChance?'#9BE0A4':'#C6A95F',fontSize:11,fontWeight:'800',marginTop:5}}>{applicationChance?'1 application chance available':'No unused application chance'}</Text>
          </View>
        </View>
        <View style={{paddingHorizontal:14,paddingTop:12}}>
          <View style={{flexDirection:'row',alignItems:'center',backgroundColor:'#34312F',borderRadius:7,paddingHorizontal:12,borderWidth:1,borderColor:'#4D4842'}}>
            <TextInput value={query} onChangeText={setQuery} placeholder="Enter your desired Unique ID" placeholderTextColor="#89847E" style={{flex:1,height:43,color:'#FFFFFF',fontSize:13}} />
            <Text style={{fontSize:21,color:'#B7A987'}}>⌕</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginTop:12}} contentContainerStyle={{alignItems:'center',paddingVertical:3}}>
            {LEVELS.map(item=>{const locked=Number(item.slice(1))>unlockedLevel;return <TouchableOpacity key={item} onPress={()=>changeTier(item)} style={{paddingHorizontal:10,paddingVertical:8,marginRight:6,borderBottomWidth:tier===item?2:0,borderBottomColor:GOLD,opacity:locked?.45:1}}><Text style={{color:tier===item?'#FFE0A0':'#9D8B64',fontSize:tier===item?16:13,fontWeight:'900'}}>{locked?'🔒 ':'♙ '}{item}</Text></TouchableOpacity>})}
          </ScrollView>
          <View style={{flexDirection:'row',marginTop:5,backgroundColor:'#3B3934',borderRadius:5,overflow:'hidden',borderWidth:1,borderColor:'#66583C'}}>
            {['Digit','Letter'].map(item=><TouchableOpacity key={item} onPress={()=>changeTab(item)} style={{flex:1,paddingVertical:11,alignItems:'center',backgroundColor:tab===item?'#211E19':'#3B3934',borderBottomWidth:tab===item?2:0,borderBottomColor:GOLD}}><Text style={{fontSize:17,fontWeight:'900',color:tab===item?'#F1CB7C':'#84785D'}}>{item==='Letter'?'♙ ':''}{item}</Text></TouchableOpacity>)}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginTop:12}} contentContainerStyle={{paddingBottom:5}}>
            {groups.map(label => header(label, () => {
              setGroup(label);
              setSelected(null);
            }))}
          </ScrollView>
          {tab==='Letter' && <TouchableOpacity onPress={()=>Alert.alert('Ordinary Letters','Search for a preferred 5–8 character letter ID. Availability and eligibility will be supplied by the Founder Panel.')} style={{marginTop:5,padding:14,backgroundColor:'#30291D',borderWidth:1,borderColor:'#66512D',borderRadius:7,flexDirection:'row',alignItems:'center'}}>
            <Text style={{fontSize:27,color:'#F0C65E',marginRight:13}}>🛡</Text><View style={{flex:1}}><Text style={{color:'#FFE0A0',fontWeight:'900',fontSize:15}}>Ordinary Letters</Text><Text style={{color:'#C6A95F',fontSize:11,marginTop:4}}>5–8 character IDs · Search available IDs</Text></View><Text style={{color:GOLD,fontSize:22}}>›</Text>
          </TouchableOpacity>}
          {catalogLoading ? <View style={{minHeight:130,justifyContent:'center',alignItems:'center'}}><Text style={{color:'#D8C08D',fontSize:12}}>Loading catalogue…</Text></View> : items.length>0 ? <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',marginTop:8}}>
            {items.filter(item => item && item.id != null).map((item,index)=>{
              const isSelected = String(selected?.id ?? '') === String(item.id);
              return <TouchableOpacity key={String(item.id)+String(item.level || tier)+index} onPress={()=>setSelected(item)} style={{width:'48.5%',minHeight:65,marginBottom:10,padding:10,alignItems:'center',justifyContent:'center',backgroundColor:isSelected?'#3A2B19':'#171615',borderWidth:1,borderColor:isSelected?GOLD:'#51442D',borderRadius:6}}>
                <Text style={{color:'#F0C35E',fontSize:16,fontWeight:'900'}}>♛ <Text style={{color:'#F2C35D'}}>{String(item.id)}</Text></Text>
                {!!item.price && <Text style={{color:'#BCA16B',fontSize:10,marginTop:4}}>{String(item.price)}</Text>}
              </TouchableOpacity>;
            })}
          </View> : <View style={{minHeight:150,justifyContent:'center',alignItems:'center',padding:20,marginTop:5}}>
            <Text style={{fontSize:30,color:'#8A754A'}}>♛</Text>
            <Text style={{color:'#D8C08D',fontSize:13,fontWeight:'800',marginTop:8}}>No matching IDs available</Text>
            <Text style={{color:'#898176',fontSize:11,textAlign:'center',lineHeight:17,marginTop:5}}>Try another category or search. The catalogue displays only IDs published by the Founder.</Text>
          </View>}
          {tab==='Digit' && <Text style={{color:'#82796A',fontSize:10,lineHeight:16,marginTop:6}}>Choose a level and category to browse the live shared number catalogue.</Text>}
          {!!selected && <View style={{marginTop:12,padding:12,backgroundColor:'#302719',borderRadius:8,borderWidth:1,borderColor:GOLD}}>
            <Text style={{color:'#F5D99D',fontWeight:'800'}}>Selected ID: {selected.id}</Text>
            <TouchableOpacity disabled={applicationSubmitting || !applicationChance} onPress={apply} style={{marginTop:10,backgroundColor:applicationChance?'#B88B38':'#62543A',padding:12,borderRadius:7,alignItems:'center',opacity:applicationSubmitting?.65:1}}><Text style={{color:'#17130D',fontWeight:'900'}}>{applicationSubmitting?'Submitting…':'Apply for this ID'}</Text></TouchableOpacity>
          </View>}
          <TouchableOpacity onPress={()=>setRefreshKey(v=>v+1)} style={{position:'absolute',right:7,bottom:12,width:48,height:48,borderRadius:24,backgroundColor:'#211E18',borderWidth:1,borderColor:'#806A3C',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:26,color:'#D6B45D'}}>⟳</Text></TouchableOpacity>
        </View>
      </ScrollView>
      <Modal visible={showRules} animationType="slide" presentationStyle="fullScreen" onRequestClose={()=>setShowRules(false)}><View style={{flex:1,backgroundColor:'#171615'}}>
        <View style={{height:54,backgroundColor:'#FFFFFF',flexDirection:'row',alignItems:'center',justifyContent:'center'}}>
          <TouchableOpacity onPress={()=>setShowRules(false)} style={{position:'absolute',left:15,padding:6}}><Text style={{fontSize:26,color:'#17191D'}}>‹</Text></TouchableOpacity>
          <Text style={{fontSize:18,fontWeight:'900',color:'#17191D'}}>ID Apply</Text>
          <TouchableOpacity onPress={()=>setShowRules(false)} style={{position:'absolute',right:15,padding:7}}><Text style={{fontSize:22,color:'#252525'}}>⟳</Text></TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{padding:16,paddingBottom:35}}>
          <Text style={{color:'#F1CC80',fontSize:16,fontWeight:'900',marginBottom:8}}>1. What is a Special ID?</Text>
          <Text style={{color:'#FFFFFF',fontSize:13,lineHeight:20}}>A Special ID is a rare identity marker provided by the platform for esteemed users. Owning a Special ID will grant you a special ID display style and an exclusive identity display. Special IDs are divided into levels according to historical recharge.</Text>
          <Text style={{color:'#F1CC80',fontSize:16,fontWeight:'900',marginTop:18,marginBottom:8}}>2. Acquisition Requirements: Special ID Levels and Application Qualification</Text>
          <Text style={{color:'#FFFFFF',fontSize:13,lineHeight:20,marginBottom:8}}>Special ID Levels are divided into 8 levels (L1–L8). The level is determined by cumulative verified historical recharge. Once the required threshold is reached, that level opens automatically. The corresponding ID format is shown below.</Text>
          {[
            ['L1','$300',LEVEL_FORMATS.L1],
            ['L2','$1,000',LEVEL_FORMATS.L2],
            ['L3','$3,000',LEVEL_FORMATS.L3],
            ['L4','$10,000',LEVEL_FORMATS.L4],
            ['L5','$20,000',LEVEL_FORMATS.L5],
            ['L6','$40,000',LEVEL_FORMATS.L6],
            ['L7','$80,000',LEVEL_FORMATS.L7],
            ['L8','$200,000',LEVEL_FORMATS.L8]
          ].map((r,i)=><View key={r[0]} style={{flexDirection:'row',borderWidth:1,borderColor:'#9B7B42',paddingVertical:9}}>
            {r.map((v,j)=><Text key={j} style={{color:'#FFFFFF',fontSize:12,textAlign:'center',flex:1}}>{v}</Text>)}
          </View>)}
          <Text style={{color:'#F1CC80',fontWeight:'900',fontSize:14,marginTop:14}}>Application Qualification</Text>
          <Text style={{color:'#FFFFFF',fontSize:13,lineHeight:20}}>When you reach the corresponding USD recharge threshold for upgrading, the system will automatically issue one chance for applying for a Special ID. Application chances are not cumulative. Your account can only have one chance for applying for a Special ID at a time. Even if you upgrade consecutively, you will only receive one chance. If you have already used your chance before upgrading, you will receive a new chance normally.</Text>
          <Text style={{color:'#F1CC80',fontSize:16,fontWeight:'900',marginTop:18,marginBottom:8}}>3. Special ID Apply & Review</Text>
          <Text style={{color:'#FFFFFF',fontSize:13,lineHeight:20}}>Special IDs are divided into Digit IDs and Letter IDs.{"\n"}• Digit ID: You can search or apply by yourself from the recommended Special IDs.{"\n"}• Letter ID: Letter IDs unlock from Level 4. For Ordinary Letters (L4–L7), search for your preferred ID on the page and apply. After platform approval, you can use it. During review, the applied ID is locked and cannot be applied for by others. The review result is sent through a system notification. Other types of Letter IDs can be applied for through page search or self-service application from recommended Special IDs.</Text>
          <Text style={{color:'#F1CC80',fontSize:16,fontWeight:'900',marginTop:18,marginBottom:8}}>4. Special ID Change & Reclaim</Text>
          <Text style={{color:'#FFFFFF',fontSize:13,lineHeight:20}}>Change Rules: Each user can only use one Special ID at a time. When you apply and use a new Special ID, your old Special ID is released and can be applied for by other users. Your old ID might be taken by another user immediately once released.{"\n"}Reclaim Rules: If an account is deleted or permanently banned due to violations, the system has the right to reclaim the Special ID held by the account holder.</Text>
          <Text style={{color:'#F1CC80',fontSize:16,fontWeight:'900',marginTop:18,marginBottom:8}}>5. Notice</Text>
          <Text style={{color:'#FFFFFF',fontSize:13,lineHeight:20}}>Violation Words: Do not apply for IDs containing insulting, politically sensitive, pornographic, or non-compliant content. Such applications will be rejected outright and, in severe cases, may result in account restrictions.{"\n"}Refund Downgrade: If an account requests a refund, resulting in the account no longer meeting the current Special ID level requirements, the system will automatically reclaim the Special ID.{"\n"}Right of Interpretation: The platform reserves the right to the final interpretation of the Special ID rules.</Text>
        </ScrollView>
      </View></Modal>
    </View>
  );
}
