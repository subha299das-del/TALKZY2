import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
export default function NativeOfficialEventFront({event,onBack,onOpen}) {
 return <View style={{flex:1,backgroundColor:'#090D18',padding:16}}>
  <View style={{height:48,flexDirection:'row',alignItems:'center',gap:12,marginBottom:14}}>
   <TouchableOpacity onPress={onBack} style={{width:40,height:40,borderRadius:12,backgroundColor:'#171E30',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#F7D98B',fontSize:27}}>‹</Text></TouchableOpacity>
   <Text style={{color:'#F7F7FC',fontSize:18,fontWeight:'900'}}>Event Preview</Text>
  </View>
  <TouchableOpacity activeOpacity={0.9} onPress={onOpen} style={{borderRadius:18,overflow:'hidden',backgroundColor:'#141B2B',borderWidth:1,borderColor:'#D6A84F'}}>
   {event?.poster_url?<Image source={{uri:event.poster_url}} style={{width:'100%',aspectRatio:1.65}} resizeMode="cover"/>:<View style={{width:'100%',aspectRatio:1.65,backgroundColor:'#21183D',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:48}}>🏆</Text><Text style={{color:'#B7A6D8',fontSize:10,fontWeight:'900',letterSpacing:2}}>OFFICIAL TALKZY EVENT</Text></View>}
   {!!event?.border_url&&<Image source={{uri:event.border_url}} style={{position:'absolute',width:'100%',height:'100%'}} resizeMode="stretch" pointerEvents="none"/>}
   <View style={{padding:18}}><Text style={{color:'#F7F7FC',fontSize:21,fontWeight:'900'}}>{event?.event_name||event?.name||'TALKZY Event'}</Text><Text style={{color:'#A8AEC2',fontSize:12,lineHeight:18,marginTop:8}}>Tap this event to open its full event page.</Text><Text style={{color:'#B69AFF',fontSize:13,fontWeight:'900',marginTop:18}}>OPEN FULL EVENT PAGE  ›</Text></View>
  </TouchableOpacity>
 </View>;
}