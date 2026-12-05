import React, { useEffect, useRef, useState } from 'react';
import { Modal, SafeAreaView, StatusBar, View, Text, TouchableOpacity, ImageBackground, ScrollView, Alert, useWindowDimensions, Animated, Easing, Platform } from 'react-native';

const GOLD = '#FFD94F';
const FRUITS = ['🍇','🔔','🥭','🍒','🍒','🍒','🍉','🍉','🍇'];
const INITIAL = [['🍇','🔔','🥭'],['🍒','🍒','🍒'],['🍉','🍉','🍇']];
const fmt = n => Number(n || 0).toLocaleString('en-IN');

function RoundButton({label,onPress,style,textStyle,disabled}) {
  return <TouchableOpacity activeOpacity={0.84} disabled={disabled} onPress={onPress} style={[{alignItems:'center',justifyContent:'center',borderRadius:22,borderWidth:3,borderTopColor:'#FFF5B5',borderLeftColor:'#DDBB39',borderRightColor:'#9C6B08',borderBottomColor:'#674500',backgroundColor:'#08B7A6',shadowColor:'#FFE76C',shadowOpacity:0.75,shadowRadius:9,elevation:9},style]}>
    <Text style={[{color:'#FFFCE7',fontWeight:'900',fontSize:23,textShadowColor:'#075B42',textShadowRadius:4},textStyle]}>{label}</Text>
  </TouchableOpacity>;
}

export default function Lucky777Panel({visible,onClose,api}) {
  const {width,height}=useWindowDimensions();
  const compact=width<380;
  const [balance,setBalance]=useState(0);
  const [todayWin,setTodayWin]=useState(0);
  const [win,setWin]=useState(0);
  const [bet,setBet]=useState(100);
  const [grid,setGrid]=useState(INITIAL);
  const [spinning,setSpinning]=useState(false);
  const [auto,setAuto]=useState(false);
  const [muted,setMuted]=useState(false);
  const [history,setHistory]=useState([]);
  const [help,setHelp]=useState(false);
  const [paylines,setPaylines]=useState(5);
  const spinAnim=useRef(new Animated.Value(0)).current;
  const timer=useRef(null);
  const [layoutHeight,setLayoutHeight]=useState(0);
  const scale=layoutHeight?Math.min(1,(height-32)/layoutHeight):1;

  useEffect(()=>{
    let cancelled=false;
    if(!visible||typeof api!=='function') return ()=>{cancelled=true;};
    api('/api/games/lucky-777/state').then(s=>{
      if(cancelled)return;
      setBalance(Number(s?.balance||0)); setTodayWin(Number(s?.today_wins||0));
      setHistory(Array.isArray(s?.history)?s.history:[]);
    }).catch(()=>{});
    return ()=>{cancelled=true;};
  },[visible,api]);

  useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);spinAnim.stopAnimation();},[]);

  const spin=async()=>{
    if(spinning)return;
    if(typeof api!=='function'){Alert.alert('Lucky 777','Secure game connection is unavailable.');return;}
    if(balance<bet){Alert.alert('Not enough coins','Your wallet balance is too low for this bet.');return;}
    setSpinning(true);setWin(0);
    spinAnim.setValue(0);
    Animated.loop(Animated.timing(spinAnim,{toValue:1,duration:260,useNativeDriver:true})).start();
    try{
      const result=await api('/api/games/lucky-777/spin',{method:'POST',body:JSON.stringify({amount:bet,lines:paylines,requestKey:'lucky777-'+Date.now()})});
      const resultGrid=Array.isArray(result?.grid)?result.grid:null;
      if(!resultGrid||resultGrid.length!==3||resultGrid.some(row=>!Array.isArray(row)||row.length!==3)) throw new Error('Lucky 777 spin service is not configured yet.');
      const finalGrid=resultGrid.map(row=>row.map(v=>String(v)));
      setTimeout(()=>setGrid(finalGrid),1500);
      setTimeout(()=>{
        setGrid(finalGrid);setWin(Number(result.payout||0));setBalance(Number(result.balance||0));
        setTodayWin(Number(result.today_wins||0));setSpinning(false);spinAnim.stopAnimation();
        if(result.history_entry)setHistory(old=>[result.history_entry,...old].slice(0,50));
      },1900);
    }catch(e){
      setSpinning(false);spinAnim.stopAnimation();
      Alert.alert('Lucky 777 spin unavailable',e?.message||'The secure Lucky 777 game service is not ready. No result or payout was assumed.');
      try{const s=await api('/api/games/lucky-777/state');setBalance(Number(s?.balance||0));setTodayWin(Number(s?.today_wins||0));}catch(_){}
    }
  };

  const reelShift=spinAnim.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']});
  return <Modal visible={!!visible} animationType="none" presentationStyle="fullScreen" onRequestClose={onClose}>
    <StatusBar barStyle="light-content" backgroundColor="#003D1B"/>
    <SafeAreaView style={{flex:1,backgroundColor:'#003D1B',paddingBottom:Platform.OS==='android'?20:0}}>
      <ImageBackground source={require('./assets/lucky 777 background.png')} resizeMode="stretch" style={{flex:1,overflow:'hidden'}} imageStyle={{width:'100%',height:'100%'}}>
        <View onLayout={e=>{if(!layoutHeight)setLayoutHeight(e.nativeEvent.layout.height)}} style={{flex:1,justifyContent:'space-between',paddingHorizontal:width<380?9:13,paddingTop:6,paddingBottom:7,transform:[{scale}],width:'100%'}}>
          <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginTop:4}}>
            <View style={{backgroundColor:'#004B22',borderColor:GOLD,borderWidth:2,borderRadius:18,paddingHorizontal:14,paddingVertical:6,minWidth:'42%'}}>
              <Text style={{color:'#FFF3A0',fontSize:compact?18:21,fontWeight:'900'}}>🪙 {fmt(balance)}</Text>
            </View>
            <View style={{flexDirection:'row',gap:7}}>
              <RoundButton label="◷" onPress={()=>Alert.alert('Lucky 777 History',history.length?history.slice(0,10).map(h=>String(h.created_at||h.date||'Spin')+'  Win '+fmt(h.win||h.payout)).join('\n'):'No spins recorded yet.')} style={{width:42,height:42,backgroundColor:'#00672D'}} textStyle={{fontSize:21}}/>
              <RoundButton label={muted?'🔇':'🔊'} onPress={()=>setMuted(v=>!v)} style={{width:42,height:42,backgroundColor:'#00672D'}} textStyle={{fontSize:18}}/>
              <RoundButton label="?" onPress={()=>setHelp(true)} style={{width:42,height:42,backgroundColor:'#00672D'}}/>
              <RoundButton label="×" onPress={onClose} style={{width:42,height:42,backgroundColor:'#00672D'}}/>
            </View>
          </View>

          <View style={{flexDirection:'row',alignItems:'center',gap:8,marginTop:7}}>
            <View style={{width:compact?86:105,alignItems:'center'}}>
              <Text style={{fontSize:compact?42:50}}>🏆</Text>
              <Text style={{color:'#FFF3A0',fontWeight:'900',fontSize:compact?12:14}}>99+ RANKING</Text>
            </View>
            <View style={{flex:1,minHeight:105,borderRadius:18,borderWidth:2,borderColor:'#43E58A',backgroundColor:'rgba(0,73,28,0.88)',flexDirection:'row',alignItems:'center',justifyContent:'space-around',paddingHorizontal:5}}>
              {['Player','Player','Player'].map((p,i)=><View key={i} style={{alignItems:'center',flex:1}}>
                <View style={{width:compact?46:56,height:compact?46:56,borderRadius:30,borderWidth:3,borderColor:GOLD,backgroundColor:'#9AB4C5',alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:compact?25:31,color:'#EAF7FF'}}>●</Text></View>
                <Text style={{color:'white',fontWeight:'800',fontSize:compact?10:12,marginTop:4}}>{i===1?'♥ Loves':i===2?'Online':'…'}</Text>
              </View>)}
            </View>
          </View>

          <View style={{flex:1,marginTop:9,marginBottom:8,borderRadius:28,borderWidth:5,borderColor:'#F6C72E',backgroundColor:'#FFF0B8',padding:compact?8:11,justifyContent:'center',shadowColor:'#FFE66A',shadowOpacity:0.9,shadowRadius:13,elevation:12}}>
            <View style={{flex:1,borderRadius:19,borderWidth:3,borderColor:'#B47B12',backgroundColor:'#F8E8BD',overflow:'hidden',justifyContent:'space-around'}}>
              {[0,1,2].map(row=><View key={row} style={{flex:1,flexDirection:'row',alignItems:'stretch'}}>
                {[0,1,2].map(col=><View key={col} style={{flex:1,borderRightWidth:col<2?5:0,borderColor:'#DDA91B',alignItems:'center',justifyContent:'center',backgroundColor:row%2?'#FFF4D5':'#F8E9C8'}}>
                  <Animated.Text style={{fontSize:compact?45:58,transform:spinning?[{rotate:reelShift}]:[],textShadowColor:'#C78B18',textShadowRadius:5}}>{grid[row][col]}</Animated.Text>
                </View>)}
              </View>)}
            </View>
            <View pointerEvents="none" style={{position:'absolute',left:12,right:12,top:'49%',height:5,backgroundColor:'#FF2B83',borderRadius:5,shadowColor:'#FF2B83',shadowOpacity:1,shadowRadius:8,elevation:8}}/>
            <View style={{position:'absolute',left:-2,top:'45%',width:34,height:44,backgroundColor:'#005B2C',borderWidth:2,borderColor:GOLD,borderRadius:9,alignItems:'center',justifyContent:'center'}}><Text style={{color:'white',fontWeight:'900'}}>{paylines}</Text></View>
            <TouchableOpacity onPress={()=>setPaylines(v=>v===5?10:v===10?15:v===15?20:5)} style={{position:'absolute',right:-2,top:'45%',width:34,height:44,backgroundColor:'#005B2C',borderWidth:2,borderColor:GOLD,borderRadius:9,alignItems:'center',justifyContent:'center'}}><Text style={{color:'white',fontWeight:'900'}}>{paylines}</Text></TouchableOpacity>
          </View>

          <View style={{flexDirection:'row',gap:6,marginBottom:8}}>
            {[{label:'BET GEAR',value:fmt(bet)},{label:"TODAY’S WIN",value:fmt(todayWin)},{label:'WIN',value:fmt(win)}].map((x,i)=><View key={x.label} style={{flex:1,minHeight:compact?57:68,borderRadius:13,borderWidth:2,borderColor:GOLD,backgroundColor:'#003F1D',alignItems:'center',justifyContent:'center',paddingHorizontal:3}}>
              <Text style={{color:'#FFF3A0',fontWeight:'900',fontSize:compact?10:13}}>{x.label}</Text>
              <Text numberOfLines={1} adjustsFontSizeToFit style={{color:'#FFE45C',fontSize:compact?17:22,fontWeight:'900'}}>{x.value}</Text>
            </View>)}
          </View>

          <View style={{flexDirection:'row',gap:6,alignItems:'center',justifyContent:'space-between',marginBottom:4}}>
            <RoundButton label="BET\n−" onPress={()=>setBet(v=>Math.max(1,v-10))} disabled={spinning} style={{flex:1,height:compact?72:88}} textStyle={{fontSize:compact?18:22,lineHeight:25}}/>
            <RoundButton label="BET\n+" onPress={()=>setBet(v=>Math.min(100000,v+10))} disabled={spinning} style={{flex:1,height:compact?72:88}} textStyle={{fontSize:compact?18:22,lineHeight:25}}/>
            <RoundButton label={auto?'AUTO ON':'AUTO'} onPress={()=>setAuto(v=>!v)} disabled={spinning} style={{flex:1,height:compact?72:88}} textStyle={{fontSize:compact?16:20}}/>
            <RoundButton label={spinning?'...':'SPIN'} onPress={spin} disabled={spinning} style={{flex:1.35,height:compact?82:98,backgroundColor:'#D82B13',borderRadius:27}} textStyle={{fontSize:compact?23:30}}/>
          </View>
        </View>
        {help&&<View style={{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'rgba(0,0,0,0.72)',justifyContent:'center',padding:20}}>
          <View style={{backgroundColor:'#004D25',borderWidth:2,borderColor:GOLD,borderRadius:18,padding:18}}>
            <Text style={{color:'#FFF3A0',fontSize:19,fontWeight:'900',marginBottom:10}}>Lucky 777 Rules</Text>
            <Text style={{color:'white',fontSize:13,lineHeight:20}}>Select your bet and paylines, then press SPIN. Winning combinations and payouts are confirmed by the secure game server.</Text>
            <TouchableOpacity onPress={()=>setHelp(false)} style={{alignSelf:'flex-end',padding:10}}><Text style={{color:GOLD,fontWeight:'900'}}>CLOSE</Text></TouchableOpacity>
          </View>
        </View>}
      </ImageBackground>
    </SafeAreaView>
  </Modal>;
}
