import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
export default function NativeRoomActivityComposer(p) {
 const [title,setTitle]=useState(p.title||''),[description,setDescription]=useState(p.description||''),[starts,setStarts]=useState(p.starts||''),[ends,setEnds]=useState(p.ends||'');
 const field={backgroundColor:'#090F1C',borderWidth:1,borderColor:'#35435C',borderRadius:10,color:'#FFF',padding:12,fontSize:13};
 return <ScrollView style={{flex:1,backgroundColor:'#141B2B'}} contentContainerStyle={{padding:17}} keyboardShouldPersistTaps="handled">
  <Text style={{color:'#F5F6FF',fontSize:18,fontWeight:'900',marginBottom:14}}>{p.editing?'Edit Room Activity':'Create Room Activity'}</Text>
  <Text style={{color:'#AEBBD0',fontSize:10,fontWeight:'900',marginBottom:6}}>ACTIVITY TITLE</Text><TextInput value={title} onChangeText={setTitle} maxLength={120} placeholder="Activity title" placeholderTextColor="#7F8DA5" style={field}/>
  <Text style={{color:'#AEBBD0',fontSize:10,fontWeight:'900',marginTop:12,marginBottom:6}}>START DATE & TIME</Text><TextInput value={starts} onChangeText={setStarts} placeholder="YYYY-MM-DD HH:mm" placeholderTextColor="#7F8DA5" style={field}/>
  <Text style={{color:'#AEBBD0',fontSize:10,fontWeight:'900',marginTop:12,marginBottom:6}}>END DATE & TIME (OPTIONAL)</Text><TextInput value={ends} onChangeText={setEnds} placeholder="YYYY-MM-DD HH:mm" placeholderTextColor="#7F8DA5" style={field}/>
  <Text style={{color:'#AEBBD0',fontSize:10,fontWeight:'900',marginTop:12,marginBottom:6}}>DESCRIPTION</Text><TextInput value={description} onChangeText={setDescription} multiline textAlignVertical="top" placeholder="Describe your activity" placeholderTextColor="#7F8DA5" style={[field,{minHeight:82}]}/>
  <TouchableOpacity onPress={p.onPoster} style={{backgroundColor:'#27334A',borderWidth:1,borderColor:'#465570',borderRadius:10,padding:12,marginTop:12,alignItems:'center'}}><Text style={{color:'#F1F4FA',fontWeight:'800'}}>{p.poster?'✓ Poster selected · Change poster':'＋ Choose activity poster'}</Text></TouchableOpacity>
  {!!p.poster&&<Image source={{uri:p.poster}} style={{width:'100%',height:118,borderRadius:10,marginTop:8}} resizeMode="cover"/>}
  <View style={{flexDirection:'row',gap:9,marginTop:17}}><TouchableOpacity onPress={p.onCancel} style={{flex:1,backgroundColor:'#29364D',borderRadius:10,padding:13,alignItems:'center'}}><Text style={{color:'#DBE4F2',fontWeight:'900'}}>Cancel</Text></TouchableOpacity><TouchableOpacity disabled={p.saving} onPress={()=>p.onSave?.({title,starts,ends,description})} style={{flex:1,backgroundColor:'#7858ED',borderRadius:10,padding:13,alignItems:'center',opacity:p.saving?0.55:1}}>{p.saving?<ActivityIndicator color="#FFF"/>:<Text style={{color:'#FFF',fontWeight:'900'}}>{p.editing?'Save Changes':'Publish Activity'}</Text>}</TouchableOpacity></View>
 </ScrollView>;
}