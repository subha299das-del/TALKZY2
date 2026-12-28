import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert, SafeAreaView, Modal, Image, Dimensions, Animated, Easing } from 'react-native';
import Svg, { Path, Circle, Ellipse, Rect, Polygon, Defs, Mask, Image as SvgImage, LinearGradient, Stop } from 'react-native-svg';
import { DynamicAssetImage, useDynamicAsset } from './DynamicAssets';

const SCREEN_HEIGHT = Dimensions.get('window').height;
const VIP_BACKGROUND = require('./assets/vip page background.png');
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
    ['Admin Increase','admin','9 admins total in your room'],
    ['Exclusive Nickname','nickname','Profile name shown in green']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','admin','11 admins total in your room'],
    ['Exclusive Nickname','nickname','Profile name shown in blue'],
    ['Entrance Effect','entrance',''],
    ['VIP Profile Card','profile','']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','admin','13 admins total in your room'],
    ['Exclusive Nickname','nickname','Profile name shown in purple'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','profile',''],
    ['Room Message Background','messageBg','Custom chat bar design to be added later'],
    ['Entrance Effect','entrance','']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','admin','15 admins total in your room'],
    ['Exclusive Nickname','nickname','Profile name shown in golden colour'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','profile',''],
    ['Room Message Background','messageBg','Custom chat bar design to be added later'],
    ['Entrance Effect','entrance',''],
    ['Exclusive Headwear','headwear',''],
    ['Level Acceleration','level','']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','admin','17 admins total in your room'],
    ['Exclusive Nickname','nickname','Profile name shown in blue'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','profile',''],
    ['Room Message Background','messageBg','Custom chat bar design to be added later'],
    ['Entrance Effect','entrance',''],
    ['Exclusive Headwear','headwear',''],
    ['Level Acceleration','level',''],
    ['Speak Freely','speak','Unrestricted messaging in guest mode'],
    ['Take Mic Freely','takeMic','Unrestricted mic access in guest mode']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','admin','19 admins total in your room'],
    ['Exclusive Nickname','nickname','Profile name shown in red'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','profile',''],
    ['Room Message Background','messageBg','Custom chat bar design to be added later'],
    ['Entrance Effect','entrance',''],
    ['Exclusive Headwear','headwear',''],
    ['Level Acceleration','level',''],
    ['Speak Freely','speak','Unrestricted messaging in guest mode'],
    ['Take Mic Freely','takeMic','Unrestricted mic access in guest mode'],
    ['GIF Avatar','gifAvatar',''],
    ['1-to-1 Customer Service','support','Direct communication with a supervisor or manager']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','admin','21 admins total in your room'],
    ['Exclusive Nickname','nickname','Profile name shown in purple'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','profile',''],
    ['Room Message Background','messageBg','Custom chat bar design to be added later'],
    ['Entrance Effect','entrance',''],
    ['Exclusive Headwear','headwear',''],
    ['Level Acceleration','level',''],
    ['Speak Freely','speak','Unrestricted messaging in guest mode'],
    ['Take Mic Freely','takeMic','Unrestricted mic access in guest mode'],
    ['GIF Avatar','gifAvatar',''],
    ['1-to-1 Customer Service','support','Direct communication with a supervisor or manager'],
    ['Animated ID','animatedId','Profile ID number in purple with a moving light effect'],
    ['Anti-Mute','antiMute','No one can mute or block you except in an official room']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','admin','22 admins total in your room'],
    ['Exclusive Nickname','nickname','Golden profile name with star-sprinkler effect'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','profile',''],
    ['Room Message Background','messageBg','Custom chat bar design to be added later'],
    ['Entrance Effect','entrance',''],
    ['Exclusive Headwear','headwear',''],
    ['Level Acceleration','level',''],
    ['Speak Freely','speak','Unrestricted messaging in guest mode'],
    ['Take Mic Freely','takeMic','Unrestricted mic access in guest mode'],
    ['GIF Avatar','gifAvatar',''],
    ['1-to-1 Customer Service','support','Direct communication with a supervisor or manager'],
    ['Animated ID','animatedId','Golden profile ID with moving light and star-sprinkle effects'],
    ['Anti-Mute','antiMute','No one can mute or block you except in an official room'],
    ['GIF Room Avatar','roomAvatar',''],
    ['GIF Custom Room Theme','roomTheme','']
  ],
  [
    ['Medal','medal',''],
    ['Daily Coins','coin',''],
    ['Admin Increase','admin','23 admins total in your room'],
    ['Exclusive Nickname','nickname','Rainbow profile name with star-sprinkler effect'],
    ['Exclusive Mount','mount',''],
    ['VIP Profile Card','profile',''],
    ['Room Message Background','messageBg','Custom chat bar design to be added later'],
    ['Entrance Effect','entrance',''],
    ['Exclusive Headwear','headwear',''],
    ['Level Acceleration','level',''],
    ['Speak Freely','speak','Unrestricted messaging in guest mode'],
    ['Take Mic Freely','takeMic','Unrestricted mic access in guest mode'],
    ['GIF Avatar','gifAvatar',''],
    ['1-to-1 Customer Service','support','Direct communication with a supervisor or manager'],
    ['Animated ID','animatedId','Rainbow profile ID with moving light effect'],
    ['Anti-Mute','antiMute','No one can mute or block you except in an official room'],
    ['GIF Room Avatar','roomAvatar',''],
    ['GIF Custom Room Theme','roomTheme',''],
    ['Anti-Kick','antiKick','No one can kick you except an official supervisor or higher authority'],
    ['Hide Personal Information','privacy','Other users cannot see your personal information']
  ]
];
const PRIVILEGE_DESCRIPTIONS = {
 medal:'Your VIP level icon serves as both your exclusive medal and badge.',
 coin:'Collect your daily Gold coin reward.',
 admin:'Increase the maximum number of admins allowed in your room.',
 nickname:'Show your profile name in an exclusive VIP colour.',
 entrance:'Show a special VIP effect when you enter a room.',
 profile:'Display an exclusive VIP profile card.',
 mount:'Unlock and use an exclusive VIP mount.',
 messageBg:'Give your room messages a unique custom background.',
 headwear:'Wear exclusive VIP headwear on your avatar.',
 level:'Receive benefits that help accelerate your level progress.',
 speak:'Send messages freely while using guest mode.',
 takeMic:'Take the microphone freely while using guest mode.',
 gifAvatar:'Set an animated GIF as your profile avatar.',
 support:'Get direct one-to-one assistance from customer support.',
 animatedId:'Display your profile ID with a special animated effect.',
 antiMute:'Ordinary users cannot mute or block you; official moderation still applies.',
 roomAvatar:'Set an animated GIF as your room avatar.',
 roomTheme:'Personalize your room with an animated custom theme.',
 antiKick:'Ordinary users cannot kick you; official moderation still applies.',
 privacy:'Hide your personal information from other users.'
};
const ICONS = {
 medal:<><Circle cx="12" cy="9" r="6"/><Path d="M8.5 14l-2 8 5.5-3 5.5 3-2-8"/><Path d="M12 5l1.2 2.1 2.4.4-1.7 1.7.4 2.4-2.3-1.1-2.2 1.1.4-2.4-1.8-1.7 2.5-.4z"/></>,
 coin:<><Ellipse cx="12" cy="6" rx="8" ry="3"/><Path d="M4 6v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0"/><Path d="M12 8v8m-2-5c0-2 4-2 4 0s-4 1-4 3 4 2 4 0"/></>,
 admin:<><Circle cx="9" cy="8" r="3"/><Path d="M3 20v-1a6 6 0 0112 0v1m2-13a3 3 0 010 6m1 2a5 5 0 013 5"/><Path d="M22 3v5m-2.5-2.5h5"/></>,
 nickname:<><Path d="M5 19L17 7a3 3 0 014 4L9 23H5z"/><Path d="M14 10l4 4M5 23h9"/></>,
 entrance:<><Path d="M5 21V3h12v18M9 12h.1"/><Path d="M13 12h9m-4-4l4 4-4 4"/></>,
 profile:<><Rect x="3" y="4" width="18" height="16" rx="2"/><Circle cx="9" cy="10" r="2.5"/><Path d="M5.5 17c.5-2.5 2-3.5 3.5-3.5s3 1 3.5 3.5m2-7h4m-4 3h4"/></>,
 mount:<><Path d="M3 18l2-7 4-4 5 2 3-3 4 5 1 7H3z"/><Path d="M7 18v3m12-3v3M9 7L8 4m9 5l2-4"/></>,
 messageBg:<><Path d="M3 5h18v12H9l-6 4z"/><Path d="M7 10h10M7 14h7"/><Path d="M18 3l1 2 2 .5-1.5 1.5L20 9l-2-1-2 1 .5-2L15 5.5l2-.5z"/></>,
 headwear:<><Path d="M3 19c0-2 4-4 9-4s9 2 9 4-4 3-9 3-9-1-9-3z"/><Path d="M6 15c.5-6 2.5-10 6-10s5.5 4 6 10M9 9l3 3 3-3"/></>,
 level:<><Path d="M3 21h18M5 21v-6h4v6m2 0V9h4v12m2 0V4h4v17"/><Path d="M4 10l5-4 4 1 7-5m-4 0h4v4"/></>,
 speak:<><Path d="M3 10h4l7-5v14l-7-5H3z"/><Path d="M17 9a5 5 0 010 6m2.5-9a9 9 0 010 12"/></>,
 takeMic:<><Rect x="9" y="3" width="6" height="12" rx="3"/><Path d="M5 11a7 7 0 0014 0m-7 7v3m-4 0h8"/></>,
 gifAvatar:<><Circle cx="12" cy="12" r="9"/><Circle cx="9" cy="10" r=".7"/><Circle cx="15" cy="10" r=".7"/><Path d="M8.5 15c2 2.5 5 2.5 7 0M3 5l2-2m14 0l2 2"/></>,
 support:<><Path d="M4 13v-2a8 8 0 0116 0v2"/><Path d="M4 12H7v7H5a2 2 0 01-2-2v-3a2 2 0 011-2zm16 0h-3v7h2a2 2 0 002-2v-3a2 2 0 00-1-2zM17 20c-1 2-3 3-5 3"/></>,
 animatedId:<><Rect x="3" y="4" width="18" height="16" rx="2"/><Circle cx="9" cy="10" r="2.5"/><Path d="M5.5 17c.5-2.5 2-3.5 3.5-3.5s3 1 3.5 3.5m2-7h4m-4 3h4"/><Path d="M18 2l1 2 2 1-2 1-1 2-1-2-2-1 2-1z"/></>,
 antiMute:<><Path d="M3 10h4l7-5v14l-7-5H3z"/><Path d="M17 10l5 5m0-5l-5 5"/></>,
 roomAvatar:<><Rect x="3" y="4" width="18" height="16" rx="2"/><Circle cx="9" cy="10" r="2.5"/><Path d="M5.5 17c.5-2.5 2-3.5 3.5-3.5s3 1 3.5 3.5"/><Path d="M16 8l2-2 2 2-2 2zM16 15l2-2 2 2-2 2z"/></>,
 roomTheme:<><Path d="M3 7l9-4 9 4v12l-9 3-9-3zM3 7l9 4 9-4M12 11v11"/><Path d="M7 13l2 2-2 2m10-4l-2 2 2 2"/></>,
 antiKick:<><Path d="M5 3h12v18H5zM10 12h10m-4-4l4 4-4 4M3 3l18 18"/></>,
 privacy:<><Path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5-9.5-6.5-9.5-6.5z"/><Circle cx="12" cy="12" r="3"/><Path d="M4 4l16 16"/></>
};

function OptionIcon({name}) {
 const remote = useDynamicAsset('vip.privilege.' + name);
 if (remote?.url) return <Image source={{uri:remote.url}} style={{width:27,height:27}} resizeMode="contain"/>;
 return <Svg width={27} height={27} viewBox="0 0 24 24" fill="none" stroke="#F5EFE6" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">{ICONS[name] || ICONS.medal}</Svg>;
}


const AnimatedRect = Animated.createAnimatedComponent(Rect);

function MainVipLight({size,assetKey,fallback}) {
 const sweep = useRef(new Animated.Value(-1)).current;
 const asset = useDynamicAsset(assetKey);
 const imageSource = asset?.localUri || asset?.url ? {uri:asset.localUri || asset.url} : fallback;
 useEffect(()=>{
  const animation = Animated.loop(Animated.sequence([
   Animated.timing(sweep,{toValue:1,duration:1900,easing:Easing.inOut(Easing.quad),useNativeDriver:false}),
   Animated.delay(650),
   Animated.timing(sweep,{toValue:-1,duration:0,useNativeDriver:false}),
   Animated.delay(250)
  ]));
  animation.start();
  return ()=>animation.stop();
 },[sweep]);
 const shineX = sweep.interpolate({inputRange:[-1,1],outputRange:[-size*.35,size*1.05]});
 return <View pointerEvents="none" style={{width:size,height:size,alignItems:'center',justifyContent:'center',backgroundColor:'transparent'}}>
  <DynamicAssetImage assetKey={assetKey} fallback={fallback} style={{width:size,height:size,backgroundColor:'transparent'}} resizeMode="contain"/>
  <Svg pointerEvents="none" width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{position:'absolute',left:0,top:0}}>
   <Defs>
    <Mask id="vip-emblem-alpha-mask" x="0" y="0" width={size} height={size} maskUnits="userSpaceOnUse">
     <SvgImage href={imageSource} x="0" y="0" width={size} height={size} preserveAspectRatio="xMidYMid meet"/>
    </Mask>
    <LinearGradient id="vip-emblem-shine" x1="0" y1="0" x2="1" y2="0">
     <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0"/>
     <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity="0.12"/>
     <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.82"/>
     <Stop offset="0.58" stopColor="#FFF1C9" stopOpacity="0.35"/>
     <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0"/>
    </LinearGradient>
   </Defs>
   <AnimatedRect x={shineX} y="0" width={size*.34} height={size} fill="url(#vip-emblem-shine)" mask="url(#vip-emblem-alpha-mask)"/>
  </Svg>
 </View>;
}


export default function VipScreen({ onClose, profile, api }) {
 const [tier,setTier]=useState(0);
 const [page,setPage]=useState('main');
 const [bagTab,setBagTab]=useState('Received');
 const [recordsTab,setRecordsTab]=useState('Purchase');
 const [bagOptions,setBagOptions]=useState(false);
 const [privilegePopup,setPrivilegePopup]=useState(null);
 const [vipPrices,setVipPrices]=useState([0.63,1.8,6.75,18,45,90,180,360,720,1440]);
 const [activeMembership,setActiveMembership]=useState(null);
 const [vipMemberships,setVipMemberships]=useState([]);
 const [vipNow,setVipNow]=useState(Date.now());
 const [vipBusy,setVipBusy]=useState(false);
 useEffect(()=>{ let active=true; if(api) api('/api/config').then(config=>{ if(active&&Array.isArray(config.vipPrices)&&config.vipPrices.length===10) setVipPrices(config.vipPrices.map(Number)); }).catch(()=>{}); return ()=>{active=false;}; },[api]);
 const loadVipMembership=React.useCallback(async()=>{ if(!api)return; try{ const result=await api('/api/vip/state'); const list=Array.isArray(result?.memberships)?result.memberships:(result?.membership?[result.membership]:[]); setVipMemberships(list); setActiveMembership(list.find(item=>item.status==='active')||result?.membership||null); }catch(error){ console.warn('VIP membership state unavailable:',error?.message||error); } },[api]);
 useEffect(()=>{loadVipMembership();const refresh=setInterval(loadVipMembership,60000);return()=>clearInterval(refresh);},[loadVipMembership]);
 useEffect(()=>{const timer=setInterval(()=>setVipNow(Date.now()),60000);return()=>clearInterval(timer);},[]);
 const membershipActive=!!activeMembership&&new Date(activeMembership.expires_at).getTime()>vipNow;
 const activeTier=membershipActive?Number(activeMembership.tier):-1;
 const activeTierDiscount=membershipActive&&activeTier===tier;
 const selectedMembership=vipMemberships.find(item=>Number(item.tier)===tier&&new Date(item.expires_at).getTime()>vipNow);
 const selectedIsQueued=!!selectedMembership&&selectedMembership.status==='queued';
 const selectedDaysLeft=selectedMembership?(selectedIsQueued?30:Number(selectedMembership.days_left??Math.max(0,29-Math.floor((vipNow-new Date(selectedMembership.activated_at).getTime())/86400000)))):0;
 const purchaseVip=async()=>{if(vipBusy)return;if(!api){Alert.alert('VIP unavailable','Please sign in and reconnect to the TALKZY server.');return;}setVipBusy(true);try{const result=await api('/api/vip/purchase',{method:'POST',body:JSON.stringify({tier})});if(Array.isArray(result?.memberships)){setVipMemberships(result.memberships);setActiveMembership(result.memberships.find(item=>item.status==='active')||null);setVipNow(Date.now());Alert.alert(result.queued?'VIP purchase successful':'VIP purchase successful',result.queued?'Your new VIP is queued. It will activate automatically when the current VIP expires.':'Your VIP membership has been renewed or activated for 720 hours.');}else{throw new Error('The server did not confirm the VIP purchase.');}}catch(error){Alert.alert('VIP purchase failed',error?.message||'Please try again.');}finally{setVipBusy(false);}};
 const current=TIERS[tier];
 const allPrivileges=useMemo(()=>Array.from(new Map(VIP_PRIVILEGES.flat().map(item=>[item[0],item])).values()),[]);
 const unlocked=VIP_PRIVILEGES[tier];
 const price=useMemo(()=>`${(Number(vipPrices[tier]||0)*(activeTierDiscount?0.75:1)).toLocaleString('en-IN',{maximumFractionDigits:3})}M`,[tier,vipPrices,activeTierDiscount]);
 const header=page==='bag'?'VIP Bag':page==='records'?'VIP Records':'VIP';
 return <SafeAreaView style={styles.root}><DynamicAssetImage assetKey="vip.background" fallback={VIP_BACKGROUND} style={styles.backgroundImage} resizeMode="cover"/>
  <View style={styles.header}>
   <TouchableOpacity onPress={page==='main'?onClose:()=>setPage('main')} style={styles.back}><Text style={styles.backText}>‹</Text></TouchableOpacity>
   <Text style={styles.headerTitle}>{header}</Text>
   <TouchableOpacity onPress={()=>{if(page==='main'){setPage('bag');setBagOptions(false);}else if(page==='bag'){setBagOptions(v=>!v);}else{setPage('bag');setBagOptions(false);}}} style={styles.headerAction}><Text style={styles.headerActionText}>{page==='main'?'▣':'⋮'}</Text></TouchableOpacity>
   {page==='bag'&&bagOptions&&<View style={styles.headerMenu}><TouchableOpacity style={styles.headerMenuItem} onPress={()=>{setPage('records');setBagOptions(false);}}><Text style={styles.headerMenuText}>VIP Records</Text></TouchableOpacity></View>}
  </View>
  {page==='main' ? <>
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tierRow}>
    {TIERS.map((name,i)=><TouchableOpacity key={name} onPress={()=>setTier(i)} style={styles.tierButton}>
      <DynamicAssetImage assetKey={"vip.badge." + name.toLowerCase()} fallback={VIP_EMBLEMS[name]} style={styles.tierEmblem} resizeMode="contain"/>
      <Text style={[styles.tierText,tier===i&&styles.tierSelected]}>{name}</Text>
      {tier===i&&<View style={styles.underline}/>}
    </TouchableOpacity>)}
   </ScrollView>
   <View style={styles.hero}>
    <MainVipLight size={Math.min(245,SCREEN_HEIGHT*.30)} assetKey={"vip.badge." + current.toLowerCase()} fallback={VIP_EMBLEMS[current]}/>
   </View>
   {selectedMembership&&<View style={styles.durationPill}><Text style={styles.duration}>{selectedIsQueued?'30 Days Left · Starts after current VIP':selectedDaysLeft+' Days Left · Active'}</Text></View>}
   <View style={styles.privilegePanel}>
    <View style={styles.panelHeading}><Text style={styles.panelHeadingText}>✦  VIP PRIVILEGES  ✦</Text></View>
    <ScrollView style={styles.privilegeScroll} contentContainerStyle={styles.privilegeScrollContent} showsVerticalScrollIndicator={true}>
     <View style={styles.grid}>
      {allPrivileges.map(([label,icon])=>{const activeItem=unlocked.find(item=>item[0]===label);const active=!!activeItem;return <TouchableOpacity key={label} activeOpacity={0.8} onPress={()=>setPrivilegePopup({label,icon,description:activeItem?.[2] || PRIVILEGE_DESCRIPTIONS[label] || 'VIP privilege details.'})} style={[styles.privilege,!active&&styles.privilegeLocked]}>
       <View style={styles.privilegeIconGlow}><OptionIcon name={icon}/></View><Text style={[styles.privilegeText,active?styles.privilegeTextActive:styles.privilegeTextLocked]}>{label}</Text>{active&&!!activeItem[2]&&<Text style={styles.privilegeDetail}>{activeItem[2]}</Text>}
      </TouchableOpacity>;})}
     </View>
    </ScrollView>
   </View>
   <View style={styles.purchaseBar}>
    <View style={{flex:1}}><Text style={styles.price}>New: {price} Gold</Text><Text style={styles.priceSub}>{activeTierDiscount?'25% active-tier renewal discount · ':selectedIsQueued?'Purchased · Waiting for activation · ':' ' }30 days · {current}</Text></View>
    <TouchableOpacity style={[styles.buy,vipBusy&&{opacity:0.6}]} disabled={vipBusy} onPress={purchaseVip}><Text style={styles.buyText}>{vipBusy?'Please wait…':activeTierDiscount?'Renew':selectedIsQueued?'Buy Again':'Buy'}</Text></TouchableOpacity>
   </View>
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
  <Modal transparent visible={!!privilegePopup} animationType="fade" onRequestClose={()=>setPrivilegePopup(null)}>
   <View style={styles.privilegeModalOverlay}>
    <View style={styles.privilegeModal}>
     <View style={styles.privilegeModalHeader}>
      <Text style={styles.privilegeModalEyebrow}>✦ VIP PRIVILEGE</Text>
      <TouchableOpacity onPress={()=>setPrivilegePopup(null)} hitSlop={{top:10,bottom:10,left:10,right:10}}><Text style={styles.privilegeModalClose}>×</Text></TouchableOpacity>
     </View>
     {privilegePopup&&<View style={styles.privilegeModalContent}>
      <View style={styles.privilegeModalIcon}><OptionIcon name={privilegePopup.icon}/></View>
      <Text style={styles.privilegeModalTitle}>{privilegePopup.label}</Text>
      <Text style={styles.privilegeModalDescription}>{privilegePopup.description}</Text>
     </View>}
     <TouchableOpacity style={styles.privilegeModalButton} onPress={()=>setPrivilegePopup(null)}><Text style={styles.privilegeModalButtonText}>GOT IT</Text></TouchableOpacity>
    </View>
   </View>
  </Modal>
 </SafeAreaView>;
}
const styles=StyleSheet.create({
 root:{flex:1,backgroundColor:'#0B0917'},backgroundImage:{...StyleSheet.absoluteFillObject,width:'100%',height:'100%'},header:{height:52,flexDirection:'row',alignItems:'center',justifyContent:'center',backgroundColor:'#100D1BCC',borderBottomWidth:1,borderBottomColor:'#8A603955'},
 back:{position:'absolute',left:10,width:42,height:42,justifyContent:'center'},backText:{fontSize:31,color:'#F5D19A'},headerTitle:{fontSize:16,fontWeight:'800',color:'#FFF'},headerAction:{position:'absolute',right:14,padding:8,zIndex:10},headerActionText:{fontSize:23,color:'#F6C47B'},headerMenu:{position:'absolute',right:10,top:48,zIndex:20,minWidth:135,backgroundColor:'#211827',borderWidth:1,borderColor:'#C18A4F',borderRadius:10,padding:5},headerMenuItem:{paddingVertical:11,paddingHorizontal:12},headerMenuText:{fontSize:12,color:'#FFE0A6',fontWeight:'800'},
 tierRow:{paddingHorizontal:12,alignItems:'center',gap:15,height:70,backgroundColor:'#100B1A55'},tierButton:{height:62,justifyContent:'center',alignItems:'center',minWidth:48,backgroundColor:'transparent'},tierEmblem:{width:42,height:42,marginBottom:1,backgroundColor:'transparent'},tierText:{fontSize:12,color:'#B7AEBE'},tierSelected:{color:'#FFE0AA',fontWeight:'900'},underline:{height:2,width:22,backgroundColor:'#F6C47B',position:'absolute',bottom:0,borderRadius:2},
 hero:{height:Math.min(350,SCREEN_HEIGHT*0.405),alignItems:'center',justifyContent:'flex-end',overflow:'visible',paddingBottom:152},heroEmblem:{width:Math.min(245,SCREEN_HEIGHT*.30),height:Math.min(245,SCREEN_HEIGHT*.30),backgroundColor:'transparent',zIndex:2},orbit:{position:'absolute',width:260,height:220,borderRadius:130,borderWidth:1,borderColor:'#D5A15B66',top:12,backgroundColor:'#2A173322'},emblem:{width:130,height:130,borderRadius:65,borderWidth:2,borderColor:'#C18A4F',backgroundColor:'#302331',alignItems:'center',justifyContent:'center',elevation:9,shadowColor:'#E9A75C',shadowOpacity:.55,shadowRadius:18},emblemText:{fontSize:17,fontWeight:'900',letterSpacing:1,color:'#FFE0A6',textAlign:'center'},emblemSub:{fontSize:11,color:'#E9B878',marginTop:4,letterSpacing:3},pedestal:{width:190,height:12,borderRadius:20,marginTop:7,backgroundColor:'#4A342B',borderWidth:1,borderColor:'#A97A49'},duration:{fontSize:11,color:'#FFE0A6',marginTop:0,fontWeight:'800'},durationPill:{alignSelf:'center',marginTop:2,marginBottom:4,paddingHorizontal:18,paddingVertical:6,borderRadius:18,borderWidth:1,borderColor:'#D9A45D',backgroundColor:'#100B18DD'},
 privilegeScroll:{flex:1,minHeight:0},privilegeScrollContent:{paddingBottom:12},privilegePanel:{flex:1,minHeight:0,marginHorizontal:10,marginTop:2,backgroundColor:'#171322E8',borderRadius:18,borderWidth:1,borderColor:'#A7794355',paddingHorizontal:8,paddingBottom:4,overflow:'hidden'},panelHeading:{alignSelf:'center',backgroundColor:'#F1C17D',paddingHorizontal:22,paddingVertical:8,borderBottomLeftRadius:20,borderBottomRightRadius:20,marginTop:0,marginBottom:17},panelHeadingText:{fontSize:12,fontWeight:'900',color:'#382316'},grid:{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-around',rowGap:10},privilege:{width:'32%',minHeight:78,alignItems:'center',justifyContent:'flex-start',paddingTop:2,gap:5},privilegeIconGlow:{width:43,height:43,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:'#F6C47B12',borderWidth:1,borderColor:'#F6C47B55',shadowColor:'#FFD58C',shadowOffset:{width:0,height:0},shadowOpacity:0.85,shadowRadius:9,elevation:8},privilegeLocked:{opacity:0.48},privilegeText:{fontSize:10,color:'#D8C9C1',textAlign:'center'},privilegeTextActive:{color:'#FFE0A6',fontWeight:'800'},privilegeTextLocked:{color:'#827987'},privilegeLockedDetail:{fontSize:8,color:'#817783',textAlign:'center',lineHeight:11,marginTop:1},privilegeDetail:{fontSize:8,color:'#AFA0AE',textAlign:'center',lineHeight:11,marginTop:1},
 purchaseBar:{flexShrink:0,marginHorizontal:10,marginTop:6,marginBottom:5,padding:12,borderRadius:10,backgroundColor:'#211D29',borderWidth:1,borderColor:'#413342',flexDirection:'row',alignItems:'center'},price:{fontSize:14,fontWeight:'900',color:'#FFD08C'},priceSub:{fontSize:10,color:'#A99BA9',marginTop:3},buy:{backgroundColor:'#F5C783',paddingHorizontal:30,paddingVertical:10,borderRadius:22},buyText:{fontSize:13,fontWeight:'900',color:'#392416'},
 privilegeModalOverlay:{flex:1,backgroundColor:'#000000A8',alignItems:'center',justifyContent:'center',paddingHorizontal:28},privilegeModal:{width:'100%',maxWidth:360,backgroundColor:'#171322',borderRadius:22,borderWidth:1,borderColor:'#B8874D',padding:16},privilegeModalHeader:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},privilegeModalEyebrow:{fontSize:12,fontWeight:'900',letterSpacing:.7,color:'#F7D49A'},privilegeModalClose:{fontSize:27,lineHeight:29,color:'#D8C3A7',paddingHorizontal:3},privilegeModalContent:{alignItems:'center',paddingTop:12,paddingBottom:15,gap:9},privilegeModalIcon:{width:76,height:76,borderRadius:20,backgroundColor:'#35243A',borderWidth:1,borderColor:'#D5A45F',alignItems:'center',justifyContent:'center'},privilegeModalTitle:{fontSize:17,fontWeight:'900',color:'#FFE0A6',textAlign:'center'},privilegeModalDescription:{fontSize:12,lineHeight:17,color:'#CDB9A8',textAlign:'center'},privilegeModalButton:{backgroundColor:'#E9BD7B',borderRadius:22,paddingVertical:11,alignItems:'center'},privilegeModalButtonText:{fontSize:12,fontWeight:'900',letterSpacing:.5,color:'#382416'},
 pageBody:{flex:1,padding:14},bagRules:{backgroundColor:'#211D29',borderWidth:1,borderColor:'#594332',borderRadius:12,padding:13,marginTop:14,gap:8},bagRulesTitle:{fontSize:11,fontWeight:'900',letterSpacing:1,color:'#FFD08C'},bagRulesText:{fontSize:11,lineHeight:16,color:'#C9BBC9'},segment:{flexDirection:'row',backgroundColor:'#211D29',borderRadius:22,padding:4},segmentItem:{flex:1,paddingVertical:10,alignItems:'center',borderRadius:18},segmentActive:{backgroundColor:'#E8B977'},segmentText:{fontSize:11,color:'#C8B9C7'},segmentTextActive:{color:'#302116',fontWeight:'900'},empty:{flex:1,alignItems:'center',justifyContent:'center',gap:10},emptyIcon:{fontSize:35,color:'#D5A76D'},emptyText:{fontSize:12,color:'#A99FAC'}
});
