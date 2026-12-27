import React from 'react';
import { View, StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

const html='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#061522}.glow{position:absolute;border-radius:50%;filter:blur(2px)}.a{width:310px;height:310px;top:-145px;left:-105px;background:rgba(24,143,190,.24)}.b{width:260px;height:260px;top:28%;right:-150px;background:rgba(54,91,190,.20)}.c{width:300px;height:300px;bottom:-190px;left:18%;background:rgba(25,172,177,.16)}.line{position:absolute;height:1px;background:rgba(105,218,244,.16)}.l1{width:145%;top:18%;left:-18%;transform:rotate(-17deg)}.l2{width:118%;top:43%;left:-8%;transform:rotate(11deg);opacity:.8}.l3{width:132%;top:69%;left:-15%;transform:rotate(-9deg);opacity:.9}.vline{position:absolute;width:1px;background:rgba(105,218,244,.08)}.v1{height:68%;top:8%;left:23%;transform:rotate(24deg)}.v2{height:74%;top:22%;right:19%;transform:rotate(-21deg)}.shade{position:absolute;inset:0;background:rgba(1,8,18,.24)}</style></head><body><div class="glow a"></div><div class="glow b"></div><div class="glow c"></div><div class="line l1"></div><div class="line l2"></div><div class="line l3"></div><div class="vline v1"></div><div class="vline v2"></div><div class="shade"></div></body></html>';

export default function HtmlRoomAmbientBackground(){
 return <View pointerEvents="none" style={StyleSheet.absoluteFillObject}><WebView source={{html}} originWhitelist={['*']} javaScriptEnabled={false} domStorageEnabled={false} scrollEnabled={false} bounces={false} overScrollMode="never" setSupportMultipleWindows={false} backgroundColor="transparent" androidLayerType="software" style={styles.web}/></View>;
}
const styles=StyleSheet.create({web:{flex:1,backgroundColor:'transparent'}});
