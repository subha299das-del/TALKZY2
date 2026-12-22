import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, SafeAreaView, Image, Dimensions } from 'react-native';
import Svg, { Path, Circle, Rect, Polygon } from 'react-native-svg';

const SCREEN_HEIGHT = Dimensions.get('window').height;
const TIERS = ['Knight','Baron','Viscount','Eral','Marquis','Duke','King','Emperor','Sultan','Legend'];
const VIP_EMBLEMS = {
 Knight: require('./assets/vip knight badge icon.png'),
 Baron: require('./assets/vip baron badge icon.png'),
 Viscount: require('./assets/vip viscount badge icon.png'),
 Eral: require('./assets/vip egrl badge icon.png'),
 Marquis: require('./assets/vip marquis badge icon.png'),
 Duke: require('./assets/vip duke badge lcon.png'),
 King: require('./assets/vip king badge icon.png'),
 Emperor: require('./assets/vip emperor badge icon.png'),
 Sultan: require('./assets/vip sultan badge icon.png'),
 Legend: require('./assets/vip legend badge icon.png')
};
const VIP_PRIVILEGES = [
  [
    ['Medal','medal',''],
    ['Daily Coins','coin','']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','users','9 admins total in your room'],
    ['Exclusive Nickname','letter','Profile name shown in green']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','users','11 admins total in your room'],
    ['Exclusive Nickname','letter','Profile name shown in blue'],
    ['Entrance Effect','door',''],
    ['VIP Profile Card','card','']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','users','13 admins total in your room'],
    ['Exclusive Nickname','letter','Profile name shown in purple'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','card',''],
    ['Room Message Background','chat','Custom chat bar design to be added later'],
    ['Entrance Effect','door','']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','users','15 admins total in your room'],
    ['Exclusive Nickname','letter','Profile name shown in golden colour'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','card',''],
    ['Room Message Background','chat','Custom chat bar design to be added later'],
    ['Entrance Effect','door',''],
    ['Exclusive Headwear','crown',''],
    ['Level Acceleration','diamond','']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','users','17 admins total in your room'],
    ['Exclusive Nickname','letter','Profile name shown in blue'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','card',''],
    ['Room Message Background','chat','Custom chat bar design to be added later'],
    ['Entrance Effect','door',''],
    ['Exclusive Headwear','crown',''],
    ['Level Acceleration','diamond',''],
    ['Speak Freely','chat','Unrestricted messaging in guest mode'],
    ['Take Mic Freely','mic','Unrestricted mic access in guest mode']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','users','19 admins total in your room'],
    ['Exclusive Nickname','letter','Profile name shown in red'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','card',''],
    ['Room Message Background','chat','Custom chat bar design to be added later'],
    ['Entrance Effect','door',''],
    ['Exclusive Headwear','crown',''],
    ['Level Acceleration','diamond',''],
    ['Speak Freely','chat','Unrestricted messaging in guest mode'],
    ['Take Mic Freely','mic','Unrestricted mic access in guest mode'],
    ['GIF Avatar','gif',''],
    ['1-to-1 Customer Service','users','Direct communication with a supervisor or manager']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','users','21 admins total in your room'],
    ['Exclusive Nickname','letter','Profile name shown in purple'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','card',''],
    ['Room Message Background','chat','Custom chat bar design to be added later'],
    ['Entrance Effect','door',''],
    ['Exclusive Headwear','crown',''],
    ['Level Acceleration','diamond',''],
    ['Speak Freely','chat','Unrestricted messaging in guest mode'],
    ['Take Mic Freely','mic','Unrestricted mic access in guest mode'],
    ['GIF Avatar','gif',''],
    ['1-to-1 Customer Service','users','Direct communication with a supervisor or manager'],
    ['Animated ID','badge','Profile ID number in purple with a moving light effect'],
    ['Anti-Mute','shield','No one can mute or block you except in an official room']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','users','22 admins total in your room'],
    ['Exclusive Nickname','letter','Golden profile name with star-sprinkler effect'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','card',''],
    ['Room Message Background','chat','Custom chat bar design to be added later'],
    ['Entrance Effect','door',''],
    ['Exclusive Headwear','crown',''],
    ['Level Acceleration','diamond',''],
    ['Speak Freely','chat','Unrestricted messaging in guest mode'],
    ['Take Mic Freely','mic','Unrestricted mic access in guest mode'],
    ['GIF Avatar','gif',''],
    ['1-to-1 Customer Service','users','Direct communication with a supervisor or manager'],
    ['Animated ID','badge','Golden profile ID with moving light and star-sprinkle effects'],
    ['Anti-Mute','shield','No one can mute or block you except in an official room'],
    ['GIF Room Avatar','gif',''],
    ['GIF Custom Room Theme','frame','']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','users','23 admins total in your room'],
    ['Exclusive Nickname','letter','Rainbow profile name with star-sprinkler effect'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','card',''],
    ['Room Message Background','chat','Custom chat bar design to be added later'],
    ['Entrance Effect','door',''],
    ['Exclusive Headwear','crown',''],
    ['Level Acceleration','diamond',''],
    ['Speak Freely','chat','Unrestricted messaging in guest mode'],
    ['Take Mic Freely','mic','Unrestricted mic access in guest mode'],
    ['GIF Avatar','gif',''],
    ['1-to-1 Customer Service','users','Direct communication with a supervisor or manager'],
    ['Animated ID','badge','Rainbow profile ID with moving light effect'],
    ['Anti-Mute','shield','No one can mute or block you except in an official room'],
    ['GIF Room Avatar','gif',''],
    ['GIF Custom Room Theme','frame',''],
    ['Anti-Kick','shield','No one can kick you except an official supervisor or higher authority'],
    ['Hide Personal Information','mask','Other users cannot see your personal information']
  ]
];
const ICONS = {
 medal:<><Path d="M12 2l3 4 5 1-3 4 1 5-6-2-6 2 1-5-3-4 5-1z"/><Path d="M9 16l-1 6 4-2 4 2-1-6"/></>,
 letter:<><Circle cx="12" cy="12" r="9"/><Path d="M8 16V8h4a2 2 0 010 4H8m4 0 4 4"/></>,
 coin:<><Circle cx="12" cy="12" r="9"/><Path d="M15 9c-1-2-6-2-6 1s6 2 6 5-5 3-7 1m4-9v12"/></>,
 spark:<Path d="M12 2l2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2z"/>,
 crown:<Path d="M3 8l5 4 4-8 4 8 5-4-2 11H5z"/>,
 mount:<><Path d="M3 14l2-5h14l2 5v5h-3v-2H6v2H3z"/><Circle cx="7" cy="15" r="1"/><Circle cx="17" cy="15" r="1"/></>,
 users:<><Circle cx="9" cy="8" r="3"/><Path d="M3 20v-2a6 6 0 0112 0v2m1-14a3 3 0 010 6m2 2a5 5 0 013 5"/></>,
 chat:<><Path d="M4 5h16v12H9l-5 4z"/><Path d="M8 9h8m-8 4h5"/></>,
 diamond:<Path d="M3 8l4-5h10l4 5-9 13zM3 8h18M7 3l5 18 5-18"/>,
 card:<><Rect x="3" y="5" width="18" height="14" rx="2"/><Circle cx="9" cy="11" r="2"/><Path d="M6 16c1-3 5-3 6 0m3-5h3"/></>,
 mic:<><Rect x="9" y="3" width="6" height="12" rx="3"/><Path d="M5 11a7 7 0 0014 0m-7 7v3m-4 0h8"/></>,
 hand:<Path d="M8 12V5a2 2 0 014 0v6-8a2 2 0 014 0v9-6a2 2 0 014 0v9c0 4-3 7-7 7h-1c-3 0-5-2-6-4l-3-4a2 2 0 013-2z"/>,
 shield:<><Path d="M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5z"/><Path d="M8 12l3 3 5-6"/></>,
 gif:<><Rect x="3" y="5" width="18" height="14" rx="2"/><Path d="M9 10H7v4h2m2-4v4m3-4h3m-3 2h2"/></>,
 mask:<><Path d="M3 8c5-4 13-4 18 0l-2 9c-5 4-9 4-14 0z"/><Path d="M7 12h3m4 0h3"/></>,
 frame:<><Rect x="4" y="4" width="16" height="16" rx="3"/><Path d="M8 8h8v8H8z"/></>,
 door:<><Path d="M5 21V3h12v18M9 12h.1m8-7h3v14h-3"/></>,
 badge:<Path d="M12 2l3 3 4 1-1 4 1 4-4 1-3 3-3-3-4-1 1-4-1-4 4-1z"/>,
 star:<Polygon points="12,2 15,8 22,9 17,14 18,21 12,18 6,21 7,14 2,9 9,8"/>
};
function OptionIcon({name, active}) { return <Svg width={31} height={31} viewBox="0 0 24 24" fill="none" stroke={active ? '#FFE09A' : '#655D69'} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">{ICONS[name] || ICONS.star}</Svg>; }

export default function VipScreen({ onClose, profile }) {
 const [tier,setTier]=useState(0);
 const [page,setPage]=useState('main');
 const [bagTab,setBagTab]=useState('Received');
 const [recordsTab,setRecordsTab]=useState('Purchase');
 const current=TIERS[tier];
 const allPrivileges=useMemo(()=>Array.from(new Map(VIP_PRIVILEGES.flat().map(item=>[item[0],item])).values()),[]);
 const unlocked=VIP_PRIVILEGES[tier];
 const VIP_PRICES_MILLIONS=[0.63,1.8,6.75,18,45,90,180,360,720,1440];
 const price=useMemo(()=>`${VIP_PRICES_MILLIONS[tier].toLocaleString('en-IN',{maximumFractionDigits:2})}M`,[tier]);
 const renewalPrice=useMemo(()=>`${(VIP_PRICES_MILLIONS[tier]*0.75).toLocaleString('en-IN',{maximumFractionDigits:3})}M`,[tier]);
 const header=page==='bag'?'VIP Bag':page==='records'?'VIP Records':'VIP';
 return <SafeAreaView style={styles.root}>
  <View style={styles.header}>
   <TouchableOpacity onPress={page==='main'?onClose:()=>setPage('main')} style={styles.back}><Text style={styles.backText}>‹</Text></TouchableOpacity>
   <Text style={styles.headerTitle}>{header}</Text>
   <TouchableOpacity onPress={()=>setPage(page==='bag'?'main':'bag')} style={styles.headerAction}><Text style={styles.headerActionText}>▣</Text></TouchableOpacity>
  </View>
  {page==='main' ? <>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tierRow}>
    {TIERS.map((name,i)=><TouchableOpacity key={name} onPress={()=>setTier(i)} style={styles.tierButton}>
      <Image source={VIP_EMBLEMS[name]} style={styles.tierEmblem} resizeMode="contain"/>
      <Text style={[styles.tierText,tier===i&&styles.tierSelected]}>{name}</Text>
      {tier===i&&<View style={styles.underline}/>}
    </TouchableOpacity>)}
   </ScrollView>
   <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:26}}>
    <View style={styles.hero}>
      <View style={styles.orbit}/>
      <Image source={VIP_EMBLEMS[current]} style={styles.heroEmblem} resizeMode="contain"/>
      <View style={styles.pedestal}/>
      <Text style={styles.duration}>VIP validity · 30 days</Text>
    </View>
    <View style={styles.privilegePanel}>
      <View style={styles.panelHeading}><Text style={styles.panelHeadingText}>✦  VIP PRIVILEGES  ✦</Text></View>
      <View style={styles.grid}>
       {allPrivileges.map(([label,icon])=>{const activeItem=unlocked.find(item=>item[0]===label);const active=!!activeItem;const unlockTier=VIP_PRIVILEGES.findIndex(list=>list.some(item=>item[0]===label));return <View key={label} style={[styles.privilege,!active&&styles.privilegeLocked]}>
        <OptionIcon name={icon} active={active}/><Text style={[styles.privilegeText,active?styles.privilegeTextActive:styles.privilegeTextLocked]}>{label}</Text>{active&&!!activeItem[2]&&<Text style={styles.privilegeDetail}>{activeItem[2]}</Text>}{!active&&<Text style={styles.privilegeLockedDetail}>Unlock at {TIERS[unlockTier]}</Text>}
       </View>;})}
      </View>
    </View>
    <View style={styles.purchaseBar}>
      <View style={{flex:1}}><Text style={styles.price}>New: {price} Gold</Text><Text style={styles.priceSub}>Renewal: {renewalPrice} Gold · 25% OFF</Text><Text style={styles.priceSub}>30 days · {current}</Text></View>
      <TouchableOpacity style={styles.buy} onPress={()=>Alert.alert('VIP purchase','VIP purchase for your own membership will be enabled after the TALKZY wallet and membership service are connected. Event-earned VIP cards can be gifted only from your VIP Bag.')}><Text style={styles.buyText}>Buy for Me</Text></TouchableOpacity>
    </View>
    <TouchableOpacity style={styles.recordsLink} onPress={()=>setPage('records')}><Text style={styles.recordsText}>VIP records  ›</Text></TouchableOpacity>
   </ScrollView>
  </> : page==='bag' ? <View style={styles.pageBody}>
    <View style={styles.segment}>{['Received','Sent'].map(t=><TouchableOpacity key={t} onPress={()=>setBagTab(t)} style={[styles.segmentItem,bagTab===t&&styles.segmentActive]}><Text style={[styles.segmentText,bagTab===t&&styles.segmentTextActive]}>{t}</Text></TouchableOpacity>)}</View>
    <View style={styles.bagRules}>
      <Text style={styles.bagRulesTitle}>EVENT VIP REWARDS</Text>
      <Text style={styles.bagRulesText}>VIP cards enter your Bag only when you earn them through an official event milestone or a top-three event reward.</Text>
      <Text style={styles.bagRulesText}>Only cards in your Bag can be gifted. Each card follows its own gifting eligibility and criteria.</Text>
      <Text style={styles.bagRulesText}>If a card is non-giftable, it stays for your personal use. Its Gift option unlocks only after you complete the criteria shown on that card.</Text>
      <Text style={styles.bagRulesText}>Buying VIP for yourself does not add a gift card to your Bag. VIP renewal is only for your own membership.</Text>
    </View>
    <View style={styles.empty}><Text style={styles.emptyIcon}>♜</Text><Text style={styles.emptyText}>No {bagTab.toLowerCase()} event VIP cards yet.</Text></View>
   </View> : <View style={styles.pageBody}>
    <View style={styles.segment}>{['Purchase','Renewal','Send','Use'].map(t=><TouchableOpacity key={t} onPress={()=>setRecordsTab(t)} style={[styles.segmentItem,recordsTab===t&&styles.segmentActive]}><Text style={[styles.segmentText,recordsTab===t&&styles.segmentTextActive]}>{t}</Text></TouchableOpacity>)}</View>
    <View style={styles.empty}><Text style={styles.emptyIcon}>▤</Text><Text style={styles.emptyText}>No {recordsTab.toLowerCase()} records yet.</Text></View>
   </View>}
 </SafeAreaView>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:'#100E16'},header:{height:52,flexDirection:'row',alignItems:'center',justifyContent:'center',backgroundColor:'#191620',borderBottomWidth:1,borderBottomColor:'#332B3A'},
 back:{position:'absolute',left:10,width:42,height:42,justifyContent:'center'},backText:{fontSize:31,color:'#F5D19A'},headerTitle:{fontSize:16,fontWeight:'800',color:'#FFF'},headerAction:{position:'absolute',right:14,padding:8},headerActionText:{fontSize:21,color:'#F6C47B'},
 tierRow:{paddingHorizontal:12,alignItems:'center',gap:15,height:67},tierButton:{height:62,justifyContent:'center',alignItems:'center',minWidth:48,backgroundColor:'transparent'},tierEmblem:{width:42,height:42,marginBottom:1,backgroundColor:'transparent'},tierText:{fontSize:12,color:'#B7AEBE'},tierSelected:{color:'#FFE0AA',fontWeight:'900'},underline:{height:2,width:22,backgroundColor:'#F6C47B',position:'absolute',bottom:0,borderRadius:2},
 hero:{height:SCREEN_HEIGHT*0.4,alignItems:'center',justifyContent:'center',overflow:'hidden'},heroEmblem:{width:176,height:176,backgroundColor:'transparent'},orbit:{position:'absolute',width:220,height:170,borderRadius:110,borderWidth:1,borderColor:'#A8784B55'},emblem:{width:130,height:130,borderRadius:65,borderWidth:2,borderColor:'#C18A4F',backgroundColor:'#302331',alignItems:'center',justifyContent:'center',elevation:9,shadowColor:'#E9A75C',shadowOpacity:.55,shadowRadius:18},emblemText:{fontSize:17,fontWeight:'900',letterSpacing:1,color:'#FFE0A6',textAlign:'center'},emblemSub:{fontSize:11,color:'#E9B878',marginTop:4,letterSpacing:3},pedestal:{width:190,height:12,borderRadius:20,marginTop:7,backgroundColor:'#4A342B',borderWidth:1,borderColor:'#A97A49'},duration:{fontSize:11,color:'#E7C08E',marginTop:8},
 privilegePanel:{marginHorizontal:10,backgroundColor:'#211C2A',borderRadius:12,borderWidth:1,borderColor:'#453647',paddingHorizontal:8,paddingBottom:12},panelHeading:{alignSelf:'center',backgroundColor:'#DCA15C',paddingHorizontal:20,paddingVertical:7,borderRadius:5,marginTop:12,marginBottom:17},panelHeadingText:{fontSize:12,fontWeight:'900',color:'#382316'},grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-around'},privilege:{width:'32%',minHeight:78,alignItems:'center',justifyContent:'flex-start',paddingTop:2,gap:5},privilegeLocked:{opacity:0.48},privilegeText:{fontSize:10,color:'#D8C9C1',textAlign:'center'},privilegeTextActive:{color:'#FFE0A6',fontWeight:'800'},privilegeTextLocked:{color:'#827987'},privilegeLockedDetail:{fontSize:8,color:'#817783',textAlign:'center',lineHeight:11,marginTop:1},privilegeDetail:{fontSize:8,color:'#AFA0AE',textAlign:'center',lineHeight:11,marginTop:1},
 purchaseBar:{marginHorizontal:10,marginTop:12,padding:12,borderRadius:10,backgroundColor:'#211D29',borderWidth:1,borderColor:'#413342',flexDirection:'row',alignItems:'center'},price:{fontSize:14,fontWeight:'900',color:'#FFD08C'},priceSub:{fontSize:10,color:'#A99BA9',marginTop:3},buy:{backgroundColor:'#F5C783',paddingHorizontal:30,paddingVertical:10,borderRadius:22},buyText:{fontSize:13,fontWeight:'900',color:'#392416'},recordsLink:{alignSelf:'center',padding:16},recordsText:{fontSize:12,color:'#D8B77E'},
 pageBody:{flex:1,padding:14},bagRules:{backgroundColor:'#211D29',borderWidth:1,borderColor:'#594332',borderRadius:12,padding:13,marginTop:14,gap:8},bagRulesTitle:{fontSize:11,fontWeight:'900',letterSpacing:1,color:'#FFD08C'},bagRulesText:{fontSize:11,lineHeight:16,color:'#C9BBC9'},segment:{flexDirection:'row',backgroundColor:'#211D29',borderRadius:22,padding:4},segmentItem:{flex:1,paddingVertical:10,alignItems:'center',borderRadius:18},segmentActive:{backgroundColor:'#E8B977'},segmentText:{fontSize:11,color:'#C8B9C7'},segmentTextActive:{color:'#302116',fontWeight:'900'},empty:{flex:1,alignItems:'center',justifyContent:'center',gap:10},emptyIcon:{fontSize:35,color:'#D5A76D'},emptyText:{fontSize:12,color:'#A99FAC'}
});
