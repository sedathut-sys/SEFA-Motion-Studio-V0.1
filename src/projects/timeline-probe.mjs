import {validateTimeline,saveProject,loadProject,editProject} from '../engine/timeline/project.mjs';
import {generateMusic,effectEvent} from '../engine/audio/music.mjs';
const light=[{type:'ambient',intensity:.55},{type:'directional',direction:[-1,2,1],color:'#dcefff',intensity:3}];
const model={geometries:{body:{kind:'box',args:[1.4,1.4,1.4]},orb:{kind:'sphere',args:[.38,16,10]}},materials:{blue:{baseColor:'#61b7df',metallic:.5,roughness:.3},gold:{baseColor:'#e9af57',metallic:.65,roughness:.3}},nodes:[{id:'core',geometry:'body',material:'blue',tracks:{ry:[{frame:0,value:0},{frame:65,value:2}]},children:[{id:'orb',geometry:'orb',material:'gold',transform:{ty:1.05}}]}]};
const frame=(shift=0)=>({width:12,height:8,pixels:Array.from({length:96},(_,i)=>{const x=i%12,y=Math.floor(i/12),v=(x+y+shift)%5<2;return v?[34,95,126,255]:[15,37,55,255]}).flat()});
const clip=(id,asset,start,end,base={},more={})=>({id,asset,start,end,base,...more});
const layer=(id,...clips)=>({id,clips});
const object=(type,props)=>({kind:'object',type,props});
const p={schemaVersion:1,id:'TimelineProbe',width:640,height:360,fps:30,durationInFrames:120,assets:{
image:{kind:'image',...frame()},video:{kind:'sequence',frameRate:2,frames:[frame(1),frame(2),frame(3),frame(4),frame(0)]},
title:object('kineticText',{text:'TEK ZAMAN ÇİZELGESİ',style:{size:34,color:'#e8f7ff'},motion:{preset:'rise',unit:'letter',duration:12,stagger:1}}),
caption:object('text',{text:'MODEL • FX • TYPE • AUDIO',size:17,color:'#9bcbe3'}),
model:object('model3d',{model,camera:{orbit:true,base:{radius:5.5,elevation:.25,fov:35},tracks:{azimuth:[{frame:0,value:-.5},{frame:65,value:.8}]}},render:{width:230,height:180,lights:light,shadows:false}}),
fx:object('presetFX',{preset:'energy',options:{seed:18},projection:{scale:.65}}),
rig:object('rig3d',{model:{...model,nodes:[]},joints:[{id:'root',offset:[0,0,0]},{id:'arm',parent:'root',offset:[0,.85,0]}],attachments:[{id:'a',joint:'root',geometry:'body',material:'blue',transform:{sx:.35,sy:.65,sz:.35,ty:.45}},{id:'b',joint:'arm',geometry:'orb',material:'gold',transform:{ty:.55}}],motion:{id:'swing',duration:2,loop:true,channels:{arm:{rotation:[{time:0,value:[0,0,0,1]},{time:1,value:[0,0,.70710678,.70710678]},{time:2,value:[0,0,0,1]}]}}},camera:{base:{pz:4.7,py:1,ty:.7,fov:36}},render:{width:230,height:180,lights:light,shadows:false}}),
logo:object('vectorLogo',{logo:{width:100,height:70,shapes:[{type:'polygon',color:'#5edcf0',points:[[0,35],[35,0],[57,0],[22,35],[57,70],[35,70]]},{type:'polygon',color:'#e0f6ff',points:[[43,35],[78,0],[100,0],[65,35],[100,70],[78,70]]}]},motion:{preset:'reveal',duration:20}}),
final:object('kineticText',{text:'SEFA MOTION STUDIO',style:{size:26,color:'#e8f7ff',tracking:1},motion:{preset:'pop',unit:'letter',duration:14,stagger:1}}),
music:{kind:'audio',score:generateMusic({duration:4,bpm:120,seed:71})},accent:{kind:'audio',score:{duration:1,sampleRate:48000,tracks:[{id:'accent',events:[effectEvent('whoosh',0,{duration:.6,gain:.6}),effectEvent('chime',.45,{duration:.55,gain:.5})]}]}}
},scenes:[
{id:'intro',start:0,end:66,background:'#0b1523',layers:[layer('image',clip('plate','image',0,66,{x:320,y:180,opacity:.35},{displayWidth:640,displayHeight:360})),layer('objects',clip('hero','model',0,66,{x:320,y:190,scale:1.2})),layer('fx',clip('energy','fx',8,66,{x:320,y:190,opacity:.55})),layer('text',clip('title','title',0,66,{x:320,y:48}),clip('caption','caption',0,66,{x:320,y:322}))]},
{id:'outro',start:54,end:120,transition:{type:'dissolve',frames:12},background:'#0a1626',layers:[layer('video',clip('animated-plate','video',0,66,{x:320,y:180,opacity:.45},{displayWidth:640,displayHeight:360})),layer('rig',clip('arm','rig',0,66,{x:190,y:174,scale:1.2})),layer('logo',clip('mark','logo',0,66,{x:450,y:174,scale:1.3})),layer('text',clip('end-title','final',0,66,{x:320,y:305}))]}],
audioTracks:[{id:'music',gain:.8,clips:[{id:'music-clip',asset:'music',start:0,end:120,fadeOut:8}]},{id:'fx',gain:.7,clips:[{id:'transition',asset:'accent',start:54,end:84,fadeOut:3}]}]};
export const timelineProbe=loadProject(saveProject(editProject(validateTimeline(p),{type:'setKeyframe',scene:'outro',layer:'logo',clipId:'mark',property:'scale',key:{frame:0,value:.75}})));
