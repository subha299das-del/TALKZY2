import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, ScrollView, StatusBar, Dimensions, Image } from 'react-native';
import HtmlCssIcon from './HtmlCssIcon';
import { DynamicAssetImage } from './DynamicAssets';

const LEVELS = [
  { level: 0, name: 'Room Level 0', color: '#777777', glow: '#D0D0D0', mark: '0' },
  { level: 1, name: 'Bronze Room', color: '#B96818', glow: '#FFD36B', mark: 'Ⅰ' },
  { level: 2, name: 'Silver Room', color: '#176BBE', glow: '#B8E8FF', mark: 'Ⅱ' },
  { level: 3, name: 'Gold Room', color: '#A66A0B', glow: '#FFE08A', mark: 'Ⅲ' },
  { level: 4, name: 'Diamond Room', color: '#2446C7', glow: '#D6E9FF', mark: 'Ⅳ' },
  { level: 5, name: 'Honor Room', color: '#7515B9', glow: '#E8B6FF', mark: 'Ⅴ' },
  { level: 6, name: 'Legend Room', color: '#B71F24', glow: '#FFE49A', mark: 'Ⅵ' }
];

const LEVEL_THRESHOLDS = [0, 1266945, 14766945, 44766945, 299766945, 1199766945, 2999766945];
const BENEFITS = [
  ['🏅', 'Room medal', 1],
  ['🎖️', 'Level tags', 1],
  ['🌟', 'Theme reward at every level-up', 1],
  ['👕', null, 2],
  ['💌', null, 4],
  ['🏆', null, 5]
];

const fmt = value => Number(value || 0).toLocaleString('en-IN');

const CREST_PALETTES = {
  1: { dark: '#6C2C08', mid: '#D77A18', light: '#FFF0A0', gem: '#F2A51A', core: '#9B3E08' },
  2: { dark: '#17416C', mid: '#E7F4FF', light: '#FFFFFF', gem: '#19B9FF', core: '#0875C8' },
  3: { dark: '#4E3607', mid: '#D7A52C', light: '#FFF4B0', gem: '#43D36E', core: '#16843C' },
  4: { dark: '#122B83', mid: '#F2D47A', light: '#FFFFFF', gem: '#2677FF', core: '#164BD5' },
  5: { dark: '#4A087D', mid: '#D9A4FF', light: '#FFF1FF', gem: '#B342FF', core: '#8614C9' },
  6: { dark: '#75120F', mid: '#FFD86C', light: '#FFFFFF', gem: '#F12632', core: '#C82020' }
};

const ROOM_LEVEL_BADGES = {
  0: require('./assets/lv 0.png'),
  1: require('./assets/room-level-1-bronze.png'),
  2: require('./assets/room-level-2-silver.png'),
  3: require('./assets/room-level-3-green.png'),
  4: require('./assets/room-level-4-blue.png'),
  5: require('./assets/room-level-5-purple.png'),
  6: require('./assets/room-level-6-red.png')
};

function RoomLevelCrest({ level }) {
  const safeLevel = Math.max(0, Math.min(6, Number(level ?? 0) || 0));
  const badge = ROOM_LEVEL_BADGES[safeLevel];
  return (
    <View style={{ width: 116, height: 116 }} accessibilityLabel={`Room Level ${safeLevel} badge`} accessible>
      <DynamicAssetImage assetKey={"room.badge.level" + safeLevel} fallback={badge} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
    </View>
  );
}


export default function RoomLevelPanel({ visible, room, api, onRoomUpdated, onClose }) {
  const [liveRoom, setLiveRoom] = useState(room || {});
  const [selectedLevel, setSelectedLevel] = useState(0);
  useEffect(() => {
    const level = Math.max(0, Math.min(6, Number(room?.room_level ?? room?.level ?? 0) || 0));
    setLiveRoom(room || {});
    setSelectedLevel(level);
  }, [room?.id, room?.room_level, room?.level]);
  useEffect(() => {
    if (!visible || !room?.id || typeof api !== 'function') return undefined;
    let active = true;
    const load = async () => {
      try {
        const response = await api('/api/rooms/' + encodeURIComponent(room.id) + '/level', { method: 'GET' });
        const data = response?.room || response;
        if (data && active) {
          setLiveRoom(previous => ({ ...previous, ...data }));
          if (typeof onRoomUpdated === 'function') onRoomUpdated(data);
        }
      } catch (error) { console.log('Room level load:', error.message); }
    };
    load();
    const refresh = setInterval(load, 15000);
    return () => { active = false; clearInterval(refresh); };
  }, [visible, room?.id, api]);
  const currentLevel = Math.max(0, Math.min(6, Number(liveRoom?.room_level ?? liveRoom?.level ?? 0) || 0));
  const active = LEVELS[selectedLevel] || LEVELS[0];
  const required = LEVEL_THRESHOLDS[selectedLevel] || (selectedLevel === 0 ? LEVEL_THRESHOLDS[1] : 0);
  const roomExp = Math.max(0, Number(liveRoom?.room_exp || 0));
  const progress = required > 0 ? Math.max(0, Math.min(1, roomExp / required)) : 0;
  const { width, height } = Dimensions.get('window');

  const move = delta => setSelectedLevel(value => Math.max(0, Math.min(6, value + delta)));

  const benefits = [
    { icon: '🏅', label: 'Room medal', unlock: 1 },
    { icon: '🎖️', label: 'Level tags', unlock: 1 },
    { icon: '🌟', label: 'Theme reward at every level-up', unlock: 1 },
    { icon: '👕', label: 'Prop rewards', unlock: 2 },
    { icon: '💌', label: 'Room message effects', unlock: 4 },
    { icon: '🏆', label: 'Honor rewards', unlock: 5 }
  ];
  const pct = Math.round(progress * 100);
  const [showRules, setShowRules] = useState(false);
  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <StatusBar barStyle="light-content" backgroundColor="#080609" />
      <View style={{flex:1,justifyContent:'flex-end',backgroundColor:'rgba(0,0,0,0.62)'}}>
        <View style={{height:'84%',maxHeight:820,backgroundColor:'#090D18',borderTopLeftRadius:26,borderTopRightRadius:26,borderWidth:1,borderColor:'#5945A4',overflow:'hidden'}}>
          <View style={{height:60,flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:16,backgroundColor:'#141B2B',borderBottomWidth:1,borderBottomColor:'#30285A'}}>
            <TouchableOpacity onPress={onClose} style={{width:42,height:42,justifyContent:'center'}}><Text style={{color:'#fff',fontSize:28}}>‹</Text></TouchableOpacity>
            <Text style={{color:'#fff',fontSize:18,fontWeight:'900',letterSpacing:1}}>ROOM LEVEL</Text>
            <TouchableOpacity onPress={()=>setShowRules(v=>!v)} style={{width:42,height:42,borderRadius:21,backgroundColor:'#272044',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#D8CEFF',fontSize:17,fontWeight:'900'}}>?</Text></TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{paddingBottom:30}} showsVerticalScrollIndicator={false}>
            <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',paddingHorizontal:24,paddingTop:17}}>
              <TouchableOpacity disabled={selectedLevel<=0} onPress={()=>move(-1)} style={{alignItems:'center',minWidth:64,opacity:selectedLevel<=0?0.25:1}}><Text style={{color:'#C6B89E',fontSize:12,fontWeight:'800'}}>{selectedLevel>0?'Lv.'+(selectedLevel-1):' '}</Text><View style={{width:12,height:12,borderRadius:6,backgroundColor:'#7C5CFC',marginTop:7}}/></TouchableOpacity>
              <View style={{height:2,flex:1,backgroundColor:'#8E7B5B'}}/>
              <View style={{width:18,height:18,borderRadius:9,backgroundColor:'#fff',borderWidth:3,borderColor:'#7C5CFC',marginHorizontal:-1}}/>
              <View style={{height:2,flex:1,backgroundColor:'#8E7B5B'}}/>
              <TouchableOpacity disabled={selectedLevel>=6} onPress={()=>move(1)} style={{alignItems:'center',minWidth:64,opacity:selectedLevel>=6?0.25:1}}><Text style={{color:'#C6B89E',fontSize:12,fontWeight:'800'}}>{selectedLevel<6?'Lv.'+(selectedLevel+1):' '}</Text><View style={{width:12,height:12,borderRadius:6,backgroundColor:'#BFA36C',marginTop:7}}/></TouchableOpacity>
            </View>
            <View style={{alignItems:'center',paddingTop:2,paddingBottom:15}}>
              <RoomLevelCrest level={selectedLevel}/>
              <Text style={{color:active.glow,fontSize:23,fontWeight:'900',letterSpacing:2,marginTop:6}}>LV.{selectedLevel}</Text>
              <Text style={{color:'#F5F6FC',fontSize:16,fontWeight:'900',marginTop:4}}>{active.name}</Text>
            </View>
            <View style={{marginHorizontal:16,padding:16,borderRadius:18,borderWidth:1,borderColor:'#51448C',backgroundColor:'#141B2B'}}>
              <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
                <View style={{flex:1}}><Text style={{color:'#AFA8D5',fontSize:10,fontWeight:'900',letterSpacing:1.1}}>ROOM EXPERIENCE</Text><Text style={{color:'#fff',fontSize:22,fontWeight:'900',marginTop:4}}>{fmt(roomExp)} <Text style={{fontSize:12,color:'#A995FF'}}>EXP</Text></Text></View>
                <Text style={{color:'#D8CEFF',fontSize:10,fontWeight:'900',backgroundColor:'#272044',borderColor:'#6553B2',borderWidth:1,borderRadius:11,padding:9}}>LV.{currentLevel} CURRENT</Text>
              </View>
              <View style={{height:10,borderRadius:8,backgroundColor:'#292D42',overflow:'hidden'}}><View style={{height:10,width:pct+'%',backgroundColor:'#8B73FF',borderRadius:8}}/></View>
              <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:9}}><Text style={{color:'#AAA6C4',fontSize:10}}>{pct}% progress</Text><Text style={{color:'#E8DFFF',fontSize:10,fontWeight:'800'}}>{fmt(required)} EXP target</Text></View>
            </View>
            <View style={{margin:16,marginTop:18,padding:14,borderRadius:20,borderWidth:1,borderColor:'#51448C',backgroundColor:'#141B2B'}}>
              <Text style={{alignSelf:'center',color:'#D8CEFF',fontSize:16,fontWeight:'900',backgroundColor:'#272044',paddingHorizontal:22,paddingVertical:8,borderRadius:14,overflow:'hidden',marginTop:-14,marginBottom:16}}>Level Benefits</Text>
              <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between'}}>
                {benefits.map(item=><View key={item.label} style={{width:'32%',minHeight:112,alignItems:'center',paddingHorizontal:3,opacity:selectedLevel>=item.unlock?1:0.4,marginBottom:10}}>
                  <View style={{width:60,height:60,borderRadius:15,borderWidth:1,borderColor:selectedLevel>=item.unlock?'#8B73FF':'#41445A',backgroundColor:'#272044',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:29}}>{item.icon}</Text></View>
                  <Text style={{color:'#E6E3F5',fontSize:10,fontWeight:'800',textAlign:'center',marginTop:7}}>{item.label}</Text>
                  <Text style={{color:'#A7A1BC',fontSize:9,marginTop:3}}>Unlocks at Level {item.unlock}</Text>
                </View>)}
              </View>
            </View>
            {showRules&&<View style={{marginHorizontal:16,marginBottom:16,padding:16,borderRadius:16,backgroundColor:'#F8F8FC'}}>
              <Text style={{color:'#171923',fontSize:17,fontWeight:'900',marginBottom:10}}>Room level description</Text>
              <Text style={{color:'#252525',fontSize:13,fontWeight:'800',marginTop:8}}>1. Room Level</Text>
              <Text style={{color:'#454545',fontSize:12,lineHeight:19,marginTop:4}}>The room level is divided into 6 levels. The room level is determined by the room level EXP within 30 days of validity. 1 EXP will be obtained for every 10 coins given in the room. Less than 10 coins will not be counted.</Text>
              <Text style={{color:'#252525',fontSize:13,fontWeight:'800',marginTop:12}}>2. Level Validity</Text>
              <Text style={{color:'#454545',fontSize:12,lineHeight:19,marginTop:4}}>Each level is valid for 30 days. Within 30 days, if your room level EXP meets higher level requirements, the room level will be upgraded immediately and the new level will be valid for 30 days. The room EXP will be reset to 0. If the EXP does not meet the required conditions to retain the level, it will be reduced to Level 1.</Text>
              <Text style={{color:'#252525',fontSize:13,fontWeight:'800',marginTop:12}}>3. Room Level EXP</Text>
              <Text style={{color:'#454545',fontSize:12,lineHeight:19,marginTop:4}}>All gift-giving activity in the room is counted. 1 EXP is obtained for every 10 coins given in the room. Gifts sent by the room owner, admins, members and visitors all contribute to the same room total.</Text>
            </View>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
