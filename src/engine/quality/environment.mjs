import {color} from '../3d/material.mjs';
import {loadModel} from '../3d/loader.mjs';
import {flatten,transformPoint} from '../3d/transform.mjs';
import {cameraState} from '../3d/camera.mjs';
const bounded=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(n=>bounded(n,-100,100));
const allowed=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(k=>keys.includes(k));
export function areaLights(p){const list=p.render?.areaLights??[];if(!Array.isArray(list)||list.length>6)throw Error('Invalid area lights');return list.map(l=>{if(!allowed(l,['position','target','width','height','intensity','color'])||!vec(l.position)||!vec(l.target)||Math.hypot(...l.position.map((v,i)=>v-l.target[i]))<.001||!bounded(l.width,.05,30)||!bounded(l.height,.05,30)||!bounded(l.intensity,0,100))throw Error('Invalid area light');color(l.color);return structuredClone(l)})}
export function atmosphere(p){const v=p.render?.atmosphere;if(v===undefined)return null;if(!allowed(v,['color','near','far'])||!bounded(v.near,0,100)||!bounded(v.far,v.near+.01,200))throw Error('Invalid atmosphere');color(v.color);return structuredClone(v)}
export function lightingPreset(name){
 if(name==='studio')return {environmentStrength:.65,exposure:1.05,lights:[{type:'ambient',intensity:.16,color:'#d3e6ff'},{type:'directional',direction:[-3,5,4],intensity:1.45,color:'#fff1dc'},{type:'directional',direction:[4,2,-4],intensity:1.15,color:'#91baff',castsShadow:false}],areaLights:[{position:[-3,4,4],target:[0,0,0],width:3.5,height:5,intensity:4,color:'#fff1de'},{position:[3,2,1],target:[0,0,0],width:2,height:4,intensity:2.2,color:'#a7c9ff'}]};
 if(name==='daylight')return {environmentStrength:.75,exposure:1,lights:[{type:'ambient',intensity:.35,color:'#b3d1ef'},{type:'directional',direction:[-3,2,2],intensity:3.5,color:'#ffdfa9'},{type:'directional',direction:[3,3,-3],intensity:.4,color:'#a3c7ff',castsShadow:false}]};
 throw Error('Unknown lighting preset')
}
export function environmentModel(model,{preset='studio',floorY=-1.3}={}){
 if(!bounded(floorY,-20,20)||!['studio','daylight','plain'].includes(preset))throw Error('Invalid environment');
 const m=structuredClone(model);loadModel(m);
 for(const key of ['env-floor','env-ridge','env-column'])if(Object.hasOwn(m.geometries,key)||Object.hasOwn(m.materials,key)||flatten(m.nodes,0).some(n=>n.id.startsWith('env-')))throw Error('Environment already exists');
 m.geometries['env-floor']=preset==='studio'?{kind:'cyclorama',args:[36,26,5,12,24]}:{kind:'box',args:[preset==='plain'?10:64,.16,preset==='plain'?8:64]};
 m.materials['env-floor']={baseColor:preset==='daylight'?'#343b46':'#263345',roughness:.72,metallic:.06};
 m.nodes.push({id:'env-floor',geometry:'env-floor',material:'env-floor',transform:{ty:floorY-(preset==='studio'?0:.08)}});
 if(preset==='daylight'){
  m.geometries['env-ridge']={kind:'roundedBox',args:[5,3,5,.4,3]};m.materials['env-ridge']={baseColor:'#536478',roughness:.93};
  for(let i=0;i<7;i++)m.nodes.push({id:'env-ridge-'+i,geometry:'env-ridge',material:'env-ridge',transform:{tx:(i-3)*5.4,ty:floorY+1.2+(i%3)*.5,tz:-13-(i%2)*4,ry:i*.35,sx:1.2,sy:1+(i%3)*.35,sz:1.4}})
 }
 loadModel(m);return m
}
export function modelBounds(model,frame=0){const m=loadModel(model),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];for(const n of flatten(m.nodes,frame))for(const v of m.geometries[n.geometry].vertices){const p=transformPoint(n.world,v);for(let i=0;i<3;i++){min[i]=Math.min(min[i],p[i]);max[i]=Math.max(max[i],p[i])}}if(!min.every(Number.isFinite))throw Error('Empty model bounds');const center=min.map((v,i)=>(v+max[i])/2);return {min,max,center,radius:Math.hypot(...max.map((v,i)=>(v-min[i])/2))}}
export function cinematicCamera(model,{shot='orbit',frames=60,aspect=16/9,fov=34,padding=1.2}={}){
 if(!['orbit','dolly','reveal'].includes(shot)||!Number.isInteger(frames)||frames<2||frames>7200||!bounded(aspect,.3,4)||!bounded(fov,15,70)||!bounded(padding,1,3))throw Error('Invalid cinematic camera');
 const b=modelBounds(model),half=Math.atan(Math.tan(fov*Math.PI/360)*Math.min(1,aspect)),radius=b.radius*padding/Math.sin(half),t=(a,z)=>[{frame:0,value:a,ease:'smooth'},{frame:frames-1,value:z,ease:'smooth'}];
 const camera={orbit:true,autoFocus:true,base:{tx:b.center[0],ty:b.center[1],tz:b.center[2],radius,azimuth:.30,elevation:.16,fov,near:.05,far:200},tracks:shot==='orbit'?{azimuth:t(.48,-.32)}:shot==='dolly'?{radius:t(radius*1.18,radius)}:{azimuth:t(.7,.12),elevation:t(.06,.24),radius:t(radius*1.1,radius)}};
 cameraState(camera,0);cameraState(camera,frames-1);return camera
}
