import React from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';

const RULES = [
  'Each round has 37 seconds for betting, followed by a 10-second drawing animation and a 5-second result display.',
  'The round number and daily winnings reset at midnight India Standard Time (IST).',
  'The eight animal symbols are the only bettable choices. Salad and Meat are special-result displays, never betting tiles.',
  'Salad is a special VEG result, never a bettable option. If Salad wins, accepted bets on Rabbit, Monkey, Sheep and Horse win; bets on Lion, Tiger, Bear and Wolf lose.',
  'Meat is a special NON-VEG result, never a bettable option. If Meat wins, accepted bets on Lion, Tiger, Bear and Wolf win; bets on Rabbit, Monkey, Sheep and Horse lose.',
  'The winning result appears in the result popup and the recent winning symbols section. Animal and special-result selection is controlled by the Jungle Kingdom round rules.',
  'Choose a coin amount, then tap any animal symbol to place a bet.',
  'You can bet on multiple symbols and add repeated bets to the same symbol.',
  'The amount shown on an animal cabin is the total of your accepted bets on that symbol.',
  'Rounds and winner selection are shared across all users. Your stake is deducted from your main TALKZY wallet immediately after the server accepts the bet.',
  'If your selected animal wins, your accepted bet amount multiplied by that animal’s displayed multiplier is credited automatically to your main TALKZY wallet. Losing bets are not refunded.',
  'All wallet deductions and winning payouts are processed once by the server; duplicate requests cannot charge or pay the same bet twice.'
];
const MULTIPLIERS = [['Lion',45],['Rabbit',5],['Monkey',5],['Tiger',25],['Sheep',5],['Bear',15],['Wolf',10],['Horse',5]];
const fmt = value => Number(value || 0).toLocaleString('en-IN');
const dateLabel = value => value ? new Date(value).toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:true,timeZone:'Asia/Kolkata'}) : '';

function PanelCard({ children }) {
  return <View style={{marginBottom:10,padding:12,borderWidth:1.3,borderColor:'#66D943',borderRadius:15,backgroundColor:'#174F22',shadowColor:'#000',shadowOpacity:0.18,shadowRadius:7,elevation:3}}>{children}</View>;
}
function Empty({ children }) {
  return <PanelCard><Text style={{color:'#D8F8C7',fontSize:12,textAlign:'center',lineHeight:19,paddingVertical:15}}>{children}</Text></PanelCard>;
}
function Action({ label, onPress, disabled }) {
  return <TouchableOpacity onPress={onPress} disabled={disabled} activeOpacity={0.8} style={{alignSelf:'center',marginTop:9,marginBottom:5,paddingHorizontal:22,paddingVertical:11,borderWidth:1,borderColor:'#7CFC00',borderRadius:11,backgroundColor:'#1D6E2A',opacity:disabled?0.6:1}}><Text style={{color:'#E6FFD2',fontSize:12,fontWeight:'900'}}>{label}</Text></TouchableOpacity>;
}

export default function HtmlJungleKingdomInfo({
  section='rules', historyRows=[], historyLoading=false, historyError='',
  historyHasMore=false, topWinners=[], topWinnersLoading=false,
  topWinnersError='', onLoadMore, onRefresh, onRetryHistory
}) {
  return (
    <View style={{width:'100%',paddingHorizontal:12,paddingTop:12,paddingBottom:20}}>
      {section === 'rules' && <>
        <Text style={{color:'#E6FFD2',fontSize:18,fontWeight:'900',textAlign:'center',marginBottom:12}}>JUNGLE KINGDOM RULES</Text>
        <PanelCard>
          {RULES.map((rule,index)=><View key={index} style={{flexDirection:'row',alignItems:'flex-start',marginBottom:11}}>
            <Text style={{width:23,color:'#7CFC00',fontSize:12,fontWeight:'900'}}>{index+1}.</Text>
            <Text style={{flex:1,color:'#F2FFE8',fontSize:12,lineHeight:18}}>{rule}</Text>
          </View>)}
          <View style={{height:1,backgroundColor:'#66D943',opacity:0.55,marginVertical:7}}/>
          <Text style={{color:'#7CFC00',fontSize:14,fontWeight:'900',marginBottom:7}}>SYMBOL PAYOUT MULTIPLIERS</Text>
          {MULTIPLIERS.map(([name,multiplier])=><View key={name} style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:8,borderBottomWidth:1,borderBottomColor:'#66D94355'}}>
            <Text style={{color:'#F2FFE8',fontSize:13}}>{name}</Text>
            <Text style={{color:'#D8FFC4',fontSize:13,fontWeight:'900'}}>{multiplier}×</Text>
          </View>)}
        </PanelCard>
      </>}

      {section === 'history' && <>
        <Text style={{color:'#E6FFD2',fontSize:18,fontWeight:'900',textAlign:'center',marginBottom:12}}>GAME HISTORY</Text>
        {historyLoading && historyRows.length===0 ? <Empty>Loading your history…</Empty> :
         historyError && historyRows.length===0 ? <><Empty>{historyError}</Empty><Action label="RETRY" onPress={onRetryHistory} disabled={historyLoading}/></> :
         historyRows.length===0 ? <Empty>NO COMPLETED BET ROUNDS YET{'\n\n'}Your completed Jungle Kingdom rounds and bets will appear here.</Empty> :
         historyRows.map((row,index)=><PanelCard key={String(row.round_number||index)+'-'+index}>
           <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:8,marginBottom:8}}>
             <Text style={{color:'#E6FFD2',fontSize:14,fontWeight:'900'}}>ROUND #{row.round_number ?? '—'}</Text>
             <Text style={{color:'#D8F8C7',fontSize:10}}>{dateLabel(row.started_at)}</Text>
           </View>
           {(Array.isArray(row.bets)?row.bets:[]).map((bet,betIndex)=><View key={String(bet.animal||'animal')+'-'+betIndex} style={{flexDirection:'row',justifyContent:'space-between',paddingVertical:5,borderBottomWidth:1,borderBottomColor:'#66D94344'}}>
             <Text style={{color:'#F2FFE8',fontSize:12}}>{bet.animal}</Text>
             <Text style={{color:'#D8FFC4',fontSize:12,fontWeight:'800'}}>{fmt(bet.amount)} coins</Text>
           </View>)}
           <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginTop:8}}>
             <Text style={{color:'#D8F8C7',fontSize:12,flex:1}}>Winning result: <Text style={{color:'#E6FFD2',fontWeight:'900'}}>{row.winning_animal||'Pending'}</Text></Text>
             {Number(row.winning_amount)>0 ? <Text style={{color:'#B8F2C8',fontSize:12,fontWeight:'900'}}>Won {fmt(row.winning_amount)}</Text> : null}
           </View>
         </PanelCard>)}
        {historyError && historyRows.length>0 ? <Text style={{color:'#FFD4C8',textAlign:'center',padding:8}}>{historyError}</Text> : null}
        {historyHasMore ? <Action label={historyLoading?'LOADING…':'LOAD MORE'} onPress={onLoadMore} disabled={historyLoading}/> : null}
      </>}

      {section === 'top' && <>
        <Text style={{color:'#E6FFD2',fontSize:18,fontWeight:'900',textAlign:'center',marginBottom:4}}>TODAY’S TOP WINNERS</Text>
        <Text style={{color:'#D8F8C7',fontSize:10,textAlign:'center',marginBottom:12}}>DAILY RANKING · RESETS AT 00:00 IST</Text>
        {topWinnersLoading && topWinners.length===0 ? <Empty>Loading today’s winners…</Empty> :
         topWinners.length===0 ? <Empty>{topWinnersError || 'No winners yet today'}</Empty> :
         topWinners.map((winner,index)=><View key={winner.user_id||index} style={{flexDirection:'row',alignItems:'center',gap:9,marginBottom:9,padding:10,borderWidth:1.2,borderColor:index===0?'#B8FF70':'#66D943',borderRadius:14,backgroundColor:'#174F22'}}>
           <Text style={{width:24,color:'#B8FF70',fontSize:16,fontWeight:'900'}}>{winner.rank||index+1}</Text>
           {winner.avatar_url ? <Image source={{uri:winner.avatar_url}} style={{width:42,height:42,borderRadius:21,borderWidth:1,borderColor:'#7CFC00',backgroundColor:'#278E35'}}/> :
             <View style={{width:42,height:42,borderRadius:21,borderWidth:1,borderColor:'#7CFC00',backgroundColor:'#278E35',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#F2FFE8',fontWeight:'900'}}>{String(winner.display_name||'P').slice(0,2).toUpperCase()}</Text></View>}
           <View style={{flex:1,minWidth:0}}>
             <Text numberOfLines={1} style={{color:'#F2FFE8',fontSize:13,fontWeight:'900'}}>{winner.display_name||'Player'}</Text>
             <Text style={{color:'#D8F8C7',fontSize:10,marginTop:3}}>ID: {winner.talkzy_id||'—'}</Text>
           </View>
           <Text style={{color:'#D8FFC4',fontSize:11,fontWeight:'900'}}>{fmt(winner.coins)} coins</Text>
         </View>)}
        {topWinnersError && topWinners.length>0 ? <Text style={{color:'#FFD4C8',textAlign:'center',padding:8}}>{topWinnersError}</Text> : null}
        <Action label={topWinnersLoading?'LOADING…':'REFRESH'} onPress={onRefresh} disabled={topWinnersLoading}/>
      </>}
    </View>
  );
}
