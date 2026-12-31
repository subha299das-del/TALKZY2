import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, Image, Switch, ActivityIndicator } from 'react-native';

const C={bg:'#090D18',panel:'#141B2B',panel2:'#1B2540',line:'#303B58',text:'#F5F6FC',muted:'#AAB4CC',gold:'#F5D477',purple:'#7C5CFC',green:'#55D6A0'};
const games=['29','Ludo','Carrom','Playcards – Breez','UNO','Monster Crush','Truth and Dare','Snakes and Ladders','Jackaroo','Brainstorm'];
function Section({title,subtitle,children}){return <View style={{backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:16,padding:14,marginBottom:13}}><Text style={{color:C.text,fontSize:15,fontWeight:'900'}}>{title}</Text>{!!subtitle&&<Text style={{color:C.muted,fontSize:11,lineHeight:16,marginTop:4,marginBottom:8}}>{subtitle}</Text>}{children}</View>}
function Row({title,description,onPress,right}){const Wrapper=onPress?TouchableOpacity:View;return <Wrapper {...(onPress?{onPress,activeOpacity:0.75}: {})} style={{minHeight:54,flexDirection:'row',alignItems:'center',paddingVertical:9,borderTopWidth:1,borderTopColor:C.line,gap:10}}><View style={{flex:1}}><Text style={{color:C.text,fontSize:13,fontWeight:'800'}}>{title}</Text>{!!description&&<Text style={{color:C.muted,fontSize:10,marginTop:3}}>{description}</Text>}</View>{right||<Text style={{color:C.gold,fontSize:22}}>›</Text>}</Wrapper>}
export default function NativeRoomSettingsScreen(p){
 const [name,setName]=useState(p.name||'');
 const [announcement,setAnnouncement]=useState(p.announcement||'');
 useEffect(()=>setName(p.name||''),[p.name]);
 useEffect(()=>setAnnouncement(p.announcement||''),[p.announcement]);
 const admin=!!p.admin, locked=p.locked==='locked';
 const field={backgroundColor:'#0B1221',color:C.text,borderWidth:1,borderColor:C.line,borderRadius:11,paddingHorizontal:12,paddingVertical:11,fontSize:14,marginTop:8,marginBottom:10};
 const toggle=(key,value)=> <Switch value={!!value} onValueChange={()=>p.onToggle?.(key)} trackColor={{false:'#39445B',true:'#386B5B'}} thumbColor={value?C.green:'#B9C2D1'}/>;
 return <View style={{flex:1,backgroundColor:C.bg}}>
  <View style={{height:58,flexDirection:'row',alignItems:'center',paddingHorizontal:14,borderBottomWidth:1,borderBottomColor:C.line,backgroundColor:C.panel}}>
   <TouchableOpacity onPress={p.onBack} style={{width:42,height:42,justifyContent:'center'}}><Text style={{color:C.gold,fontSize:28}}>‹</Text></TouchableOpacity>
   <View style={{flex:1}}><Text style={{color:C.text,fontSize:18,fontWeight:'900'}}>Room Settings</Text><Text style={{color:C.muted,fontSize:10}}>{admin?'Room chat moderation':'Manage your room'}</Text></View>
   <Text style={{color:'#D5CAFF',backgroundColor:'#29234B',paddingHorizontal:12,paddingVertical:7,borderRadius:16,fontSize:10,fontWeight:'900'}}>{admin?'ADMIN':'OWNER'}</Text>
  </View>
  <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:14,paddingBottom:34}}>
   <View style={{padding:17,borderRadius:17,backgroundColor:'#211B43',borderWidth:1,borderColor:'#5546A1',marginBottom:14}}>
    <Text style={{color:'#C8BFFF',fontSize:10,fontWeight:'900',letterSpacing:1.2}}>ROOM CONTROL CENTRE</Text>
    <Text style={{color:'#fff',fontSize:20,fontWeight:'900',marginTop:7}}>{p.roomName||'Your Room'}</Text>
    <Text style={{color:'#B9B4D8',fontSize:11,marginTop:4}}>{admin?'Manage chat access for members and visitors.':'Personalise details, manage members and control room access.'}</Text>
   </View>
   {!admin&&<>
    <Section title="🏠 Room Information" subtitle="Your room identity and editable details">
     <TouchableOpacity onPress={p.onChooseDp} activeOpacity={0.82} style={{flexDirection:'row',alignItems:'center',paddingVertical:10,borderTopWidth:1,borderTopColor:C.line}}>
      <View style={{width:72,height:72,borderRadius:15,overflow:'hidden',backgroundColor:'#202B43',borderWidth:1,borderColor:'#5C4A9B',alignItems:'center',justifyContent:'center'}}>
       {p.dp?<Image source={{uri:p.dp}} resizeMode="cover" style={{width:'100%',height:'100%'}}/>:<Text style={{fontSize:30}}>🎙️</Text>}
      </View>
      <View style={{flex:1,marginLeft:12}}>
       <Text style={{color:C.text,fontSize:15,fontWeight:'900'}}>{p.roomName||'Your Room'}</Text>
       {!!p.familyName&&<View style={{alignSelf:'flex-start',marginTop:6,paddingHorizontal:9,paddingVertical:5,borderRadius:8,backgroundColor:'#33264F',borderWidth:1,borderColor:'#A887D8'}}>
        <Text style={{color:'#E7D5FF',fontSize:10,fontWeight:'900'}}>{p.familyTag||p.familyName}</Text>
       </View>}
       <Text style={{color:C.muted,fontSize:10,marginTop:6}}>Tap picture to change Room DP</Text>
      </View>
      <Text style={{color:C.gold,fontSize:22}}>›</Text>
     </TouchableOpacity>
     <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingVertical:11,borderTopWidth:1,borderTopColor:C.line}}>
      <Text style={{color:C.muted,fontSize:11,fontWeight:'800'}}>ROOM ID: {p.roomId||'—'}</Text>
      <View style={{paddingHorizontal:11,paddingVertical:6,borderRadius:12,backgroundColor:'#33264F',borderWidth:1,borderColor:'#8A73D1'}}>
       <Text style={{color:'#E5D9FF',fontSize:10,fontWeight:'900'}}>ROOM LV {Number(p.roomLevel??1)}</Text>
      </View>
     </View>
     <Text style={{color:C.muted,fontSize:10,fontWeight:'900',marginTop:12}}>EDIT ROOM NAME</Text>
     <TextInput value={name} onChangeText={setName} maxLength={40} placeholder="Enter room name" placeholderTextColor="#71809A" style={field}/>
     <Text style={{color:C.muted,fontSize:10,fontWeight:'900'}}>ROOM ANNOUNCEMENT</Text>
     <TextInput value={announcement} onChangeText={setAnnouncement} multiline numberOfLines={3} placeholder="Write an announcement" placeholderTextColor="#71809A" style={[field,{minHeight:84,textAlignVertical:'top'}]}/>
     <Row title="Password" description={locked?'🔒 Room is locked':'🔓 Room is public'} onPress={p.onPassword}/>
    </Section>
    <Section title="🔒 Room Privacy" subtitle="Choose one room mode. The room stays visible in both modes.">
     <Row title="Public Room" description="Room is visible and the normal present-user count is shown." right={<Switch value={!locked} onValueChange={value=>{if(value)p.onPrivacyChange?.('public');}} trackColor={{false:'#39445B',true:'#386B5B'}} thumbColor={!locked?C.green:'#B9C2D1'}/>}/>
     <Row title="Lock Room" description="Room remains visible, but the present-user display is replaced by a lock. Password required to enter." right={<Switch value={locked} onValueChange={value=>{if(value)p.onPrivacyChange?.('locked');}} trackColor={{false:'#39445B',true:'#386B5B'}} thumbColor={locked?C.green:'#B9C2D1'}/>}/>
    </Section>
   </>}
   <Section title={'🛡️ '+(admin?'Room Chat Moderation':'Room Management')} subtitle="Manage trusted people and room access">
    {!admin&&<><Row title="Room Administrator List" description="View and manage administrators" onPress={()=>p.onSubpage?.('admins')}/><Row title="Kick List" description="View members removed from this room" onPress={()=>p.onSubpage?.('kicklist')}/></>}
    <Row title={admin?'Manage Room Chat':'Manage Room Members'} description={admin?'Chat-ban or unban a member or visitor':'Promote members or add administrators'} onPress={()=>p.onSubpage?.('members')}/>
   </Section>
   {!admin&&<>
    <Section title="🎁 Room Earnings & Rewards">
     <Row title="Room Coins" description="View room coin balance, earnings, weekly limits and collectable coins" onPress={p.onCoins}/>
     <Row title="Room Rewards" description="Weekly reward registration, owner/admin rewards and candidate management" onPress={p.onSupport}/>
    </Section>
    <Section title="🎮 Game Permissions" subtitle="Choose who can start each game in this room. Tap a game to change its permission.">
     {games.map(game=><Row key={game} title={game} description={'Can start: '+((p.permissions||{})[game]==='all_members'?'All Members':'Room Owner and Admins Only')} onPress={()=>p.onGame?.(game)}/>)}
    </Section>
    <Section title="🔐 Room Approval" subtitle="Choose what visitors are allowed to do">
     <Row title="Tourists on mic" description="Allow visitors to take a microphone seat" right={toggle('touristsOnMic',p.touristsOnMic)}/>
     <Row title="Tourists send text" description="Allow visitors to send chat messages" right={toggle('touristsSendText',p.touristsSendText)}/>
     <Row title="Tourists send pic" description="Allow visitors to share pictures in chat" right={toggle('touristsSendPic',p.touristsSendPic)}/>
    </Section>
    <TouchableOpacity disabled={!!p.saving} onPress={()=>p.onSave?.(name,announcement)} style={{backgroundColor:C.purple,borderRadius:13,padding:15,alignItems:'center',marginBottom:12,opacity:p.saving?0.65:1}}>{p.saving?<ActivityIndicator color="#fff"/>:<Text style={{color:'#fff',fontSize:14,fontWeight:'900'}}>SAVE ROOM SETTINGS</Text>}</TouchableOpacity>
   </>}
   <Text style={{color:'#71809A',fontSize:10,textAlign:'center',padding:8}}>{admin?'Admin actions are limited to room moderation. Room settings remain owner-only.':'Room settings are reserved for the room creator.'}</Text>
  </ScrollView>
 </View>;
}
