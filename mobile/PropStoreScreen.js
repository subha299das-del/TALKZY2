import React, { useEffect, useMemo, useState } from 'react';
import { Alert, SafeAreaView, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CATEGORIES = ['Backpack', 'Headwear', 'Mount', 'LUDO', 'Relationships', 'Room Chat'];
const SAMPLE = {
  Headwear: [{id:'crown',name:'Golden Crown',art:'👑'},{id:'halo',name:'Angel Halo',art:'😇'},{id:'hat',name:'Royal Hat',art:'🎩'}],
  Mount: [{id:'horse',name:'Royal Horse',art:'🐎'},{id:'car',name:'Sports Car',art:'🏎️'},{id:'dragon',name:'Dragon Ride',art:'🐉'}],
  LUDO: [{id:'dice',name:'Lucky Dice',art:'🎲'},{id:'token',name:'Golden Token',art:'🟡'},{id:'board',name:'LUDO Board',art:'🎯'}],
  Relationships: [{id:'heart',name:'Love Heart',art:'💞'},{id:'ring',name:'Promise Ring',art:'💍'},{id:'couple',name:'Couple Aura',art:'💑'}],
  'Room Chat': [{id:'fire',name:'Fire Effect',art:'🔥'},{id:'flower',name:'Flower Shower',art:'🌸'},{id:'star',name:'Star Trail',art:'✨'}]
};
const GREEN = '#55CFA5';
export default function PropStoreScreen({ onClose, userId }) {
  const [category,setCategory] = useState('Headwear');
  const [owned,setOwned] = useState([]);
  const [selected,setSelected] = useState(null);
  const storageKey = 'talkzy:prop-inventory:' + (userId || 'guest');
  useEffect(()=>{ let live=true; AsyncStorage.getItem(storageKey).then(raw=>{if(live&&raw)setOwned(JSON.parse(raw));}).catch(()=>{}); return ()=>{live=false;}; },[storageKey]);
  const products = useMemo(()=>category==='Backpack' ? owned.map(id=>Object.values(SAMPLE).flat().find(p=>p.id===id)).filter(Boolean) : (SAMPLE[category]||[]),[category,owned]);
  const own = async item => {
    Alert.alert('Purchase unavailable','The Prop Store catalogue, coin prices and secure wallet purchase endpoint have not been configured yet. No coins have been deducted.');
  };
  const primaryAction = () => {
    if(!selected) return Alert.alert('Choose a prop','Select a prop from the grid first.');
    if(category === 'Backpack') {
      return Alert.alert('Prop selected','Equipping this prop across your TALKZY profile and room is not connected yet. Your inventory has not been changed.');
    }
    own(selected);
  };
  const send = () => {
    if(!selected) return Alert.alert('Select a prop','Choose a prop first.');
    Alert.alert('Send prop','Prop gifting will be enabled when the server-side inventory transfer is connected. No item has been sent.');
  };
  return <SafeAreaView style={{flex:1,backgroundColor:'#F4F8F6'}}>
    <View style={{backgroundColor:GREEN,paddingHorizontal:15,paddingTop:10,paddingBottom:14}}>
      <View style={{height:38,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
        <TouchableOpacity onPress={onClose} style={{padding:5}}><Text style={{fontSize:28,color:'#103E32'}}>‹</Text></TouchableOpacity>
        <Text style={{fontSize:19,fontWeight:'900',color:'#103E32'}}>Prop Store</Text>
        <View style={{width:34}}/>
      </View>
      <Text style={{color:'#164F40',fontSize:11,textAlign:'center',marginTop:2}}>Discover props. Personalise your TALKZY presence.</Text>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{maxHeight:57,backgroundColor:'#FFFFFF'}} contentContainerStyle={{paddingHorizontal:8,alignItems:'center'}}>
      {CATEGORIES.map(c=><TouchableOpacity key={c} onPress={()=>{setCategory(c);setSelected(null);}} style={{paddingHorizontal:12,paddingVertical:11,borderBottomWidth:category===c?3:0,borderBottomColor:GREEN}}>
        <Text style={{fontSize:12,fontWeight:category===c?'900':'600',color:category===c?'#258B6B':'#77817D'}}>{c}</Text>
      </TouchableOpacity>)}
    </ScrollView>
    <View style={{flex:1,paddingHorizontal:10,paddingTop:12}}>
      {category==='Backpack' && <Text style={{fontSize:12,color:'#7A8580',marginBottom:10}}>Your owned props · {owned.length}</Text>}
      {products.length===0 ? <View style={{flex:1,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:42}}>🎒</Text><Text style={{color:'#7A8580',fontSize:13,marginTop:8}}>Your Backpack is empty</Text></View> :
      <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'}}>
        {products.map(item=><TouchableOpacity key={item.id} onPress={()=>setSelected(item)} activeOpacity={0.8} style={{width:'32%',backgroundColor:'#FFFFFF',borderRadius:12,borderWidth:selected?.id===item.id?2:1,borderColor:selected?.id===item.id?GREEN:'#E5ECE8',padding:8,marginBottom:10,alignItems:'center'}}>
          <View style={{width:'100%',aspectRatio:1,backgroundColor:'#EAF7F1',borderRadius:9,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:43}}>{item.art}</Text></View>
          <Text numberOfLines={1} style={{fontSize:11,fontWeight:'800',color:'#35413B',marginTop:7}}>{item.name}</Text>
          <Text style={{fontSize:10,color:'#87928C',marginTop:4}}>{category==='Backpack'?'Owned':'Price pending'}</Text>
        </TouchableOpacity>)}
      </View>}
    </View>
    <View style={{backgroundColor:'#FFFFFF',padding:12,borderTopWidth:1,borderTopColor:'#E5ECE8',flexDirection:'row',alignItems:'center',gap:9}}>
      <TouchableOpacity onPress={primaryAction} style={{flex:1,backgroundColor:GREEN,borderRadius:10,paddingVertical:13,alignItems:'center'}}>
        <Text style={{fontSize:13,fontWeight:'900',color:'#103E32'}}>{category==='Backpack'?'USE':'BUY'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={send} style={{flex:1,backgroundColor:'#173D32',borderRadius:10,paddingVertical:13,alignItems:'center'}}>
        <Text style={{fontSize:13,fontWeight:'900',color:'#FFFFFF'}}>SEND</Text>
      </TouchableOpacity>
    </View>
  </SafeAreaView>;
}
