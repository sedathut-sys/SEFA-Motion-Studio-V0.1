import {validateTimeline} from '../engine/timeline/project.mjs';
import {assetProbe} from './asset-probe.mjs';
import {blenderProbe} from './blender-probe.mjs';
import {timelineProbe} from './timeline-probe.mjs';
import {generateMusic,effectEvent} from '../engine/audio/music.mjs';
const obj=(type,props)=>({kind:'object',type,props});
const clip=(id,asset,start,end,base={},tracks)=>({id,asset,start,end,base,...(tracks?{tracks}:{})});
const layer=(id,...clips)=>({id,clips});
const key=(a,b,n)=>[{frame:0,value:a},{frame:n,value:b}];
const title=text=>obj('kineticText',{text,style:{size:42,color:'#e8f4ff',tracking:1},motion:{preset:'rise',unit:'letter',duration:10,stagger:1}});
const label=text=>obj('text',{text,size:18,color:'#9db5ce'});
export function productionProbe(){
 const three=JSON.parse(JSON.stringify(assetProbe().assets.display.props));three.render.width=704;three.render.height=396;three.camera.tracks={azimuth:key(.30,.65,35)};
 const old=JSON.parse(JSON.stringify(blenderProbe().assets.model.props));old.backend='blender';old.sourceHold=12;
 const legacy=JSON.parse(JSON.stringify(timelineProbe.assets.model.props));legacy.backend='legacy';legacy.render.width=300;legacy.render.height=240;
 return validateTimeline({schemaVersion:1,id:'ProductionAcceptance',width:960,height:540,fps:30,durationInFrames:90,assets:{
  hero:obj('model3d',three),legacy:obj('model3d',legacy),cycles:obj('model3d',old),
  fx:timelineProbe.assets.fx,rig:timelineProbe.assets.rig,logo:timelineProbe.assets.logo,
  first:title('FORM & MATERIAL'),second:title('LIGHT & MOTION'),third:title('SEFA MOTION STUDIO'),
  small1:label('01 / REALTIME 3D'),small2:label('02 / MULTI-ENGINE COMPOSITION'),small3:label('03 / REUSABLE PRODUCTION'),
  rule:obj('rect',{width:820,height:2,color:'#36536c'}),
  music:{kind:'audio',score:generateMusic({duration:3,bpm:120,seed:92})},
  accent:{kind:'audio',score:{duration:1,sampleRate:48000,tracks:[{id:'fx',events:[effectEvent('whoosh',0,{duration:.55,gain:.42}),effectEvent('chime',.45,{duration:.5,gain:.35})]}]}}
 },scenes:[
  {id:'product',start:0,end:36,background:'#111a27',layers:[layer('model',clip('hero','hero',0,36,{x:480,y:265,scale:1.03})),layer('type',clip('title','first',0,36,{x:480,y:60}),clip('label','small1',0,36,{x:480,y:485}),clip('line','rule',0,36,{x:480,y:105}))]},
  {id:'lighting',start:30,end:66,transition:{type:'dissolve',frames:6},background:'#121d2b',layers:[layer('cycles',clip('still','cycles',0,36,{x:310,y:272,scale:.48},{x:key(295,325,35)})),layer('legacy',clip('model','legacy',0,36,{x:755,y:260,scale:.85})),layer('fx',clip('energy','fx',0,36,{x:755,y:260,opacity:.35,scale:.65})),layer('type',clip('title','second',0,36,{x:480,y:60}),clip('label','small2',0,36,{x:480,y:485}),clip('line','rule',0,36,{x:480,y:105}))]},
  {id:'brand',start:60,end:90,transition:{type:'dissolve',frames:6},background:'#0a1625',layers:[layer('rig',clip('rig','rig',0,30,{x:300,y:255,scale:1.15})),layer('logo',clip('mark','logo',0,30,{x:660,y:250,scale:1.7},{scale:key(1.1,1.7,26)})),layer('type',clip('title','third',0,30,{x:480,y:70}),clip('label','small3',0,30,{x:480,y:485}),clip('line','rule',0,30,{x:480,y:115}))]}
 ],audioTracks:[{id:'music',gain:.72,clips:[{id:'bed',asset:'music',start:0,end:90,fadeOut:10}]},{id:'effects',gain:.6,clips:[{id:'a',asset:'accent',start:30,end:60},{id:'b',asset:'accent',start:60,end:90,fadeOut:6}]}]});
}
