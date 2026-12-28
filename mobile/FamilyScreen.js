import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Image, ActivityIndicator, Alert, RefreshControl } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Defs, ClipPath, Polygon, Image as SvgImage, LinearGradient, Stop, Path, Circle } from 'react-native-svg';
import { appwriteUploadMedia } from './appwrite';
import FamilySpaceBanner from './FamilySpaceBanner';
import HtmlFamilyHomeScreen from './HtmlFamilyHomeScreen';
import HtmlFamilyRankScreen from './HtmlFamilyRankScreen';
import HtmlFamilyLevelPanel from './HtmlFamilyLevelPanel';
import HtmlFamilyMembersList from './HtmlFamilyMembersList';
import HtmlFamilyActivityScreen from './HtmlFamilyActivityScreen';
import HtmlFamilyPublicDetail from './HtmlFamilyPublicDetail';
import HtmlFamilyCreateScreen from './HtmlFamilyCreateScreen';
import HtmlFamilySettingsScreen from './HtmlFamilySettingsScreen';

const FAMILY_ART = {
  Bronze: { flag: require('./bronze flag.png') },
  Silver: { flag: require('./silver flag.png') },
  Amethyst: { flag: require('./amethyst flag.png') },
  Gold: { flag: require('./gold flag.png') },
  Obsidian: { flag: require('./obsidian flag.png') }
};
const FAMILY_LEVEL_ORDER = ['Bronze', 'Silver', 'Amethyst', 'Gold', 'Obsidian'];
const PURPLE = '#7955D9';
const soft = { backgroundColor: '#F7F5FC', borderRadius: 14, padding: 14, marginBottom: 12 };

const FAMILY_TAG_PALETTES = {
  Bronze: { c1:'#087b43', c2:'#03452b', c3:'#0c9650', text:'#f1ffe9', glow:'rgba(174,255,190,.6)' },
  Silver: { c1:'#2588e8', c2:'#14549e', c3:'#63b9ff', text:'#eaf5ff', glow:'#79c8ff' },
  Amethyst: { c1:'#a34be4', c2:'#512080', c3:'#d58aff', text:'#fff0ff', glow:'#d58aff' },
  Gold: { c1:'#e5ad27', c2:'#91600a', c3:'#ffd966', text:'#fff8d9', glow:'#ffd966' },
  Obsidian: { c1:'#f07822', c2:'#9b3909', c3:'#ffb45d', text:'#fff0df', glow:'#ffad60' }
};
const FAMILY_ROMAN = { I:'Ⅰ', II:'Ⅱ', III:'Ⅲ', IV:'Ⅳ', V:'Ⅴ' };

let familyTagInstanceCounter = 0;

function FamilyTierTag({ level='Bronze I', label='FAMILY NAME', width=116, height=28 }) {
  const [instanceId] = useState(() => 'familyTag' + (++familyTagInstanceCounter));
  const match = String(level || 'Bronze I').trim().match(/^(Bronze|Silver|Amethyst|Gold|Obsidian)\\s+(I{1,3}|IV|V)$/i);
  const tier = match ? Object.keys(FAMILY_TAG_PALETTES).find(k=>k.toLowerCase()===match[1].toLowerCase()) : 'Bronze';
  const romanKey = match ? match[2].toUpperCase() : 'I';
  const palette = FAMILY_TAG_PALETTES[tier];
  const id = instanceId + tier.toLowerCase() + romanKey.toLowerCase();
  return (
    <View style={{width,height,position:'relative'}}>
      <Svg viewBox="0 0 1000 194" width="100%" height="100%">
        <Defs>
          <LinearGradient id={'familyGold'+id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff4bd"/>
            <Stop offset=".2" stopColor="#d6b34c"/>
            <Stop offset=".5" stopColor="#72501b"/>
            <Stop offset=".75" stopColor="#f2d477"/>
            <Stop offset="1" stopColor="#594017"/>
          </LinearGradient>
          <LinearGradient id={'familyTier'+id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={palette.c1}/>
            <Stop offset=".45" stopColor={palette.c2}/>
            <Stop offset="1" stopColor={palette.c3}/>
          </LinearGradient>
          <LinearGradient id={'familyInner'+id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff0ae"/>
            <Stop offset=".5" stopColor="#b88b32"/>
            <Stop offset="1" stopColor="#ffe6a0"/>
          </LinearGradient>
          <LinearGradient id={'familyBadge'+id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#fff9d9"/>
            <Stop offset=".25" stopColor="#e8c96e"/>
            <Stop offset=".65" stopColor="#a87522"/>
            <Stop offset="1" stopColor="#68420f"/>
          </LinearGradient>
        </Defs>
        <Path d="M78 13 H922 L981 97 922 181 H78 L19 97 Z" fill={'url(#familyGold'+id+')'} stroke="#fff0b0" strokeWidth="5"/>
        <Path d="M91 24 H909 L963 97 909 170 H91 L37 97 Z" fill={palette.c2} stroke={palette.c3} strokeWidth="5"/>
        <Path d="M105 34 H895 L948 97 895 160 H105 L52 97 Z" fill={'url(#familyTier'+id+')'} stroke={'url(#familyInner'+id+')'} strokeWidth="8"/>
        <Path d="M120 45 H880 L927 97 880 149 H120 L73 97 Z" fill="none" stroke="#e7d18a" strokeOpacity=".85" strokeWidth="2"/>
        <Path d="M96 97 L76 78 V116 Z" fill="#ffe9a3" stroke="#73501b" strokeWidth="3"/>
        <Path d="M904 97 L924 78 V116 Z" fill="#ffe9a3" stroke="#73501b" strokeWidth="3"/>
        <Path d="M50 97 L63 84 L76 97 L63 110 Z" fill="#f8e8b0" stroke="#806020" strokeWidth="3"/>
        <Path d="M950 97 L937 84 L924 97 L937 110 Z" fill="#f8e8b0" stroke="#806020" strokeWidth="3"/>
        <Circle cx="63" cy="97" r="5" fill={palette.c3} stroke="#ffe7a0" strokeWidth="2"/>
        <Circle cx="937" cy="97" r="5" fill={palette.c3} stroke="#ffe7a0" strokeWidth="2"/>
        <Path d="M132 56 H170 M132 56 L122 66 M868 56 H830 M868 56 L878 66 M132 138 H170 M132 138 L122 128 M868 138 H830 M868 138 L878 128" fill="none" stroke="#f8e3a1" strokeWidth="3" strokeLinecap="round"/>
        <Circle cx="155" cy="56" r="3" fill="#ffe8a0"/>
        <Circle cx="845" cy="56" r="3" fill="#ffe8a0"/>
        <Circle cx="155" cy="138" r="3" fill="#ffe8a0"/>
        <Circle cx="845" cy="138" r="3" fill="#ffe8a0"/>
        <Circle cx="130" cy="97" r="54" fill={'url(#familyBadge'+id+')'} stroke="#fff0b0" strokeWidth="7"/>
        <Circle cx="130" cy="97" r="47" fill="none" stroke="#fff2bc" strokeWidth="3"/>
      </Svg>
      <Text numberOfLines={1} adjustsFontSizeToFit
        style={{position:'absolute',left:'7.5%',top:'50%',width:'11%',height:'55%',textAlign:'center',textAlignVertical:'center',includeFontPadding:false,transform:[{translateY:-height*.275}],color:'#064326',fontFamily:'Georgia',fontSize:Math.max(8,Math.min(29,height*.58)),fontWeight:'900',textShadowColor:'#fff3bd',textShadowRadius:1}}>
        {FAMILY_ROMAN[romanKey]}
      </Text>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55}
        style={{position:'absolute',left:'15%',right:'4%',top:0,bottom:0,textAlign:'center',textAlignVertical:'center',includeFontPadding:false,color:palette.text,fontSize:Math.max(7,Math.min(35,width*.15)),fontWeight:'900',letterSpacing:width>150?2:1,textShadowColor:palette.glow,textShadowRadius:4}}>
        {label}
      </Text>
    </View>
  );
}

function PrivilegeBadge({ type }) {
  const admin = type === 'admin';
  const id = 'privilege' + type;
  return (
    <View style={{width:90,height:90,borderRadius:25,borderWidth:3,borderColor:'#E7C96C',backgroundColor:'#087A43',alignItems:'center',justifyContent:'center',shadowColor:'#42D987',shadowOpacity:0.28,shadowRadius:9,elevation:5}}>
      <View style={{position:'absolute',top:6,left:6,right:6,bottom:6,borderRadius:18,borderWidth:1,borderColor:'#F3D987'}}/>
      <Svg width={64} height={64} viewBox="0 0 120 120">
        <Defs>
          <LinearGradient id={id+'Person'} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFFFFF"/>
            <Stop offset=".45" stopColor="#C9F5D6"/>
            <Stop offset="1" stopColor="#62C98B"/>
          </LinearGradient>
          <LinearGradient id={id+'Star'} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF4B8"/>
            <Stop offset=".55" stopColor="#E6B94F"/>
            <Stop offset="1" stopColor="#A66C18"/>
          </LinearGradient>
        </Defs>
        <Circle cx="60" cy="35" r="17" fill={'url(#'+id+'Person)'} stroke="#F4FFE9" strokeWidth="2"/>
        <Path d="M27 103 Q29 62 60 62 Q91 62 93 103 L93 109 H27Z" fill={'url(#'+id+'Person)'} stroke="#F4FFE9" strokeWidth="2"/>
        {admin && <Path d="M93 7 L99 19 L113 21 L103 31 L105 45 L93 38 L81 45 L83 31 L73 21 L87 19 Z" fill={'url(#'+id+'Star)'} stroke="#FFF1B0" strokeWidth="2"/>}
      </Svg>
    </View>
  );
}

function FamilyLevelEmblem({ tier, active }) {
  const colors = {
    Bronze: ['#087A43','#31D889','#FFE2A0'],
    Silver: ['#2368A0','#A8DFFF','#FFFFFF'],
    Amethyst: ['#7030A1','#E2AEFF','#F5DEFF'],
    Gold: ['#A36A16','#FFE18A','#FFF6CB'],
    Obsidian: ['#983E19','#FFAA70','#FFF0B0']
  }[tier] || ['#087A43','#31D889','#FFE2A0'];
  const [dark, light, trim] = colors;
  return (
    <View style={{width:active?54:48,height:active?54:48,borderRadius:active?16:14,alignItems:'center',justifyContent:'center',backgroundColor:active?dark:'#102318',borderWidth:active?2:1,borderColor:active?'#FFF0B0':'#B99A50',shadowColor:light,shadowOpacity:active?0.75:0.22,shadowRadius:active?12:5,elevation:active?7:3}}>
      <Svg width={active?43:38} height={active?43:38} viewBox="0 0 64 64">
        {tier === 'Bronze' ? <>
          <Path d="M32 5L53 14L50 39Q44 52 32 59Q20 52 14 39L11 14Z" fill={dark} stroke={trim} strokeWidth="3"/>
          <Path d="M32 13L45 19L43 37Q39 45 32 50Q25 45 21 37L19 19Z" fill={light} stroke="#D5FFDF" strokeWidth="1.5"/>
          <Path d="M32 21L35 29L43 30L37 36L39 44L32 40L25 44L27 36L21 30L29 29Z" fill={trim} stroke="#B9852D"/>
        </> : tier === 'Silver' ? <>
          <Path d="M9 47L5 16L20 29L32 7L44 29L59 16L55 47Z" fill={light} stroke={trim} strokeWidth="2.5"/>
          <Path d="M9 47H55V54H9Z" fill="#C9E9FF" stroke="#FFFFFF" strokeWidth="1.5"/>
          <Circle cx="5" cy="14" r="4" fill="#FFFFFF"/><Circle cx="32" cy="6" r="4" fill="#FFFFFF"/><Circle cx="59" cy="14" r="4" fill="#FFFFFF"/>
          <Path d="M18 37H46" stroke="#FFFFFF" strokeWidth="2"/>
        </> : tier === 'Amethyst' ? <>
          <Path d="M18 7H46L59 24L32 59L5 24Z" fill={dark} stroke={trim} strokeWidth="2.5"/>
          <Path d="M18 7L32 24L5 24Z" fill="#E4B4FF"/><Path d="M46 7L32 24L59 24Z" fill="#B967ED"/>
          <Path d="M18 7H46L32 24Z" fill="#F5DEFF"/><Path d="M5 24H59L32 59Z" fill="#7624B5"/>
          <Path d="M32 24V59M18 7L32 24L46 7" fill="none" stroke={trim} strokeWidth="1.5"/>
        </> : tier === 'Gold' ? <>
          <Path d="M7 45L5 15L20 29L32 7L44 29L59 15L57 45Z" fill="#E5A928" stroke="#FFF0A5" strokeWidth="2.5"/>
          <Path d="M10 46H54V54H10Z" fill="#FFDA65" stroke="#FFF2B5" strokeWidth="1.5"/>
          <Path d="M14 39H50" stroke="#FFF5C7" strokeWidth="2"/>
          <Circle cx="5" cy="13" r="4" fill="#FFF3B0"/><Circle cx="32" cy="6" r="4" fill="#FFF3B0"/><Circle cx="59" cy="13" r="4" fill="#FFF3B0"/>
          <Path d="M32 19L35 27L43 28L37 34L39 42L32 38L25 42L27 34L21 28L29 27Z" fill="#FFF6CB"/>
        </> : <>
          <Path d="M32 59C4 45 15 26 28 5C27 22 43 19 39 31C48 23 52 17 51 12C67 36 51 54 32 59Z" fill="#A94217" stroke="#FFC08A" strokeWidth="2"/>
          <Path d="M32 52C18 42 26 30 34 19C33 31 44 31 40 41C47 35 47 30 46 27C57 43 45 52 32 52Z" fill="#FFB04C"/>
          <Path d="M32 47C26 40 34 33 36 28C39 38 44 41 32 47Z" fill="#FFF0B0"/>
          <Path d="M17 49L10 57M47 49L54 57" stroke="#FFCA8C" strokeWidth="2.5" strokeLinecap="round"/>
        </>}
      </Svg>
    </View>
  );
}

const getFamilyLevelName = (family, fallback='Bronze I') =>
  family?.current_level || family?.level_name || family?.level || fallback;

export default function FamilyScreen({ onClose, api, profile, onOpenRoom, countries = [] }) {
  const [data,setData]=useState({families:[],my_family:null,permission:'none',permission_request:null,management:false});
  const [loading,setLoading]=useState(true),[refreshing,setRefreshing]=useState(false),[busy,setBusy]=useState(false);
  const [creating,setCreating]=useState(false),[name,setName]=useState(''),[tag,setTag]=useState(''),[announcement,setAnnouncement]=useState(''),[dp,setDp]=useState(null),[search,setSearch]=useState('');
  const [members,setMembers]=useState([]),[familyRooms,setFamilyRooms]=useState([]),[familyProgress,setFamilyProgress]=useState({total_gold_coins:0}),[richRank,setRichRank]=useState({top_three:[],members:[],total_recharged_coins:0});const [giftRanks,setGiftRanks]=useState({honor:{top_three:[],members:[]},charm:{top_three:[],members:[]}});
  const [familyPage,setFamilyPage]=useState('home'),[publicFamily,setPublicFamily]=useState(null),[joinRequests,setJoinRequests]=useState([]);
  const [memberTab,setMemberTab]=useState('members'),[exitHistory,setExitHistory]=useState([]);
  const [selectedLevel,setSelectedLevel]=useState('Bronze I'),[selectedRank,setSelectedRank]=useState('Rich');
  const [settingsOpen,setSettingsOpen]=useState(false),[settingsName,setSettingsName]=useState(''),[settingsTag,setSettingsTag]=useState(''),[settingsAnnouncement,setSettingsAnnouncement]=useState(''),[settingsDp,setSettingsDp]=useState(null);
  const familyLevelName = FAMILY_LEVEL_ORDER.find(level=>String(familyProgress.current_level||familyProgress.level||data.my_family?.level||'Bronze I').toLowerCase().startsWith(level.toLowerCase())) || 'Bronze';
  const familyCurrentLevel = familyProgress.current_level || getFamilyLevelName(data.my_family, familyLevelName + ' I');
  const familyCurrentConfig = (familyProgress.levels || []).find(item=>item.level_name===familyCurrentLevel);
  const familyCurrentOrder = Number(familyCurrentConfig?.level_order || 1);
  const familyPreviousConfig = (familyProgress.levels || []).find(item=>Number(item.level_order)===familyCurrentOrder-1);
  const familyTotalExp = Number(familyProgress.total_gold_coins || 0);
  const familyPreviousTarget = Number(familyPreviousConfig?.required_total_gold || 0);
  const familyNextTarget = familyCurrentConfig?.required_total_gold == null ? null : Number(familyCurrentConfig.required_total_gold);
  const familyExpGained = Math.max(0, familyTotalExp-familyPreviousTarget);
  const familyExpNeeded = familyNextTarget == null ? null : Math.max(0, familyNextTarget-familyPreviousTarget);
  const familyExpProgress = familyExpNeeded > 0 ? Math.max(0,Math.min(1,familyExpGained/familyExpNeeded)) : 0;
  const load=useCallback(async()=>{try{const result=await api('/api/families');setData(result);if(result.my_family?.family_id){const [m,rooms,rich,honor,charm,progress,exits]=await Promise.all([api('/api/families/'+result.my_family.family_id+'/members'),api('/api/families/'+result.my_family.family_id+'/rooms').catch(()=>({rooms:[]})),api('/api/families/'+result.my_family.family_id+'/rich-rank').catch(()=>({top_three:[],members:[],total_recharged_coins:0})),api('/api/families/'+result.my_family.family_id+'/star-rank?category=honor').catch(()=>({top_three:[],members:[]})),api('/api/families/'+result.my_family.family_id+'/star-rank?category=charm').catch(()=>({top_three:[],members:[]})),api('/api/families/'+result.my_family.family_id+'/progress').catch(()=>({total_gold_coins:0})),api('/api/families/'+result.my_family.family_id+'/exit-list').catch(()=>({exits:[]}))]);setMembers(m.members||[]);setExitHistory(exits.exits||[]);setFamilyRooms(rooms.rooms||[]);setRichRank(rich);setGiftRanks({honor,charm});setFamilyProgress(progress);}else {setMembers([]);setExitHistory([]);setFamilyRooms([]);setFamilyProgress({total_gold_coins:0});setRichRank({top_three:[],members:[],total_recharged_coins:0});setGiftRanks({honor:{top_three:[],members:[]},charm:{top_three:[],members:[]}});}}catch(e){Alert.alert('Family',e.message||'Could not load families.');}finally{setLoading(false);setRefreshing(false);}},[api]);
  useEffect(()=>{load();},[load]);
  const openFamilyOptions=()=>{if(data.my_family?.role==='owner'){setSettingsName(data.my_family.name||'');setSettingsTag(data.my_family.tag||'');setSettingsAnnouncement(data.my_family.announcement||'');setSettingsDp(data.my_family.dp_url||null);setSettingsOpen(true);return;}Alert.alert('Family','Do you want to quit this family?',[{text:'Cancel',style:'cancel'},{text:'Quit Family',style:'destructive',onPress:leaveFamily}]);};
  const leaveFamily=async()=>{try{setBusy(true);await api('/api/families/'+data.my_family.family_id+'/leave',{method:'POST',body:JSON.stringify({})});Alert.alert('Family','You have left the family.');await load();}catch(e){Alert.alert('Family',e.message||'Could not leave this family.');}finally{setBusy(false);}};
  const chooseSettingsDp=async()=>{const p=await ImagePicker.requestMediaLibraryPermissionsAsync();if(!p.granted)return Alert.alert('Permission required','Allow photo access to select a family picture.');const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:.85});if(!r.canceled)setSettingsDp(r.assets[0].uri);};
  const saveSettings=async(values={})=>{const nextName=String(values.name??settingsName).trim(),nextTag=String(values.tag??settingsTag).trim(),nextAnnouncement=String(values.announcement??settingsAnnouncement).trim();if(!nextName||!nextTag)return Alert.alert('Details required','Enter the family name and family tag.');if(nextName.length>40||nextTag.replace(/^#/,'').length>12||nextAnnouncement.length>500)return Alert.alert('Too long','Family name: 40 characters, tag: 12 characters, announcement: 500 characters maximum.');try{setBusy(true);let image=settingsDp;if(image&&!image.startsWith('https://'))image=await appwriteUploadMedia(image,'family-'+data.my_family.family_id+'-'+Date.now()+'.jpg','image/jpeg',5*1024*1024);await api('/api/families/'+data.my_family.family_id,{method:'PUT',body:JSON.stringify({name:nextName,tag:nextTag.replace(/^#/,'').toUpperCase(),announcement:nextAnnouncement,dp_url:image||null})});setSettingsOpen(false);Alert.alert('Family updated','Your family details have been updated for all members.');await load();}catch(e){Alert.alert('Family',e.message||'Could not save family settings.');}finally{setBusy(false);}};
  const chooseDp=async()=>{const p=await ImagePicker.requestMediaLibraryPermissionsAsync();if(!p.granted)return Alert.alert('Permission required','Allow photo access to select a family picture.');const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:.85});if(!r.canceled)setDp(r.assets[0].uri);};
  const requestPermission=async()=>{try{setBusy(true);await api('/api/families/permission-request',{method:'POST',body:JSON.stringify({})});Alert.alert('Request sent','Official management has received your family creation permission request.');await load();}catch(e){Alert.alert('Family',e.message);}finally{setBusy(false);}};
  const join=async id=>{try{setBusy(true);await api('/api/families/'+id+'/join-requests',{method:'POST',body:JSON.stringify({})});Alert.alert('Appeal sent','Your joining appeal has been sent to the family owner and admins. You will receive a system notification after they review it.');await load();if(publicFamily?.family_id===id)setPublicFamily(v=>({...v,join_request_pending:true}));}catch(e){Alert.alert('Family',e.message);}finally{setBusy(false);}};
  const loadJoinRequests=async()=>{try{const r=await api('/api/families/'+data.my_family.family_id+'/join-requests');setJoinRequests(r.requests||[]);}catch(e){Alert.alert('Family',e.message||'Could not load joining appeals.');}};
  const reviewJoinRequest=async(id,approved)=>{try{setBusy(true);await api('/api/families/'+data.my_family.family_id+'/join-requests/'+id,{method:'PATCH',body:JSON.stringify({approved})});await loadJoinRequests();await load();}catch(e){Alert.alert('Family',e.message||'Could not review joining appeal.');}finally{setBusy(false);}};
  const upload=async()=>{if(!dp||dp.startsWith('https://'))return dp;return appwriteUploadMedia(dp,'family-'+Date.now()+'.jpg','image/jpeg',5*1024*1024);};
  const create=async()=>{if(!name.trim()||!tag.trim())return Alert.alert('Details required','Enter the family name and family tag.');if(name.trim().length>40||tag.trim().length>12)return Alert.alert('Too long','Family name is limited to 40 characters and tag to 12.');try{setBusy(true);const image=await upload();await api('/api/families',{method:'POST',body:JSON.stringify({name:name.trim(),tag:tag.trim().replace(/^#/,'').toUpperCase(),announcement:announcement.trim(),dp_url:image||null})});setCreating(false);setName('');setTag('');setAnnouncement('');setDp(null);Alert.alert('Family created','Your family is now available.');await load();}catch(e){Alert.alert('Family',e.message||'Could not create family.');}finally{setBusy(false);}};
  const approve=async(id,approved)=>{try{setBusy(true);await api('/api/owner/families/permissions/'+id,{method:'PATCH',body:JSON.stringify({approved})});await load();}catch(e){Alert.alert('Management',e.message);}finally{setBusy(false);}};
  const filtered=(data.families||[]).filter(f=>(f.name+' '+f.tag+' '+f.family_id).toLowerCase().includes(search.toLowerCase()));
  const btn=(label,onPress,disabled=false)=> <TouchableOpacity disabled={disabled||busy} onPress={onPress} style={{backgroundColor:disabled?'#C8C3D2':PURPLE,paddingHorizontal:16,paddingVertical:10,borderRadius:10,alignItems:'center'}}><Text style={{color:'#fff',fontWeight:'800'}}>{label}</Text></TouchableOpacity>;
  if(loading)return <View style={{flex:1,backgroundColor:'#fff',alignItems:'center',justifyContent:'center'}}><ActivityIndicator color={PURPLE}/><Text style={{color:'#777',marginTop:8}}>Loading families…</Text></View>;
  if (familyPage === 'rank') return <View style={{flex:1,backgroundColor:'#07150F'}}><View style={{height:52,flexDirection:'row',alignItems:'center',paddingHorizontal:14}}><TouchableOpacity onPress={()=>setFamilyPage('home')}><Text style={{fontSize:27,color:'#F4D88A'}}>‹</Text></TouchableOpacity></View><ScrollView><HtmlFamilyRankScreen selectedRank={selectedRank} richRank={richRank} giftRanks={giftRanks} onBack={()=>setFamilyPage('home')} onSelect={setSelectedRank} onRefresh={load} height={950}/></ScrollView></View>;
  if (familyPage === 'level') {
    const tierNames=FAMILY_LEVEL_ORDER.flatMap(group=>['I','II','III','IV','V'].map(roman=>group+' '+roman));
    const activeIndex=Math.max(0,tierNames.indexOf(selectedLevel));
    const group=FAMILY_LEVEL_ORDER.find(g=>selectedLevel.startsWith(g))||'Bronze';
    const selectedConfig=(familyProgress.levels||[]).find(item=>item.level_name===selectedLevel);
    const target=selectedConfig?.required_total_gold==null?null:Number(selectedConfig.required_total_gold);
    const previousConfig=(familyProgress.levels||[]).find(item=>Number(item.level_order)===activeIndex);
    const previousTarget=Number(previousConfig?.required_total_gold||0);
    const nextLevel=tierNames[activeIndex+1]||null;
    const progress=target&&target>previousTarget?Math.max(0,Math.min(1,(familyTotalExp-previousTarget)/(target-previousTarget))):target?Math.max(0,Math.min(1,familyTotalExp/target)):0;
    return <View style={{flex:1,backgroundColor:'#06100A'}}><View style={{height:52,flexDirection:'row',alignItems:'center',paddingHorizontal:14,backgroundColor:'#06100A'}}><TouchableOpacity onPress={()=>setFamilyPage('home')}><Text style={{fontSize:27,color:'#F4D88A'}}>‹</Text></TouchableOpacity><Text style={{flex:1,textAlign:'center',fontSize:18,fontWeight:'900',color:'#FFF4D1'}}>Family level</Text><TouchableOpacity onPress={load}><Text style={{fontSize:22,color:'#E6C77A'}}>⟳</Text></TouchableOpacity></View><ScrollView><HtmlFamilyLevelPanel variant="header" tier={group} selectedLevel={selectedLevel} familyName={data.my_family?.name||''} tierIcons={{}} onSelectLevel={setSelectedLevel}/><View style={{height:190,backgroundColor:'#06100A',alignItems:'center',justifyContent:'center'}}><FamilySpaceBanner tier={group} style={{width:'94%'}}><View style={{position:'absolute',top:7,left:0,right:0,alignItems:'center'}}><Text style={{fontSize:10,fontWeight:'900',letterSpacing:2,color:'#FFF0BD'}}>FAMILY SPACE</Text></View><View style={{position:'absolute',bottom:0,left:0,right:0,alignItems:'center'}}><FamilyTierTag level={selectedLevel} label={selectedLevel+' family'} width={170} height={34}/></View></FamilySpaceBanner></View><HtmlFamilyLevelPanel variant="footer" tier={group} selectedLevel={selectedLevel} familyName={data.my_family?.name||''} total={familyTotalExp} target={target} nextLevel={nextLevel} progress={progress} privileges={selectedConfig?.privileges||{}} onInfo={()=>Alert.alert('Family EXP','Eligible Gold gifts from family Owners, Admins and Members in any TALKZY room contribute their full Gold value to family EXP. Visitor gifts do not count.')}/></ScrollView></View>;
  }
  if (familyPage === 'members') return <View style={{flex:1,backgroundColor:'#fff'}}><View style={{height:54,flexDirection:'row',alignItems:'center',paddingHorizontal:16,borderBottomWidth:1,borderColor:'#eee'}}><TouchableOpacity onPress={()=>setFamilyPage('home')}><Text style={{fontSize:27,color:'#222'}}>‹</Text></TouchableOpacity><Text style={{fontSize:18,fontWeight:'900',marginLeft:12,color:'#242424'}}>Family Members</Text></View><View style={{flexDirection:'row',padding:10,gap:8}}>{['members','applications','exits'].map(v=><TouchableOpacity key={v} onPress={()=>{setMemberTab(v);if(v==='applications')loadJoinRequests();}} style={{flex:1,padding:10,borderRadius:12,backgroundColor:memberTab===v?'#7955D9':'#F2F3F8'}}><Text style={{textAlign:'center',fontSize:11,fontWeight:'900',color:memberTab===v?'#fff':'#555'}}>{v==='members'?'Members':v==='applications'?'Applications':'Exit list'}</Text></TouchableOpacity>)}</View><ScrollView>{memberTab==='members'?<HtmlFamilyMembersList members={members.filter(m=>String(m.talkzy_id||'').includes(search)||String(m.display_name||'').toLowerCase().includes(search.toLowerCase()))} canManageAll={data.my_family?.role==='owner'} canManageMembers={data.my_family?.role==='admin'} onAction={id=>{const m=members.find(x=>String(x.user_id)===String(id));if(!m)return;Alert.alert('Member options',m.display_name||'Family member',[...(data.my_family?.role==='owner'?[{text:m.role==='admin'?'Set as member':'Set as admin',onPress:async()=>{try{await api('/api/families/'+data.my_family.family_id+'/members/'+m.user_id+'/role',{method:'PATCH',body:JSON.stringify({role:m.role==='admin'?'member':'admin'})});await load();}catch(e){Alert.alert('Family',e.message);}}}]:[]),{text:'Kick out of the family',style:'destructive',onPress:()=>Alert.alert('Remove member','Remove this person from the family?',[{text:'Cancel',style:'cancel'},{text:'Remove',style:'destructive',onPress:async()=>{try{await api('/api/families/'+data.my_family.family_id+'/members/'+m.user_id,{method:'DELETE'});await load();}catch(e){Alert.alert('Family',e.message);}}}])},{text:'Cancel',style:'cancel'}]);}}/>:memberTab==='applications'?<HtmlFamilyActivityScreen mode="applications" records={joinRequests} busy={busy} onReview={reviewJoinRequest}/>:<HtmlFamilyActivityScreen mode="exits" records={exitHistory}/>}</ScrollView></View>;
  if (familyPage === 'public-detail' && publicFamily) return <View style={{flex:1,backgroundColor:'#fff'}}><HtmlFamilyPublicDetail family={publicFamily} busy={busy} onBack={()=>setFamilyPage('home')} onJoin={()=>join(publicFamily.family_id)}/></View>;
  if (familyPage === 'home') {
    const homeFamily = data.my_family || {};
    const activeMemberLimit = Number(familyCurrentConfig?.privileges?.member_limit || 300);
    return <View style={{flex:1,backgroundColor:'#fff'}}>
      <View style={{height:56,backgroundColor:'#FFFFFF',flexDirection:'row',alignItems:'center',paddingHorizontal:16,borderBottomWidth:1,borderColor:'#ECECEC'}}>
        <TouchableOpacity onPress={onClose}><Text style={{fontSize:27,color:'#222'}}>‹</Text></TouchableOpacity>
        <Text style={{fontSize:18,fontWeight:'900',color:'#242424',flex:1,marginLeft:12}}>Family</Text>
        {data.my_family ? <TouchableOpacity onPress={openFamilyOptions} style={{padding:8}}><Text style={{fontSize:22,color:'#393342'}}>⚙</Text></TouchableOpacity> : data.permission==='approved' ? <TouchableOpacity onPress={()=>setCreating(true)}><Text style={{fontSize:30,color:PURPLE,fontWeight:'700'}}>＋</Text></TouchableOpacity> : null}
      </View>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{setRefreshing(true);load();}}/>} contentContainerStyle={{paddingBottom:28}}>
        <HtmlFamilyHomeScreen
          mode={data.my_family ? 'home' : 'discover'}
          family={homeFamily}
          profile={profile}
          families={filtered}
          rooms={familyRooms}
          familyLevel={familyLevelName}
          currentLevel={familyCurrentLevel}
          totalExp={familyTotalExp}
          expGained={familyExpGained}
          expNeeded={familyExpNeeded}
          expProgress={familyExpProgress}
          memberCount={Number(homeFamily.member_count || members.length || 0)}
          memberLimit={activeMemberLimit}
          permission={data.permission}
          search={search}
          richRank={richRank}
          giftRanks={giftRanks}
          height={1080}
          onMembers={()=>setFamilyPage('members')}
          onChat={()=>Alert.alert('Family Chat','Family chat is being connected.')}
          onLevel={()=>{setSelectedLevel(familyCurrentLevel);setFamilyPage('level');}}
          onAnnouncement={()=>Alert.alert('Family announcement',homeFamily.announcement || 'No announcement yet.')}
          onRank={rank=>{setSelectedRank(rank || 'Rich');setFamilyPage('rank');}}
          onRoom={index=>{const room=familyRooms[index];if(room)onOpenRoom?.(room);}}
          onFamilyDetail={index=>{const family=filtered[index];if(family){setPublicFamily(family);setFamilyPage('public-detail');}}}
          onJoin={index=>{const family=filtered[index];if(family)join(family.family_id);}}
          onRequestPermission={requestPermission}
          onSearch={setSearch}
        />
      </ScrollView>
      {creating&&<View style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(0,0,0,.45)',justifyContent:'flex-end'}}><View style={{backgroundColor:'#fff',borderTopLeftRadius:22,borderTopRightRadius:22,padding:18,maxHeight:'90%'}}><ScrollView keyboardShouldPersistTaps="handled"><View style={{flexDirection:'row',alignItems:'center',marginBottom:14}}><Text style={{fontSize:18,fontWeight:'900',color:'#292433',flex:1}}>Create family</Text><TouchableOpacity onPress={()=>setCreating(false)}><Text style={{fontSize:24,color:'#555'}}>×</Text></TouchableOpacity></View><TouchableOpacity onPress={chooseDp} style={{alignSelf:'center',width:88,height:88,borderRadius:24,backgroundColor:'#EEE9F8',alignItems:'center',justifyContent:'center',overflow:'hidden',marginBottom:14}}>{dp?<Image source={{uri:dp}} style={{width:88,height:88}}/>:<Text style={{fontSize:30}}>＋</Text>}</TouchableOpacity><Text style={{textAlign:'center',color:'#777',marginBottom:14}}>Family picture</Text>{[['Family name',name,setName,'Enter family name'],['Family tag',tag,setTag,'Enter short tag']].map(([label,value,setter,placeholder])=><View key={label} style={{marginBottom:12}}><Text style={{fontWeight:'800',color:'#444',marginBottom:5}}>{label}</Text><TextInput value={value} onChangeText={setter} placeholder={placeholder} maxLength={label==='Family name'?40:12} style={{backgroundColor:'#F5F3F8',borderRadius:10,padding:12,color:'#222'}}/></View>)}<Text style={{fontWeight:'800',color:'#444',marginBottom:5}}>Announcement</Text><TextInput value={announcement} onChangeText={setAnnouncement} placeholder="Family announcement (optional)" multiline maxLength={500} style={{backgroundColor:'#F5F3F8',borderRadius:10,padding:12,color:'#222',minHeight:86,textAlignVertical:'top'}}/>{btn(busy?'Creating…':'Create family',create,busy)}</ScrollView></View></View>}
      {settingsOpen&&<View style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#fff'}}><View style={{height:56,flexDirection:'row',alignItems:'center',paddingHorizontal:16,borderBottomWidth:1,borderColor:'#eee'}}><TouchableOpacity onPress={()=>setSettingsOpen(false)}><Text style={{fontSize:24,color:'#333'}}>‹</Text></TouchableOpacity><Text style={{fontSize:18,fontWeight:'900',color:'#25222C',flex:1,marginLeft:12}}>Family Settings</Text></View><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,paddingBottom:32}}><TouchableOpacity onPress={chooseSettingsDp} style={{alignSelf:'center',width:104,height:104,borderRadius:24,backgroundColor:'#EEE9F8',alignItems:'center',justifyContent:'center',overflow:'hidden',marginBottom:8}}>{settingsDp?<Image source={{uri:settingsDp}} style={{width:104,height:104}}/>:<Text style={{fontSize:30}}>＋</Text>}</TouchableOpacity><Text style={{textAlign:'center',color:'#777',marginBottom:20}}>Change family picture</Text><Text style={{fontWeight:'800',color:'#444',marginBottom:5}}>Family name</Text><TextInput value={settingsName} onChangeText={setSettingsName} maxLength={40} placeholder="Enter family name" style={{backgroundColor:'#F5F3F8',borderRadius:10,padding:12,color:'#222',marginBottom:14}}/><Text style={{fontWeight:'800',color:'#444',marginBottom:5}}>Family tagline</Text><TextInput value={settingsTag} onChangeText={setSettingsTag} maxLength={12} placeholder="Enter family tag" style={{backgroundColor:'#F5F3F8',borderRadius:10,padding:12,color:'#222',marginBottom:14}}/><Text style={{fontWeight:'800',color:'#444',marginBottom:5}}>Announcement</Text><TextInput value={settingsAnnouncement} onChangeText={setSettingsAnnouncement} maxLength={500} multiline placeholder="Write family announcement" style={{backgroundColor:'#F5F3F8',borderRadius:10,padding:12,color:'#222',minHeight:110,textAlignVertical:'top',marginBottom:18}}/>{btn(busy?'Saving…':'Save Changes',saveSettings,busy)}</ScrollView></View>}
    </View>;
  }
  return <View style={{flex:1,backgroundColor:'#fff'}}>
    <View style={{height:56,backgroundColor:'#FFFFFF',flexDirection:'row',alignItems:'center',paddingHorizontal:16,borderBottomWidth:1,borderColor:'#ECECEC'}}>
      <TouchableOpacity onPress={familyPage==='level'||familyPage==='members'?()=>setFamilyPage('home'):onClose}><Text style={{fontSize:27,color:'#222'}}>‹</Text></TouchableOpacity>
      <Text style={{fontSize:18,fontWeight:'900',color:'#242424',flex:1,textAlign:familyPage==='level'?'center':'left',marginLeft:familyPage==='level'?0:12,marginRight:familyPage==='level'?26:0}}>{familyPage==='level'?'Family level':familyPage==='members'?'Family Members':'Family'}</Text>
      {familyPage==='level'?<TouchableOpacity onPress={load}><Text style={{fontSize:24,color:'#333'}}>⟳</Text></TouchableOpacity>:familyPage==='members'?null:<>{data.my_family&&<TouchableOpacity onPress={openFamilyOptions} style={{padding:8}}><Text style={{fontSize:22,color:'#393342'}}>⚙</Text></TouchableOpacity>}{data.permission==='approved'&&!data.my_family&&<TouchableOpacity onPress={()=>setCreating(true)}><Text style={{fontSize:30,color:PURPLE,fontWeight:'700'}}>＋</Text></TouchableOpacity>}</>}
    </View>
    <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={()=>{setRefreshing(true);load();}}/>} contentContainerStyle={{padding:familyPage==='level'?0:familyPage==='members'?14:16,paddingBottom:familyPage==='level'?0:32}}>
      {data.my_family? (familyPage==='members' ? <View>
        <TextInput value={search} onChangeText={setSearch} placeholder="Search username/ID" placeholderTextColor="#AEB3BC" style={{backgroundColor:'#F4F5F9',borderRadius:22,paddingHorizontal:16,paddingVertical:12,marginBottom:12,color:'#222'}}/>
        <View style={{flexDirection:'row',gap:10,marginBottom:14}}>
          <TouchableOpacity onPress={()=>{setMemberTab('applications');setSearch('');loadJoinRequests();}} style={{flex:1,backgroundColor:'#F2F3F8',borderRadius:24,paddingVertical:12,paddingHorizontal:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={{fontSize:12,fontWeight:'800',color:'#252733'}}>new application</Text><Text style={{fontSize:20,color:'#9298A5'}}>›</Text></TouchableOpacity>
          <TouchableOpacity onPress={()=>{setMemberTab('exits');setSearch('');}} style={{flex:1,backgroundColor:'#F2F3F8',borderRadius:24,paddingVertical:12,paddingHorizontal:14,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><Text style={{fontSize:12,fontWeight:'800',color:'#252733'}}>Exit list</Text><Text style={{fontSize:20,color:'#9298A5'}}>›</Text></TouchableOpacity>
        </View>
        {memberTab==='members'?<View>
        {members.filter(m=>String(m.talkzy_id||'').includes(search)||String(m.display_name||'').toLowerCase().includes(search.toLowerCase())).map(m=><View key={m.user_id} style={{flexDirection:'row',alignItems:'center',paddingVertical:10,borderBottomWidth:1,borderColor:'#eee'}}>{m.avatar_url?<Image source={{uri:m.avatar_url}} style={{width:44,height:44,borderRadius:22}}/>:<View style={{width:44,height:44,borderRadius:22,backgroundColor:'#E9E2FA'}}/>}<View style={{flex:1,marginLeft:10}}><Text style={{fontWeight:'800'}}>{m.display_name||'TALKZY User'}</Text><Text style={{fontSize:11,color:'#888'}}>ID {m.talkzy_id||'—'} · {m.role}</Text></View>{(data.my_family.role==='owner'||(data.my_family.role==='admin'&&m.role==='member'))&&m.role!=='owner'&&<TouchableOpacity onPress={()=>Alert.alert('Member options',m.display_name||'Family member',[
          ...(data.my_family.role==='owner'?[{text:m.role==='admin'?'Set as member':'Set as admin',onPress:async()=>{try{await api('/api/families/'+data.my_family.family_id+'/members/'+m.user_id+'/role',{method:'PATCH',body:JSON.stringify({role:m.role==='admin'?'member':'admin'})});await load();}catch(e){Alert.alert('Family',e.message);}}}]:[]),
          {text:'Kick out of the family',style:'destructive',onPress:()=>Alert.alert('Remove member','Remove this person from the family?',[{text:'Cancel',style:'cancel'},{text:'Remove',style:'destructive',onPress:async()=>{try{await api('/api/families/'+data.my_family.family_id+'/members/'+m.user_id,{method:'DELETE'});await load();}catch(e){Alert.alert('Family',e.message);}}}])},
          {text:'Cancel',style:'cancel'}
        ])}><Text style={{fontSize:22,color:'#777',padding:8}}>⋮</Text></TouchableOpacity>}</View>)}</View>:memberTab==='exits'?<View>{exitHistory.length?exitHistory.map(item=><View key={String(item.id)} style={{flexDirection:'row',alignItems:'center',paddingVertical:12,borderBottomWidth:1,borderColor:'#eee'}}>{item.member_avatar_url?<Image source={{uri:item.member_avatar_url}} style={{width:42,height:42,borderRadius:21}}/>:<View style={{width:42,height:42,borderRadius:21,backgroundColor:'#E9E2FA'}}/>}<View style={{flex:1,marginLeft:10}}><Text style={{fontWeight:'900',color:'#302A3A'}}>{item.member_name||'Former member'}</Text><Text style={{fontSize:11,color:'#777',marginTop:3}}>ID {item.member_talkzy_id||'—'}</Text><Text style={{fontSize:11,color:item.action==='voluntary_exit'?'#A06B24':'#B04455',fontWeight:'800',marginTop:4}}>{item.action==='voluntary_exit'?'Left voluntarily':'Removed by family admin'}{item.actor_name&&item.action==='admin_removed'?' · By '+item.actor_name:''}</Text><Text style={{fontSize:10,color:'#999',marginTop:3}}>{item.created_at?new Date(item.created_at).toLocaleString():'Date unavailable'}</Text></View></View>):<View style={{padding:24,alignItems:'center'}}><Text style={{fontSize:14,fontWeight:'800',color:'#555'}}>No family exits recorded yet</Text><Text style={{fontSize:12,color:'#999',marginTop:6,textAlign:'center'}}>Voluntary departures and members removed by an owner or admin will appear here.</Text></View>}</View>:<View><Text style={{fontWeight:'900',color:'#332B43',marginBottom:10}}>Joining appeals</Text>{joinRequests.length?joinRequests.map(r=><View key={r.id} style={{flexDirection:'row',alignItems:'center',paddingVertical:11,borderBottomWidth:1,borderColor:'#eee'}}>{r.avatar_url?<Image source={{uri:r.avatar_url}} style={{width:44,height:44,borderRadius:22}}/>:<View style={{width:44,height:44,borderRadius:22,backgroundColor:'#E9E2FA'}}/>}<View style={{flex:1,marginLeft:10}}><Text style={{fontWeight:'900',color:'#332B43'}}>{r.display_name||'TALKZY User'}</Text><Text style={{fontSize:11,color:'#888'}}>ID {r.talkzy_id||'—'}</Text><Text style={{fontSize:10,color:'#999',marginTop:3}}>{new Date(r.created_at).toLocaleString()}</Text></View><View style={{gap:6}}>{btn('Accept',()=>reviewJoinRequest(r.id,true))}{btn('Reject',()=>reviewJoinRequest(r.id,false))}</View></View>):<View style={{padding:22,backgroundColor:'#F7F5FC',borderRadius:12}}><Text style={{textAlign:'center',fontWeight:'800',color:'#555'}}>No pending joining appeals</Text></View>}</View>}
      </View> : familyPage==='rank' ? <View style={{backgroundColor:'#07150F',margin:-16,padding:16,minHeight:'100%'}}>
        {(()=>{
          const rankKey=selectedRank==='Rich'?'rich':selectedRank==='Honour'?'honor':'charm';
          const rankData=rankKey==='rich'?richRank:giftRanks[rankKey]||{top_three:[],members:[]};
          const title=selectedRank==='Rich'?'WEEKLY RECHARGE':'WEEKLY GIFTS '+(selectedRank==='Honour'?'SENT':'RECEIVED');
          const empty=selectedRank==='Rich'?'No completed Coin Seller recharges this week yet.':selectedRank==='Honour'?'No eligible gifts have been sent this week yet.':'No eligible gifts have been received this week yet.';
          const top=(rankData.top_three||[]);
          const people=(rankData.members||[]);
          const podiumOrder=[1,0,2].filter(i=>top[i]);
          return <View>
            <View style={{flexDirection:'row',alignItems:'center',marginBottom:18}}>
              <TouchableOpacity onPress={()=>setFamilyPage('home')} style={{paddingRight:12,paddingVertical:4}}><Text style={{fontSize:27,color:'#F4D88A'}}>‹</Text></TouchableOpacity>
              <View style={{flex:1}}>
                <Text style={{fontSize:19,fontWeight:'900',color:'#FFF4D1'}}>FAMILY STAR</Text>
                <Text style={{fontSize:10,color:'#B8C7BC',letterSpacing:2,marginTop:3}}>WEEKLY LEADERBOARD</Text>
              </View>
              <TouchableOpacity onPress={load} style={{padding:8}}><Text style={{fontSize:21,color:'#E6C77A'}}>⟳</Text></TouchableOpacity>
            </View>
            <View style={{flexDirection:'row',backgroundColor:'#10291D',borderRadius:14,padding:5,marginBottom:17,borderWidth:1,borderColor:'#315A40'}}>
              {['Rich','Honour','Charm'].map((v,i)=><TouchableOpacity key={v} onPress={()=>setSelectedRank(v)} style={{flex:1,paddingVertical:12,borderRadius:10,alignItems:'center',backgroundColor:selectedRank===v?['#8B6A28','#176A42','#66358A'][i]:'transparent',borderWidth:selectedRank===v?1:0,borderColor:'#E6C77A'}}>
                <Text style={{fontSize:13,fontWeight:'900',color:selectedRank===v?'#FFF5D8':'#B7C8BC'}}>{v}</Text>
              </TouchableOpacity>)}
            </View>
            <View style={{borderRadius:16,padding:15,backgroundColor:'#10291D',borderWidth:1,borderColor:'#315A40',marginBottom:16}}>
              <Text style={{fontSize:10,fontWeight:'900',letterSpacing:2,color:'#DCC27E',textAlign:'center'}}>{title}</Text>
              <Text style={{fontSize:11,color:'#AFC2B5',textAlign:'center',marginTop:6}}>{selectedRank==='Rich'?'Gold Coins successfully recharged':'Gold Coins '+(selectedRank==='Honour'?'sent as gifts':'received from gifts')}</Text>
              {top.length?<View style={{flexDirection:'row',alignItems:'flex-end',justifyContent:'center',marginTop:18}}>
                {podiumOrder.map(i=>{const u=top[i];const first=i===0;const medal=i===0?'♛':i===1?'Ⅱ':'Ⅲ';return <View key={u.user_id||i} style={{flex:1,alignItems:'center',paddingHorizontal:4}}>
                  <Text style={{fontSize:first?25:19,color:first?'#FFE18A':i===1?'#DCE7E5':'#D99A65',fontWeight:'900',marginBottom:5}}>{medal}</Text>
                  {u.avatar_url?<Image source={{uri:u.avatar_url}} style={{width:first?68:58,height:first?68:58,borderRadius:40,borderWidth:2,borderColor:first?'#F4D47A':i===1?'#C9D8D4':'#C88B5C'}}/>:<View style={{width:first?68:58,height:first?68:58,borderRadius:40,backgroundColor:'#244535',borderWidth:2,borderColor:first?'#F4D47A':i===1?'#C9D8D4':'#C88B5C'}}/>}
                  <Text numberOfLines={1} style={{fontSize:11,fontWeight:'900',color:'#F3F0E4',marginTop:8,width:'100%',textAlign:'center'}}>{u.display_name||'TALKZY User'}</Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:11,fontWeight:'900',color:'#F0D17E',marginTop:5}}>{Number(u.total_coins||0).toLocaleString('en-IN')}</Text>
                  <Text style={{fontSize:9,color:'#AFC2B5',marginTop:2}}>GOLD COINS</Text>
                  <View style={{height:first?24:i===1?16:11,width:'100%',marginTop:10,borderTopLeftRadius:8,borderTopRightRadius:8,backgroundColor:first?'#9B762D':i===1?'#637C75':'#81563A',borderWidth:1,borderBottomWidth:0,borderColor:'#D9BD78'}}/>
                </View>})}
              </View>:<View style={{paddingVertical:25,alignItems:'center'}}><Text style={{fontSize:30,color:'#DCC27E'}}>✧</Text><Text style={{fontSize:12,color:'#D4DED6',textAlign:'center',marginTop:8}}>{empty}</Text></View>}
            </View>
            <View style={{flexDirection:'row',alignItems:'center',marginBottom:9}}>
              <Text style={{fontSize:15,fontWeight:'900',color:'#FFF4D1',flex:1}}>ALL ACTIVE MEMBERS</Text>
              <Text style={{fontSize:9,color:'#AFC2B5',letterSpacing:1}}>WEEKLY TOTAL</Text>
            </View>
            {people.length?people.map((u,index)=><View key={u.user_id||index} style={{flexDirection:'row',alignItems:'center',paddingVertical:11,paddingHorizontal:12,marginBottom:7,borderRadius:12,backgroundColor:'#10291D',borderWidth:1,borderColor:'#294A37'}}>
              <Text style={{width:25,fontSize:11,fontWeight:'900',color:'#D8C17F'}}>{String(index+1).padStart(2,'0')}</Text>
              {u.avatar_url?<Image source={{uri:u.avatar_url}} style={{width:42,height:42,borderRadius:22,borderWidth:1,borderColor:'#BDA15D'}}/>:<View style={{width:42,height:42,borderRadius:22,backgroundColor:'#244535',borderWidth:1,borderColor:'#BDA15D'}}/>}
              <Text numberOfLines={1} style={{flex:1,marginLeft:10,fontSize:12,fontWeight:'800',color:'#F2F0E6'}}>{u.display_name||'TALKZY User'}</Text>
              <View style={{alignItems:'flex-end',marginLeft:6}}>
                <Text style={{fontSize:12,fontWeight:'900',color:'#F0D17E'}}>{Number(u.total_coins||0).toLocaleString('en-IN')}</Text>
                <Text style={{fontSize:8,color:'#AFC2B5',letterSpacing:1}}>GOLD COINS</Text>
              </View>
            </View>):<View style={{padding:19,borderRadius:12,backgroundColor:'#10291D',borderWidth:1,borderColor:'#294A37'}}><Text style={{fontSize:11,color:'#B9C8BE',textAlign:'center'}}>{empty}</Text></View>}
            <Text style={{fontSize:10,color:'#9EBAA8',textAlign:'center',marginTop:13}}>Weekly ranking resets every Monday at 12:00 AM IST.</Text>
          </View>;
        })()}
      </View> : familyPage==='level' ? <View style={{flex:1,backgroundColor:'#06100A'}}>
        {(()=>{
          const tierNames=FAMILY_LEVEL_ORDER.flatMap(group=>['I','II','III','IV','V'].map(roman=>group+' '+roman));
          const activeIndex=Math.max(0,tierNames.indexOf(selectedLevel));
          const group=FAMILY_LEVEL_ORDER.find(g=>selectedLevel.startsWith(g))||'Bronze';
          const roman=selectedLevel.slice(group.length).trim()||'I';
          const palette={Bronze:{bg:'#00200B',deep:'#003A12',accent:'#35B94B',light:'#D7F8E7',text:'#126B20'},Silver:{bg:'#071426',deep:'#17283F',accent:'#5C9DDE',light:'#DCEAFF',text:'#285B9C'},Amethyst:{bg:'#21003D',deep:'#3D075C',accent:'#B65BEA',light:'#F2D9FF',text:'#7931C8'},Gold:{bg:'#321300',deep:'#5B2100',accent:'#F3A33A',light:'#FFE2D4',text:'#D6532F'},Obsidian:{bg:'#281006',deep:'#572006',accent:'#F28B32',light:'#FFE0C2',text:'#A9430C'}}[group];
          const total=Number(familyProgress.total_gold_coins||0);
          const levelConfigs=Array.isArray(familyProgress.levels)?familyProgress.levels:[];
          const selectedConfig=levelConfigs.find(item=>item.level_name===selectedLevel);
          const selectedTarget=selectedConfig?.required_total_gold==null?null:Number(selectedConfig.required_total_gold);
          const target=selectedTarget;
          const nextLevel=tierNames[activeIndex+1]||null;
          const previousConfig=levelConfigs.find(item=>item.level_order===activeIndex);
          const previousTarget=Number(previousConfig?.required_total_gold||0);
          const progress=target&&target>previousTarget?Math.max(0,Math.min(1,(total-previousTarget)/(target-previousTarget))):target?Math.max(0,Math.min(1,total/target)):0;
          const privileges=selectedConfig?.privileges||{};
          const privilegeValue=(key)=>privileges[key]===undefined||privileges[key]===null?'Not configured':String(privileges[key]);
          const changeTier=(delta)=>setSelectedLevel(tierNames[Math.max(0,Math.min(tierNames.length-1,activeIndex+delta))]);
          return <View style={{backgroundColor:palette.bg}}>
            <View style={{paddingHorizontal:16,paddingTop:14,paddingBottom:8,backgroundColor:palette.bg}}>
              <View style={{position:'relative',paddingTop:2,paddingBottom:5}}>
                <View style={{position:'absolute',left:'10%',right:'10%',top:25,height:3,borderRadius:4,backgroundColor:'#B88B3E',borderTopWidth:1,borderTopColor:'#FFF0B0',shadowColor:'#FFD77A',shadowOpacity:0.55,shadowRadius:6,elevation:2}}/>
                <View style={{flexDirection:'row',alignItems:'flex-start',justifyContent:'space-around'}}>
                  {FAMILY_LEVEL_ORDER.map(level=>{
                    const active=level===group;
                    return <TouchableOpacity key={level} activeOpacity={0.82} onPress={()=>setSelectedLevel(level+' I')} style={{width:'20%',alignItems:'center',zIndex:2}}>
                      <FamilyLevelEmblem tier={level} active={active}/>
                      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.72} style={{fontSize:10,fontWeight:'900',letterSpacing:0.2,color:active?({Bronze:'#70E6A0',Silver:'#A8DFFF',Amethyst:'#E2AEFF',Gold:'#FFE18A',Obsidian:'#FFAA70'}[level]):'#D9D5C8',marginTop:8,textShadowColor:active?palette.accent:'transparent',textShadowRadius:5}}>{level}</Text>
                      <View style={{width:active?27:15,height:2,borderRadius:3,marginTop:5,backgroundColor:active?palette.accent:'transparent',shadowColor:palette.accent,shadowOpacity:0.8,shadowRadius:5}}/>
                    </TouchableOpacity>;
                  })}
                </View>
              </View>
              <View style={{alignSelf:'flex-start',marginTop:18,paddingHorizontal:11,paddingVertical:5,borderRadius:5,backgroundColor:palette.accent,borderWidth:1,borderColor:'#FFE9A1'}}>
                <Text numberOfLines={1} style={{fontSize:12,fontWeight:'900',color:'#fff'}}>{data.my_family.name}</Text>
              </View>
            </View>
            <View style={{height:210,alignItems:'center',justifyContent:'center',backgroundColor:palette.bg,overflow:'hidden'}}>
              <FamilySpaceBanner tier={group} style={{width:'94%'}}>
                <View style={{position:'absolute',top:7,left:0,right:0,alignItems:'center'}}>
                  <Text style={{fontSize:10,fontWeight:'900',letterSpacing:2,color:'#FFF0BD',textShadowColor:'#000',textShadowRadius:5}}>FAMILY SPACE</Text>
                </View>
                <View style={{position:'absolute',bottom:31,left:0,right:0,alignItems:'center'}}>
                  <View style={{width:32,height:32,borderRadius:18,backgroundColor:palette.deep,borderWidth:2,borderColor:palette.accent,alignItems:'center',justifyContent:'center'}}>
                    <Text style={{fontSize:14,fontWeight:'900',color:'#FFF1A8'}}>{roman}</Text>
                  </View>
                </View>
                <View style={{position:'absolute',bottom:0,left:0,right:0,width:'100%',alignItems:'center',justifyContent:'center'}}>
                  <FamilyTierTag level={selectedLevel} label={selectedLevel+' family'} width={170} height={34}/>
                </View>
              </FamilySpaceBanner>
              <TouchableOpacity onPress={()=>changeTier(-1)} style={{position:'absolute',left:1,top:'35%',padding:8}}><Text style={{fontSize:36,color:'#FFF0A0',fontWeight:'900'}}>‹</Text></TouchableOpacity>
              <TouchableOpacity onPress={()=>changeTier(1)} style={{position:'absolute',right:1,top:'35%',padding:8}}><Text style={{fontSize:36,color:'#FFF0A0',fontWeight:'900'}}>›</Text></TouchableOpacity>
            </View>
            <View style={{marginHorizontal:20,marginBottom:20,padding:18,borderRadius:17,backgroundColor:palette.light}}>
              <TouchableOpacity onPress={()=>Alert.alert('Family EXP','Eligible Gold gifts from family Owners, Admins and Members in any TALKZY room contribute their full Gold value to family EXP. Visitor gifts do not count.')} style={{position:'absolute',right:12,top:12,width:22,height:22,borderRadius:11,borderWidth:1.5,borderColor:palette.text,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:13,fontWeight:'900',color:palette.text}}>?</Text></TouchableOpacity>
              <Text style={{fontSize:21,fontWeight:'900',color:palette.text}}>Exp: {total.toLocaleString('en-IN')}</Text>
              <Text style={{fontSize:16,fontWeight:'800',color:palette.text,marginTop:6}}>{target&&nextLevel?(Math.max(0,target-total).toLocaleString('en-IN')+' Experience needed for the '+nextLevel+' level'):!nextLevel?'Maximum family level reached':'Experience needed for the next level is awaiting the confirmed target'}</Text>
              <View style={{height:12,backgroundColor:'#FFFFFF',borderRadius:8,marginTop:12,overflow:'hidden',justifyContent:'center'}}>
                <View style={{height:7,width:(progress*100)+'%',backgroundColor:palette.accent,borderRadius:7}}/>
              </View>
              <View style={{flexDirection:'row',justifyContent:'space-between',marginTop:5}}><Text style={{fontSize:10,color:palette.text,fontWeight:'800'}}>{total.toLocaleString('en-IN')}</Text><Text style={{fontSize:10,color:palette.text,fontWeight:'800'}}>{target?target.toLocaleString('en-IN'):'Not set'}</Text></View>
            </View>
            <View style={{marginHorizontal:16,marginBottom:24,borderRadius:18,borderWidth:1,borderColor:palette.accent,backgroundColor:palette.deep,paddingHorizontal:12,paddingTop:30,paddingBottom:18}}>
              <View style={{position:'absolute',top:-17,left:'23%',right:'23%',height:44,alignItems:'center',justifyContent:'center',backgroundColor:palette.bg,borderWidth:2,borderColor:palette.accent,borderRadius:10}}>
                <Text style={{fontSize:20,fontWeight:'900',color:'#FFE7A2'}}>✦ PRIVILEGES ✦</Text>
              </View>
              <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center'}}>
                {[
                  {key:'member',title:'MEMBER',detail:'Limit: '+privilegeValue('member_limit')},
                  {key:'admin',title:'ADMIN',detail:'Limit: '+privilegeValue('admin_limit')},
                  {key:'nameplate',title:'FAMILY NAMEPLATE',detail:''},
                  {key:'flag',title:'FAMILY FLAG',detail:''}
                ].map(item=><View key={item.key} style={{width:'50%',minHeight:136,alignItems:'center',justifyContent:'flex-start',paddingHorizontal:4,paddingVertical:10}}>
                  {item.key==='member'||item.key==='admin'?<PrivilegeBadge type={item.key}/>:<View style={{width:90,height:90,borderRadius:25,borderWidth:3,borderColor:'#E7C96C',backgroundColor:'#087A43',alignItems:'center',justifyContent:'center',shadowColor:'#42D987',shadowOpacity:0.28,shadowRadius:9,elevation:5}}>
                    <View style={{position:'absolute',top:6,left:6,right:6,bottom:6,borderRadius:18,borderWidth:1,borderColor:'#F3D987'}}/>
                    <Text style={{fontSize:43,fontWeight:'900',color:'#F5E6A8',textShadowColor:'#07512F',textShadowRadius:4}}>{item.key==='nameplate'?'✧':'⚑'}</Text>
                  </View>}
                  <Text style={{fontSize:12,color:'#FFF1C2',textAlign:'center',marginTop:9,fontWeight:'900',letterSpacing:1}}>{item.title}</Text>
                  {!!item.detail&&<Text style={{fontSize:10,color:'#E6E7ED',textAlign:'center',marginTop:3,fontWeight:'600'}}>{item.detail}</Text>}
                </View>)}
              </View>
            </View>
          </View>;
        })()}
      </View> : <View>
        <View style={{backgroundColor:'#101B2D',borderRadius:16,minHeight:178,padding:16,flexDirection:'row',alignItems:'center'}}>
          <View style={{width:174,height:200,marginRight:14,alignItems:'center',justifyContent:'center'}}>
            <Image source={FAMILY_ART[familyLevelName]?.flag||FAMILY_ART.Bronze.flag} resizeMode="stretch" style={{position:'absolute',width:174,height:200}}/>
            <Svg width={78} height={86} viewBox="0 0 100 100" style={{position:'absolute',top:47,alignSelf:'center'}}>
              <Defs><ClipPath id="familyDpHex"><Polygon points="50,3 91,26 91,73 50,97 9,73 9,26"/></ClipPath></Defs>
              {data.my_family.dp_url ? <SvgImage href={{uri:data.my_family.dp_url}} x="9" y="3" width="82" height="94" preserveAspectRatio="xMidYMid slice" clipPath="url(#familyDpHex)"/> : <Polygon points="50,3 91,26 91,73 50,97 9,73 9,26" fill="#193A32"/>}
              <Polygon points="50,3 91,26 91,73 50,97 9,73 9,26" fill="none" stroke="#F2D27A" strokeWidth="3"/>
            </Svg>
          </View>
          <View style={{flex:1,marginLeft:2}}><Text style={{fontSize:20,fontWeight:'900',color:'#fff'}}>{data.my_family.name}</Text><View style={{flexDirection:'row',alignItems:'center',marginTop:5}}><FamilyTierTag level={getFamilyLevelName(familyProgress, getFamilyLevelName(data.my_family))} label={String(data.my_family.tag||'').replace(/^#/,'').toUpperCase()} width={116} height={28}/><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} includeFontPadding={false} style={{position:'absolute',left:5,right:5,textAlign:'center',fontSize:11,color:'#fff',fontWeight:'900',paddingHorizontal:3}}>{String(data.my_family.tag||'').replace(/^#/,'').toUpperCase()}</Text></View><Text style={{fontSize:12,color:'#E7EAF0',marginTop:12}}>ID: {data.my_family.family_id}</Text><Text style={{fontSize:12,color:'#E7EAF0',marginTop:5}}>♟ {data.my_family.member_count||members.length}/{Number((familyProgress.levels||[]).find(x=>x.level_name===familyProgress.current_level)?.privileges?.member_limit||300)}</Text><Text style={{fontSize:11,color:'#C4CBD8',marginTop:6}}>Your role: {data.my_family.role}</Text></View>
        </View>
        <TouchableOpacity onPress={()=>Alert.alert('Family announcement',data.my_family.announcement||'No announcement yet.')} style={{backgroundColor:'#F5F5F7',padding:14,marginBottom:14,borderBottomLeftRadius:12,borderBottomRightRadius:12}}><Text numberOfLines={1} style={{color:'#666'}}>▣  {data.my_family.announcement||'No family announcement'}     ›</Text></TouchableOpacity>
        <View style={{flexDirection:'row',alignItems:'center',paddingVertical:12,borderBottomWidth:1,borderColor:'#eee',marginBottom:14}}>
          {profile?.avatar_url?<Image source={{uri:profile.avatar_url}} style={{width:62,height:62,borderRadius:32}}/>:<View style={{width:62,height:62,borderRadius:32,backgroundColor:'#EEE9F8'}}/>}
          <View style={{flex:1,marginLeft:12}}><Text style={{fontSize:16,fontWeight:'900',color:'#292433'}}>{profile?.display_name||'Your profile'}</Text><Text style={{color:'#888',fontSize:12,marginTop:4}}>ID {profile?.talkzy_id||'—'} · {profile?.country||'—'}</Text><Text style={{color:PURPLE,fontSize:12,fontWeight:'800',marginTop:4}}>Role: {data.my_family.role}</Text></View>
          <TouchableOpacity onPress={()=>setFamilyPage('members')}><Text style={{color:PURPLE,fontWeight:'800'}}>Members ›</Text></TouchableOpacity>
        </View>
        <TouchableOpacity activeOpacity={0.92} onPress={()=>{setSelectedLevel(familyProgress.current_level||familyLevelName+' I');setFamilyPage('level');}} style={{marginBottom:20,borderRadius:14,overflow:'hidden'}}>
          <FamilySpaceBanner tier={familyLevelName} style={{width:'100%'}}>
            <View style={{flex:1,flexDirection:'row',alignItems:'center',paddingHorizontal:16,paddingVertical:10}}>
              <View style={{flex:1,justifyContent:'center',paddingRight:10}}>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:19,fontWeight:'900',color:'#fff',textShadowColor:'#000',textShadowRadius:5}}>{familyCurrentLevel}</Text>
                <View style={{height:8,borderRadius:8,backgroundColor:'rgba(8,15,24,0.82)',marginTop:10,justifyContent:'center',overflow:'visible'}}>
                  <View style={{height:4,width:(familyExpProgress*100)+'%',marginLeft:2,borderRadius:5,backgroundColor:'#FFE39A'}}/>
                  <View style={{position:'absolute',left:(familyExpProgress*100)+'%',marginLeft:-7,width:14,height:14,borderRadius:8,backgroundColor:'#FFE39A',borderWidth:1.5,borderColor:'#fff',shadowColor:'#FFD66E',shadowOpacity:.9,shadowRadius:6,elevation:4}}/>
                </View>
                <Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:10,fontWeight:'900',color:'#FFF0BD',marginTop:8,textShadowColor:'#000',textShadowRadius:4}}>EXP: {familyExpGained.toLocaleString('en-IN')} / {familyExpNeeded==null?'—':familyExpNeeded.toLocaleString('en-IN')}</Text>
              </View>
              <Image source={FAMILY_ART[familyLevelName]?.flag||FAMILY_ART.Bronze.flag} resizeMode="contain" style={{width:62,height:62}}/>
            </View>
          </FamilySpaceBanner>
        </TouchableOpacity>
        <View style={{marginBottom:18}}>
          <View style={{flexDirection:'row',alignItems:'center',marginBottom:12}}>
            <Text style={{fontSize:20,fontWeight:'900',color:'#292433',flex:1}}>🏆 Family Ranks</Text>
            <TouchableOpacity onPress={()=>{setSelectedRank('Rich');setFamilyPage('rank');}}>
              <Text style={{color:'#B18A43',fontWeight:'900',fontSize:11}}>VIEW ALL ›</Text>
            </TouchableOpacity>
          </View>
          <View style={{flexDirection:'row',gap:9,alignItems:'stretch'}}>
            {[
              {label:'RICH',title:'Rich Rank',detail:'Weekly recharge',icon:'💎',top:'#414A69',bottom:'#151D32',border:'#AEBdFF',glow:'#9DAEFF',pill:'#66769E',muted:'#D5DEFD'},
              {label:'HONOUR',title:'Honour Rank',detail:'Weekly gifts sent',icon:'👑',top:'#08734C',bottom:'#092E29',border:'#58E9A7',glow:'#39FF9B',pill:'#168B60',muted:'#B9F5D7'},
              {label:'CHARM',title:'Charm Rank',detail:'Weekly gifts received',icon:'💗',top:'#702B8C',bottom:'#291238',border:'#E5A3FF',glow:'#D77AFF',pill:'#A34AC5',muted:'#EDC9FF'}
            ].map((item,idx)=><TouchableOpacity key={item.label} activeOpacity={0.88} onPress={()=>{setSelectedRank(item.title==='Rich Rank'?'Rich':item.title==='Honour Rank'?'Honour':'Charm');setFamilyPage('rank');}} style={{flex:1,aspectRatio:1,borderRadius:15,borderWidth:1,borderColor:item.border,backgroundColor:item.bottom,alignItems:'center',justifyContent:'center',paddingHorizontal:4,paddingVertical:7,overflow:'hidden',shadowColor:item.glow,shadowOpacity:0.22,shadowRadius:7,elevation:4}}>
              <View style={{position:'absolute',top:-30,width:90,height:70,borderRadius:45,backgroundColor:item.glow,opacity:0.12}}/>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'#FFFFFF',backgroundColor:item.pill,paddingHorizontal:8,paddingVertical:4,borderRadius:14,fontSize:9,fontWeight:'900',letterSpacing:0.8}}>{item.label}</Text>
              <Text style={{fontSize:34,marginTop:9,marginBottom:7,textShadowColor:item.glow,textShadowRadius:8}}>{item.icon}</Text>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:12,fontWeight:'900',color:'#FFFFFF'}}>{item.title}</Text>
              <Text numberOfLines={2} adjustsFontSizeToFit style={{fontSize:9,color:item.muted,marginTop:5,textAlign:'center'}}>{item.detail}</Text>
              <View style={{marginTop:8,paddingHorizontal:8,paddingVertical:5,borderRadius:15,borderWidth:1,borderColor:item.border,backgroundColor:'#00000033'}}>
                <Text style={{fontSize:9,fontWeight:'900',color:'#FFFFFF'}}>View Rank ›</Text>
              </View>
            </TouchableOpacity>)}
          </View>
        </View>
        <View style={{marginBottom:12}}><Text style={{fontSize:20,fontWeight:'900',color:'#292433',marginBottom:12}}>Family Rooms</Text>{familyRooms.length===0?<View style={{padding:16,backgroundColor:'#F7F5FC',borderRadius:12}}><Text style={{color:'#888',textAlign:'center'}}>No rooms created by family members were found.</Text></View>:familyRooms.map(room=>{const flag=countries.find(item=>String(item[1]).toLowerCase()===String(room.country_name||'').toLowerCase())?.[0]||'🌍';return <TouchableOpacity key={room.id} activeOpacity={0.86} onPress={()=>onOpenRoom?.(room)} style={{flexDirection:'row',alignItems:'center',padding:6,minHeight:74,marginBottom:7,borderRadius:10,backgroundColor:'#FFFFFF',borderWidth:1,borderColor:'#EEF0F2',shadowColor:'#000000',shadowOpacity:.035,shadowRadius:3,elevation:1}}><View style={{width:62,height:62,marginRight:10}}>{room.room_dp_url?<Image source={{uri:room.room_dp_url}} style={{width:62,height:62,borderRadius:9}} resizeMode="cover"/>:<View style={{width:62,height:62,borderRadius:9,backgroundColor:'#E1F7F2',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:29}}>🏠</Text></View>}{room.room_type==='locked'&&<View style={{position:'absolute',right:-2,bottom:-2,width:19,height:19,borderRadius:10,backgroundColor:'#68727A',borderWidth:1,borderColor:'#FFFFFF',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#FFFFFF',fontSize:10}}>🔒</Text></View>}</View><View style={{flex:1,minWidth:0,justifyContent:'center',marginRight:6}}><View style={{flexDirection:'row',alignItems:'center',minWidth:0}}><Text numberOfLines={1} style={{color:'#242A30',fontSize:14,fontWeight:'700',flexShrink:1}}>{room.room_name||'TALKZY Room'}</Text>{!!room.family_name&&<View style={{marginLeft:5,backgroundColor:'#FFF2D6',borderRadius:10,paddingHorizontal:5,paddingVertical:2,maxWidth:116}}><Text numberOfLines={1} style={{color:'#B8791D',fontSize:8,fontWeight:'900'}}>👑 {room.family_name}</Text></View>}</View><View style={{flexDirection:'row',alignItems:'center',marginTop:5}}><Text style={{fontSize:13}}>{flag}</Text>{!!room.country_name&&<Text numberOfLines={1} style={{color:'#A0A7AE',fontSize:9,marginLeft:4}}>{room.country_name}</Text>}</View><Text numberOfLines={1} ellipsizeMode="tail" style={{color:'#9AA1A8',fontSize:10,marginTop:7}}>{room.description||'welcome'}</Text></View><View style={{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',marginTop:5}}><Text style={{color:'#20C99A',fontSize:14,fontWeight:'900',letterSpacing:-3}}>▂▄▆</Text><Text style={{color:'#777F87',fontSize:11,marginLeft:6}}>{room.active_users??room.people_count??0}</Text></View></TouchableOpacity>})}</View>
      </View>) : familyPage==='public-detail'&&publicFamily?<>
        <View style={{flexDirection:'row',alignItems:'center',marginBottom:14}}><TouchableOpacity onPress={()=>setFamilyPage('home')}><Text style={{fontSize:26,color:'#333'}}>‹</Text></TouchableOpacity><Text style={{fontSize:19,fontWeight:'900',color:'#292433',marginLeft:12}}>Family details</Text></View>
        <View style={{backgroundColor:'#101B2D',borderRadius:16,padding:16,alignItems:'center'}}>{publicFamily.dp_url?<Image source={{uri:publicFamily.dp_url}} style={{width:112,height:112,borderRadius:18,borderWidth:2,borderColor:'#D7B65B'}}/>:<View style={{width:112,height:112,borderRadius:18,backgroundColor:'#193A32',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:42,color:'#E6C56D'}}>♛</Text></View>}<Text style={{fontSize:22,fontWeight:'900',color:'#fff',marginTop:12}}>{publicFamily.name}</Text><View style={{marginTop:6,width:116,height:28,justifyContent:'center'}}><FamilyTierTag level={getFamilyLevelName(publicFamily)} label={String(publicFamily.tag||'').replace(/^#/,'').toUpperCase()} width={116} height={28}/><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} includeFontPadding={false} style={{position:'absolute',left:6,right:6,textAlign:'center',fontSize:11,color:'#fff',fontWeight:'900',paddingHorizontal:3}}>{String(publicFamily.tag||'').replace(/^#/ ,'').toUpperCase()}</Text></View><Text style={{fontSize:12,color:'#E7EAF0',marginTop:12}}>Family ID: {publicFamily.family_id}</Text><Text style={{fontSize:12,color:'#E7EAF0',marginTop:5}}>{publicFamily.member_count||0}/300 members · {publicFamily.owner_country||'Country unavailable'}</Text></View>
        <View style={[soft,{marginTop:12}]}><Text style={{fontWeight:'900',color:'#332B43'}}>Family announcement</Text><Text style={{color:'#666',marginTop:7}}>{publicFamily.announcement||'No announcement yet.'}</Text></View>
        <View style={[soft,{alignItems:'center'}]}><Text style={{fontWeight:'800',color:'#665D73'}}>Family members are visible only after your joining appeal is accepted.</Text></View>
        <View style={{paddingVertical:14}}>{btn(publicFamily.join_request_pending?'Appeal pending':'Request to join family',()=>join(publicFamily.family_id),!!publicFamily.join_request_pending)}</View>
      </>:<>
        <Text style={{fontSize:20,fontWeight:'900',color:'#292433'}}>Discover families</Text><Text style={{fontSize:13,color:'#888',marginTop:4,marginBottom:14}}>Find a community and send a joining appeal.</Text>
        <TextInput value={search} onChangeText={setSearch} placeholder="Search family name, tag or ID" style={{backgroundColor:'#F5F3F8',borderRadius:12,padding:13,color:'#222',marginBottom:14}}/>
        {filtered.length===0?<View style={soft}><Text style={{color:'#777',textAlign:'center'}}>No families found yet.</Text></View>:filtered.map(f=><View key={f.family_id} style={[soft,{flexDirection:'row',alignItems:'center',padding:12,minHeight:86}]}><TouchableOpacity onPress={()=>join(f.family_id)} disabled={!!f.join_request_pending||busy} style={{backgroundColor:f.join_request_pending?'#B8B3C2':PURPLE,borderRadius:9,paddingHorizontal:10,paddingVertical:9,marginRight:10,minWidth:68,alignItems:'center'}}><Text style={{color:'#fff',fontWeight:'900',fontSize:11}}>{f.join_request_pending?'Pending':'Join'}</Text></TouchableOpacity><TouchableOpacity activeOpacity={0.85} onPress={()=>{setPublicFamily(f);setFamilyPage('public-detail');}} style={{flex:1,flexDirection:'row',alignItems:'center'}}>{f.dp_url?<Image source={{uri:f.dp_url}} style={{width:62,height:62,borderRadius:12}}/>:<View style={{width:62,height:62,borderRadius:12,backgroundColor:'#E9E2FA',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:26}}>♧</Text></View>}<View style={{flex:1,marginLeft:11,justifyContent:'center'}}><View style={{flexDirection:'row',alignItems:'center'}}><Text numberOfLines={1} style={{fontWeight:'900',fontSize:15,color:'#292433',flexShrink:1}}>{f.name}</Text>{!!f.tag&&<View style={{width:88,height:21,marginLeft:6,justifyContent:'center'}}><FamilyTierTag level={getFamilyLevelName(f)} label={String(f.tag||'').replace(/^#/,'').toUpperCase()} width={88} height={21}/><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} includeFontPadding={false} style={{position:'absolute',left:5,right:5,textAlign:'center',fontSize:9,color:'#fff',fontWeight:'900',paddingHorizontal:2}}>{String(f.tag||'').replace(/^#/ ,'').toUpperCase()}</Text></View>}</View><Text numberOfLines={1} style={{fontSize:11,color:'#888',marginTop:3}}>{f.member_count||0} members · {f.owner_country||'Country unavailable'}</Text><Text numberOfLines={1} ellipsizeMode="tail" style={{fontSize:11,color:'#777',marginTop:4}}>{f.announcement||'No announcement'}</Text></View></TouchableOpacity></View>)}
        <View style={[soft,{marginTop:8}]}><Text style={{fontWeight:'900',color:'#292433'}}>Create a family</Text>{data.permission==='approved'?<Text style={{color:'#666',marginTop:6}}>Your creation permission is approved. Tap ＋ above to create your family.</Text>:data.permission==='pending'?<Text style={{color:'#8A6B2D',marginTop:6}}>Your permission request is awaiting official management approval.</Text>:<><Text style={{color:'#777',marginTop:6,marginBottom:12}}>Creation is available only after official management grants permission.</Text>{btn('Request permission',requestPermission)}</>}</View>
      </>}
      {data.management&&data.permission_requests?.length>0&&<View style={soft}><Text style={{fontWeight:'900',color:'#292433',marginBottom:10}}>Family creation requests</Text>{data.permission_requests.map(r=><View key={r.id} style={{paddingVertical:10,borderTopWidth:1,borderColor:'#ebe8f1'}}><Text style={{fontWeight:'800',color:'#333'}}>{r.display_name||r.email||r.user_id}</Text><Text style={{fontSize:11,color:'#888'}}>TALKZY ID: {r.talkzy_id||'—'}</Text><View style={{flexDirection:'row',gap:8,marginTop:8}}>{btn('Approve',()=>approve(r.id,true))}{btn('Reject',()=>approve(r.id,false))}</View></View>)}</View>}
    </ScrollView>
    {creating&&<View style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(0,0,0,.45)',justifyContent:'flex-end'}}><View style={{backgroundColor:'#fff',borderTopLeftRadius:22,borderTopRightRadius:22,padding:18,maxHeight:'90%'}}><ScrollView keyboardShouldPersistTaps="handled"><View style={{flexDirection:'row',alignItems:'center',marginBottom:14}}><Text style={{fontSize:18,fontWeight:'900',color:'#292433',flex:1}}>Create family</Text><TouchableOpacity onPress={()=>setCreating(false)}><Text style={{fontSize:24,color:'#555'}}>×</Text></TouchableOpacity></View><TouchableOpacity onPress={chooseDp} style={{alignSelf:'center',width:88,height:88,borderRadius:24,backgroundColor:'#EEE9F8',alignItems:'center',justifyContent:'center',overflow:'hidden',marginBottom:14}}>{dp?<Image source={{uri:dp}} style={{width:88,height:88}}/>:<Text style={{fontSize:30}}>＋</Text>}</TouchableOpacity><Text style={{textAlign:'center',color:'#777',marginBottom:14}}>Family picture</Text>
      {[['Family name',name,setName,'Enter family name'],['Family tag',tag,setTag,'Enter short tag']].map(([label,value,setter,placeholder])=><View key={label} style={{marginBottom:12}}><Text style={{fontWeight:'800',color:'#444',marginBottom:5}}>{label}</Text><TextInput value={value} onChangeText={setter} placeholder={placeholder} maxLength={label==='Family name'?40:12} style={{backgroundColor:'#F5F3F8',borderRadius:10,padding:12,color:'#222'}}/></View>)}
      <Text style={{fontWeight:'800',color:'#444',marginBottom:5}}>Announcement</Text><TextInput value={announcement} onChangeText={setAnnouncement} placeholder="Family announcement (optional)" multiline maxLength={500} style={{backgroundColor:'#F5F3F8',borderRadius:10,padding:12,color:'#222',minHeight:86,textAlignVertical:'top'}}/>{btn(busy?'Creating…':'Create family',create,busy)}</ScrollView></View></View>}
    {settingsOpen&&<View style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#fff'}}>
      <View style={{height:56,flexDirection:'row',alignItems:'center',paddingHorizontal:16,borderBottomWidth:1,borderColor:'#eee'}}><TouchableOpacity onPress={()=>setSettingsOpen(false)}><Text style={{fontSize:24,color:'#333'}}>‹</Text></TouchableOpacity><Text style={{fontSize:18,fontWeight:'900',color:'#25222C',flex:1,marginLeft:12}}>Family Settings</Text></View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:16,paddingBottom:32}}>
        <TouchableOpacity onPress={chooseSettingsDp} style={{alignSelf:'center',width:104,height:104,borderRadius:24,backgroundColor:'#EEE9F8',alignItems:'center',justifyContent:'center',overflow:'hidden',marginBottom:8}}>{settingsDp?<Image source={{uri:settingsDp}} style={{width:104,height:104}}/>:<Text style={{fontSize:30}}>＋</Text>}</TouchableOpacity>
        <Text style={{textAlign:'center',color:'#777',marginBottom:20}}>Change family picture</Text>
        <Text style={{fontWeight:'800',color:'#444',marginBottom:5}}>Family name</Text><TextInput value={settingsName} onChangeText={setSettingsName} maxLength={40} placeholder="Enter family name" style={{backgroundColor:'#F5F3F8',borderRadius:10,padding:12,color:'#222',marginBottom:14}}/>
        <Text style={{fontWeight:'800',color:'#444',marginBottom:5}}>Family tagline</Text><TextInput value={settingsTag} onChangeText={setSettingsTag} maxLength={12} placeholder="Enter family tag" style={{backgroundColor:'#F5F3F8',borderRadius:10,padding:12,color:'#222',marginBottom:14}}/>
        <Text style={{fontWeight:'800',color:'#444',marginBottom:5}}>Announcement</Text><TextInput value={settingsAnnouncement} onChangeText={setSettingsAnnouncement} maxLength={500} multiline placeholder="Write family announcement" style={{backgroundColor:'#F5F3F8',borderRadius:10,padding:12,color:'#222',minHeight:110,textAlignVertical:'top',marginBottom:18}}/>
        {btn(busy?'Saving…':'Save Changes',saveSettings,busy)}
      </ScrollView>
    </View>}
  </View>;
}