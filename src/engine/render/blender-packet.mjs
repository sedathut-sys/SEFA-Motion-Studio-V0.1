import {areaLights,atmosphere} from '../quality/environment.mjs';
import {studioLook} from '../quality/look.mjs';
import {loadModel} from '../3d/loader.mjs';
import {flatten} from '../3d/transform.mjs';
import {cameraState} from '../3d/camera.mjs';
import {lightAt3D,linearColor} from '../3d/lights.mjs';
import {timelineAt,activeClips,validateTimeline} from '../timeline/project.mjs';
import {backendId} from './session.mjs';
export const BLENDER_VERSION='4.5.16';
export const BLENDER_PACKET_VERSION=1;
export function canonical(v){
 if(v===null||typeof v!=='object')return JSON.stringify(v);
 if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
 return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
}
export function buildBlenderPacket(p,frame){
 if(!Number.isInteger(frame)||frame<0)throw Error('Invalid source frame');
 if(p.glbBase64||!p.model)throw Error('Blender C requires a SEFA model; GLB conversion not supported yet');
 const m=loadModel(p.model),r=p.render||{},b=r.blender||{},width=r.width??640,height=r.height??360,samples=b.samples??24;
 if(![width,height,samples].every(Number.isInteger)||width<1||height<1||width*height>8294400||samples<1||samples>256)throw Error('Invalid Cycles settings');
 const environmentStrength=r.environmentStrength??.6,exposure=r.exposure??1;
 if(!Number.isFinite(environmentStrength)||environmentStrength<0||!Number.isFinite(exposure)||exposure<=0)throw Error('Invalid environment/exposure');
 const look=studioLook(p),areas=areaLights(p);if(atmosphere(p))throw Error('Distance fog currently requires Three.js');
 const geometry=Object.fromEntries(Object.entries(m.geometries).map(([k,g])=>[k,{...g,kind:p.model.geometries[k].kind,args:p.model.geometries[k].args||[]}]));
 const materials=Object.fromEntries(Object.entries(m.materials).map(([k,v])=>[k,{...v,linear:linearColor(v.baseColor)}]));
 const textures=Object.fromEntries(Object.entries(m.textures).map(([k,t])=>[k,{...t,linear:t.colors.map(linearColor)}]));
 return {...(areas.length?{areaLights:areas.map(a=>({...a,linear:linearColor(a.color)}))}:{}),...(look?{studioLook:look}:{}),schemaVersion:BLENDER_PACKET_VERSION,blenderVersion:BLENDER_VERSION,frame,width,height,samples,environmentStrength,exposure,geometry,materials,textures,nodes:flatten(m.nodes,frame),camera:cameraState(p.camera||{},frame,m.nodes),lights:(r.lights||[]).map(l=>({...lightAt3D(l,frame),castsShadow:r.shadows!==false&&l.castsShadow!==false}))};
}
export function blenderRequests(project,frames){
 validateTimeline(project);const result=new Map();
 for(const frame of frames){const t=timelineAt(project,frame);
  for(const [s,local] of [[t.current,t.local],...(t.previous?[[t.previous,t.previousLocal]]:[])]){
   for(const {clip,source} of activeClips(s.layers,local)){const a=project.assets[clip.asset];
    if(a.kind!=='object'||a.type!=='model3d'||backendId(project,a.props)!=='blender')continue;
    const held=a.props.sourceHold??source,key=requestIdentity(a.props,held);
    if(!result.has(key))result.set(key,{packet:buildBlenderPacket(a.props,held),props:a.props,source:held});
   }
  }
 }
 return [...result.values()];
}

// Hash original validated JSON inputs, not runtime-dependent trigonometric results.
export function requestIdentity(props,source){if(!Number.isInteger(source)||source<0)throw Error('Invalid source frame');return canonical({schemaVersion:2,blenderVersion:BLENDER_VERSION,source,props})}
