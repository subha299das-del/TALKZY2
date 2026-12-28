import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image } from 'react-native';

export default function HtmlMeHomeScreen({
  profile = {}, avatarUri = '', displayName = '', personalSignature = '',
  isFounder = false, isCoinSeller = false, onOpenProfile, onOpenSettings,
  onOpenWallet, onOpenVip, onOpenSvip, onOpenSeller, onOpenItem, onOpenFamily
}) {
  const p = profile || {};
  const name = p.display_name || displayName || 'TALKZY User';
  const avatar = avatarUri || p.avatar_url || '';
  const signature = p.bio || personalSignature || 'Add your personal signature';
  const count = value => (Number(value || 0)).toLocaleString('en-IN');
  const services = [
    ['♡', 'CP', '#F2EAFF'], ['🎁', 'Gift received', '#FFF0DF'],
    ['♧', 'Invite friends', '#E8F7EE'], ['🛍️', 'Props store', '#E2FAF4'],
    ['🛡️', 'Special ID', '#E5F5FF'], ['🎖️', 'Title', '#FFEAF5'],
    ['⭐', 'Achievement', '#FFF3D9'], ['👑', 'Influence', '#F1EDFF'],
    ['🏆', 'Game Level', '#FFE9E2'], ['💚', 'Level', '#E4FFF0'],
    ['🎭', 'Mystery', '#F4E9FF'], ['⚙', 'Setting', '#EDF0F4']
  ];
  const more = [
    ['♡', 'CP'], ['🎁', 'Gift received'], ['♧', 'Invite friends'],
    ['🛍️', 'Props store'], ['🛡️', 'Special ID'], ['🎖️', 'Title'],
    ['⭐', 'Achievement'], ['👑', 'Influence'], ['🏆', 'Game Level'],
    ['💚', 'Level'], ['🎭', 'Mystery'], ['?', 'Help and feedback'],
    ['▤', 'Ticket Center'], ['⚙', 'Setting']
  ];
  const openItem = label => {
    if (label === 'Personal Data') onOpenItem?.('Personal Data');
    else if (label === 'Setting') onOpenSettings?.();
    else onOpenItem?.(label);
  };
  const SectionTitle = ({ children }) => (
    <Text style={{fontSize:16,fontWeight:'900',marginHorizontal:17,marginTop:17,marginBottom:10,color:'#25282D'}}>{children}</Text>
  );
  const Row = ({ icon, label, onPress, description }) => (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75}
      style={{minHeight:52,paddingHorizontal:16,flexDirection:'row',alignItems:'center',borderBottomWidth:1,borderBottomColor:'#F1F2F4',backgroundColor:'#FFFFFF'}}>
      <Text style={{fontSize:17,width:34,color:'#34363A'}}>{icon}</Text>
      <Text style={{flex:1,fontSize:14,fontWeight:'700',color:'#34363A'}}>{label}</Text>
      {!!description && <Text style={{fontSize:11,color:'#999999',marginRight:7}}>{description}</Text>}
      <Text style={{fontSize:22,color:'#B99A54'}}>›</Text>
    </TouchableOpacity>
  );
  return (
    <ScrollView style={{flex:1,backgroundColor:'#F4F5FA'}} contentContainerStyle={{paddingBottom:28}} showsVerticalScrollIndicator={false}>
      <View style={{padding:18,paddingBottom:16,backgroundColor:'#EAFBF5'}}>
        <View style={{flexDirection:'row',alignItems:'center'}}>
          <TouchableOpacity onPress={onOpenProfile} activeOpacity={0.8}>
            {avatar ? <Image source={{uri:avatar}} style={{width:66,height:66,borderRadius:33,borderWidth:2,borderColor:'#31C9AA',backgroundColor:'#DCEFED'}} />
              : <View style={{width:66,height:66,borderRadius:33,borderWidth:2,borderColor:'#31C9AA',backgroundColor:'#DCEFED',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:30}}>👤</Text></View>}
          </TouchableOpacity>
          <TouchableOpacity onPress={onOpenProfile} activeOpacity={0.8} style={{flex:1,minWidth:0,marginLeft:12}}>
            <Text numberOfLines={1} style={{fontSize:19,fontWeight:'900',color:'#17191D'}}>{name}</Text>
            <Text style={{fontSize:12,color:'#737A80',marginTop:5}}>TALKZY ID: {p.talkzy_id || 'Not assigned'}</Text>
            <Text style={{fontSize:11,color:'#A77C24',marginTop:5}}>🏅 {count(p.medal_count)} medals</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onOpenSettings} style={{width:40,height:40,borderRadius:14,backgroundColor:'#FFFFFF',alignItems:'center',justifyContent:'center'}}>
            <Text style={{fontSize:21,color:'#B18A36'}}>⚙</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity onPress={()=>openItem('Personal Data')} style={{marginLeft:78,marginTop:12}}>
          <Text numberOfLines={1} style={{fontSize:12,color:'#737E7A'}}>✎ {signature}</Text>
        </TouchableOpacity>
      </View>
      <View style={{backgroundColor:'#FFFFFF',paddingVertical:17,flexDirection:'row',marginBottom:13}}>
        {[['visitor_count','Visitors','Visitor'],['fans_count','Fans','Fans'],['follow_count','Following','Follow']].map(([key,label,route])=>(
          <TouchableOpacity key={key} onPress={()=>openItem(route)} style={{flex:1,alignItems:'center'}}>
            <Text style={{fontSize:21,fontWeight:'900',color:'#24272B'}}>{count(p[key])}</Text>
            <Text style={{fontSize:12,color:'#92999D',marginTop:5}}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={{marginHorizontal:14,marginBottom:13,borderRadius:17,backgroundColor:'#FFFFFF',padding:17}}>
        <TouchableOpacity onPress={onOpenWallet} style={{flexDirection:'row',alignItems:'center',paddingBottom:15}}>
          <Text style={{flex:1,fontSize:17,fontWeight:'800',color:'#25282D'}}>Wallet</Text>
          <Text style={{fontSize:10,color:'#9C6A17',backgroundColor:'#FFF2CE',paddingHorizontal:9,paddingVertical:6,borderRadius:12}}>🎁 First Buy Offer</Text>
          <Text style={{fontSize:22,color:'#B99A54',marginLeft:7}}>›</Text>
        </TouchableOpacity>
      </View>
      <SectionTitle>VIP & SVIP</SectionTitle>
      <View style={{marginHorizontal:14,marginBottom:13,borderRadius:17,backgroundColor:'#FFFFFF',padding:17,flexDirection:'row',gap:11}}>
        <TouchableOpacity onPress={onOpenVip} style={{flex:1,height:68,borderRadius:13,backgroundColor:'#FFF0BD',paddingHorizontal:15,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <Text style={{fontSize:17,fontWeight:'900',color:'#79501D'}}>VIP</Text><Text style={{fontSize:23}}>👑</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={onOpenSvip} style={{flex:1,height:68,borderRadius:13,backgroundColor:'#F9D7C5',paddingHorizontal:15,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
          <Text style={{fontSize:17,fontWeight:'900',color:'#79501D'}}>SVIP</Text><Text style={{fontSize:23}}>🏆</Text>
        </TouchableOpacity>
      </View>
      {isCoinSeller && <TouchableOpacity onPress={onOpenSeller} style={{marginHorizontal:14,marginBottom:13,padding:17,borderRadius:14,backgroundColor:'#FFFFFF',flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={{fontSize:14,fontWeight:'800',color:'#30343A'}}>🪙  Coin Seller Panel</Text><Text style={{fontSize:22,color:'#B99A54'}}>›</Text></TouchableOpacity>}
      <SectionTitle>My services</SectionTitle>
      <View style={{marginHorizontal:14,marginBottom:13,borderRadius:17,backgroundColor:'#FFFFFF',paddingVertical:15,paddingHorizontal:8,flexDirection:'row',flexWrap:'wrap'}}>
        {services.map(([icon,label,color])=>(
          <TouchableOpacity key={label} onPress={()=>openItem(label)} activeOpacity={0.75} style={{width:'25%',minHeight:83,alignItems:'center',justifyContent:'flex-start',paddingHorizontal:1,paddingTop:3}}>
            <View style={{width:49,height:49,borderRadius:16,backgroundColor:color,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:24}}>{icon}</Text></View>
            <Text style={{fontSize:10,fontWeight:'700',color:'#34383D',marginTop:7,textAlign:'center',lineHeight:13}}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <SectionTitle>More</SectionTitle>
      <View style={{marginHorizontal:14,marginBottom:13,borderRadius:16,backgroundColor:'#FFFFFF',overflow:'hidden'}}>
        {more.map(([icon,label])=><Row key={label} icon={icon} label={label} onPress={()=>openItem(label)} />)}
      </View>
      <View style={{marginHorizontal:14,marginBottom:13,borderRadius:15,backgroundColor:'#FFFFFF',overflow:'hidden'}}>
        <Row icon="♧" label="Family" description="Explore and manage family" onPress={onOpenFamily} />
      </View>
      {isFounder && <><SectionTitle>Founder tools</SectionTitle><View style={{marginHorizontal:14,marginBottom:18,borderRadius:15,backgroundColor:'#FFFFFF',overflow:'hidden'}}><Row icon="👑" label="Founder Control Center" onPress={()=>openItem('Founder Control Center')} /></View></>}
    </ScrollView>
  );
}
