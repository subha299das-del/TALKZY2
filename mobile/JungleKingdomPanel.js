import React, { useEffect, useMemo, useState } from 'react';
import { Modal, SafeAreaView, StatusBar, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';

const ANIMALS = [
  { name:'Lion', emoji:'🦁', multiplier:45 }, { name:'Rabbit', emoji:'🐰', multiplier:5 },
  { name:'Monkey', emoji:'🐵', multiplier:5 }, { name:'Sheep', emoji:'🐑', multiplier:5 },
  { name:'Horse', emoji:'🐴', multiplier:5 }, { name:'Wolf', emoji:'🐺', multiplier:10 },
  { name:'Bear', emoji:'🐻', multiplier:15 }, { name:'Tiger', emoji:'🐯', multiplier:25 }
];
const COINS = [1000,5000,10000,50000,100000];
const coinLabel = n => n >= 1000 ? (n/1000)+'K' : String(n);

export default function JungleKingdomPanel({ visible, onClose }) {
 const {width,height}=useWindowDimensions();
 const [mode,setMode]=useState('Basic'), [coin,setCoin]=useState(1000), [bets,setBets]=useState({});
 const [seconds,setSeconds]=useState(20), [sound,setSound]=useState(true), [page,setPage]=useState('game'), [help,setHelp]=useState(false);
 useEffect(()=>{ if(!visible||page!=='game') return; setSeconds(20); const t=setInterval(()=>setSeconds(v=>v>0?v-1:0),1000); return()=>clearInterval(t); },[visible,page]);
 useEffect(()=>{if(!visible){setBets({});setPage('game');setHelp(false);}},[visible]);
 const total=useMemo(()=>Object.values(bets).reduce((a,b)=>a+b,0),[bets]);
 const d=Math.min(width-22,height*.56,570), c=d/2, r=d*.355, tile=Math.max(65,Math.min(100,d*.205));
 const pos=ANIMALS.map((a,i)=>{const q=2*Math.PI*i/8-Math.PI/2;return {left:c+Math.cos(q)*r-tile/2,top:c+Math.sin(q)*r-tile/2};});
 const bet=name=>{if(seconds>0)setBets(old=>({...old,[name]:(old[name]||0)+coin}));};
 return <Modal visible={visible} animationType="fade" onRequestClose={onClose} statusBarTranslucent>
  <SafeAreaView style={{flex:1,backgroundColor:'#10185B'}}><StatusBar barStyle="light-content" backgroundColor="#10185B"/>
   <View style={{flex:1,backgroundColor:'#172B83',paddingTop:5}}>
    <View style={{height:52,marginHorizontal:10,borderRadius:15,borderWidth:2,borderColor:'#8797E7',backgroundColor:'#101B59',flexDirection:'row',alignItems:'center',justifyContent:'space-around'}}>
     <Text style={{color:'#FFD84D',fontSize:25}}>🪙</Text><Text style={{color:'white',fontSize:17,fontWeight:'900'}}>JUNGLE KINGDOM</Text>
     <TouchableOpacity onPress={()=>setPage('history')}><Text style={{color:'white',fontSize:23}}>◷</Text></TouchableOpacity>
     <TouchableOpacity onPress={()=>setSound(v=>!v)}><Text style={{color:'white',fontSize:21}}>{sound?'🔊':'🔇'}</Text></TouchableOpacity>
     <TouchableOpacity onPress={()=>setHelp(true)}><Text style={{color:'white',fontSize:23}}>?</Text></TouchableOpacity>
     <TouchableOpacity onPress={onClose}><Text style={{color:'white',fontSize:27}}>×</Text></TouchableOpacity>
    </View>
    <View style={{alignSelf:'center',marginTop:10,flexDirection:'row',borderRadius:30,borderWidth:2,borderColor:'#A9B7FF',backgroundColor:'#273B91',padding:4}}>
     {['Basic','Advanced'].map(v=><TouchableOpacity key={v} onPress={()=>setMode(v)} style={{paddingVertical:9,paddingHorizontal:25,borderRadius:26,backgroundColor:mode===v?'#FFC928':'transparent'}}><Text style={{color:mode===v?'#713C13':'white',fontSize:17,fontWeight:'900'}}>{v}</Text></TouchableOpacity>)}
    </View>
    {page==='game'?<View style={{flex:1,alignItems:'center',justifyContent:'center'}}>
     <View style={{width:d,height:d,maxHeight:height*.59,position:'relative'}}>
      <View style={{position:'absolute',left:c-r*.14,top:c-r*.14,width:r*.28,height:r*.28,borderRadius:999,backgroundColor:'#8B51D6',borderWidth:5,borderColor:'#F6C84A',alignItems:'center',justifyContent:'center',zIndex:1}}><Text style={{color:'white',fontSize:11,fontWeight:'900'}}>BET TIME</Text><Text style={{color:'white',fontSize:27,fontWeight:'900'}}>{seconds}s</Text></View>
      {ANIMALS.map((a,i)=><TouchableOpacity key={a.name} onPress={()=>bet(a.name)} style={{position:'absolute',left:pos[i].left,top:pos[i].top,width:tile,minHeight:tile*1.12,borderRadius:17,borderWidth:3,borderColor:bets[a.name]?'#FFF37A':'#E7B84D',backgroundColor:'#FFF0C8',alignItems:'center',justifyContent:'center',padding:3,elevation:8}}>
       <Text style={{fontSize:tile*.48}}>{a.emoji}</Text><Text style={{color:'#59310D',fontSize:10,fontWeight:'900'}}>{a.name}</Text>
       <View style={{backgroundColor:'#F4A900',borderRadius:18,borderWidth:2,borderColor:'#FFE47A',paddingHorizontal:9,paddingVertical:2}}><Text style={{color:'white',fontSize:16,fontWeight:'900'}}>×{a.multiplier}</Text></View>
       {!!bets[a.name]&&<Text style={{color:'#3A247C',fontSize:9,fontWeight:'900'}}>{coinLabel(bets[a.name])}</Text>}
      </TouchableOpacity>)}
     </View>
     <View style={{width:'100%',paddingHorizontal:13}}>
      <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
       <View style={{alignItems:'center'}}><Text style={{fontSize:26}}>🥗</Text><Text style={{backgroundColor:'#FFD33C',color:'#5B3510',paddingHorizontal:14,paddingVertical:4,borderRadius:18,fontWeight:'900'}}>Salad</Text></View>
       <View style={{flex:1,marginHorizontal:6,borderRadius:22,borderWidth:3,borderColor:'#A987FF',backgroundColor:'#49249D',padding:8,flexDirection:'row',justifyContent:'space-between'}}><Text style={{color:'white',fontWeight:'900'}}>TODAY'S WIN</Text><Text style={{color:'#FFE83D',fontWeight:'900'}}>—</Text></View>
       <View style={{alignItems:'center'}}><Text style={{fontSize:26}}>🥩</Text><Text style={{backgroundColor:'#FFD33C',color:'#5B3510',paddingHorizontal:14,paddingVertical:4,borderRadius:18,fontWeight:'900'}}>Meat</Text></View>
      </View>
      <View style={{marginTop:5,padding:6,borderRadius:17,borderWidth:2,borderColor:'#A99AFF',backgroundColor:'#43269C',flexDirection:'row',justifyContent:'space-between'}}>
       {COINS.map((v,i)=><TouchableOpacity key={v} onPress={()=>setCoin(v)} style={{width:'18%',aspectRatio:1.12,borderRadius:999,borderWidth:coin===v?4:2,borderColor:coin===v?'#FFF06A':'#19235D',backgroundColor:['#1BB94E','#1499D8','#E77713','#D63A31','#B52BC2'][i],alignItems:'center',justifyContent:'center'}}><Text style={{color:'white',fontSize:13,fontWeight:'900'}}>{coinLabel(v)}</Text></TouchableOpacity>)}
      </View>
      <Text style={{color:'white',textAlign:'center',fontWeight:'900',marginTop:4}}>Selected bets: {coinLabel(total)}</Text>
     </View>
    </View>:<View style={{flex:1,alignItems:'center',justifyContent:'center',padding:24}}><Text style={{color:'white',fontSize:21,fontWeight:'900'}}>JUNGLE KINGDOM HISTORY</Text><Text style={{color:'#D9DFFF',marginTop:10}}>Round records will appear here after backend integration.</Text><TouchableOpacity onPress={()=>setPage('game')} style={{marginTop:18,backgroundColor:'#FFC928',paddingHorizontal:28,paddingVertical:11,borderRadius:20}}><Text style={{color:'#603A10',fontWeight:'900'}}>GAME</Text></TouchableOpacity></View>}
    <Modal visible={help} transparent animationType="fade" onRequestClose={()=>setHelp(false)}><View style={{flex:1,backgroundColor:'#000000BB',justifyContent:'center',padding:22}}><View style={{backgroundColor:'#1D246C',borderRadius:18,borderWidth:2,borderColor:'#E7C45B',padding:18}}><Text style={{color:'white',fontSize:19,fontWeight:'900',marginBottom:8}}>JUNGLE KINGDOM</Text>{ANIMALS.map(a=><Text key={a.name} style={{color:'white',marginVertical:2}}>{a.name} ×{a.multiplier}</Text>)}<Text style={{color:'white',marginTop:8}}>Salad and Meat are special-result visuals, not animal betting tiles.</Text><TouchableOpacity onPress={()=>setHelp(false)} style={{alignSelf:'center',marginTop:14,backgroundColor:'#FFC928',borderRadius:18,paddingHorizontal:24,paddingVertical:9}}><Text style={{color:'#603A10',fontWeight:'900'}}>CLOSE</Text></TouchableOpacity></View></View></Modal>
   </View>
  </SafeAreaView>
 </Modal>;
}
