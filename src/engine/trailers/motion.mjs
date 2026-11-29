import {skeleton,blendPoses} from '../motion/rig.mjs';
import {motionLibrary,motionClip,sampleClip} from '../motion/clips.mjs';
import {eulerQ,identityQ} from '../motion/quaternion.mjs';
import {loadModel} from '../3d/loader.mjs';
import {bindModel} from '../motion/binding.mjs';
const j=(id,parent,offset)=>({id,parent,offset});
export const movementNames=Object.freeze([...Object.keys(motionLibrary),'leap','brace']);
const rot=(time,x,y=0,z=0)=>({time,value:eulerQ(x,y,z)});
const custom={
 leap:motionClip({id:'leap',duration:1.2,channels:{hips:{translation:[{time:0,value:[0,0,0]},{time:.3,value:[0,-.14,0]},{time:.65,value:[0,.42,0]},{time:1.2,value:[0,0,0]}]},hipL:{rotation:[rot(0,0),rot(.3,-.5),rot(.65,-.8),rot(1.2,0)]},hipR:{rotation:[rot(0,0),rot(.3,-.5),rot(.65,.45),rot(1.2,0)]},kneeL:{rotation:[rot(0,0),rot(.3,.9),rot(.65,.7),rot(1.2,0)]},kneeR:{rotation:[rot(0,0),rot(.3,.9),rot(.65,.8),rot(1.2,0)]}}}),
 brace:motionClip({id:'brace',duration:1,channels:{spine:{rotation:[rot(0,0),rot(.35,.25),rot(1,.1)]},shoulderL:{rotation:[rot(0,0),rot(.4,-1.0,0,-.25),rot(1,-.7)]},shoulderR:{rotation:[rot(0,0),rot(.4,-1.0,0,.25),rot(1,-.7)]}}})
};
export function characterRig(primary='#568eb5',accent='#e9b467'){
 const joints=[j('hips',null,[0,1.36,0]),j('spine','hips',[0,.35,0]),j('head','spine',[0,.52,0]),...['L','R'].flatMap((s,i)=>{const x=i?.35:-.35;return [j('shoulder'+s,'spine',[x,.28,0]),j('elbow'+s,'shoulder'+s,[0,-.42,0]),j('hip'+s,'hips',[x*.53,0,0]),j('knee'+s,'hip'+s,[0,-.62,0]),j('ankle'+s,'knee'+s,[0,-.62,0])]})];
 const box=(...args)=>({kind:'box',args}),ball=(r)=>({kind:'sphere',args:[r,16,12]});
 const model={geometries:{pelvis:box(.46,.24,.28),torso:box(.54,.60,.36),head:ball(.205),visor:box(.32,.09,.09),arm:box(.19,.42,.19),fore:box(.16,.37,.17),thigh:box(.22,.62,.23),shin:box(.19,.62,.20),foot:box(.23,.14,.36),joint:ball(.11),chest:box(.28,.17,.08)},materials:{main:{baseColor:primary,metallic:.52,roughness:.34},accent:{baseColor:accent,metallic:.45,roughness:.28},dark:{baseColor:'#253344',metallic:.3,roughness:.52},visor:{baseColor:'#c1f4ff',emissive:.65,roughness:.2}},nodes:[]};
 const part=(id,joint,geometry,material,transform={})=>({id,joint,geometry,material,transform});
 const attachments=[part('pelvis','hips','pelvis','dark'),part('torso','spine','torso','main',{ty:.04}),part('chest','spine','chest','accent',{ty:.14,tz:.2}),part('head','head','head','main',{ty:.08}),part('visor','head','visor','visor',{ty:.09,tz:.19}),...['L','R'].flatMap(s=>[part('arm'+s,'shoulder'+s,'arm','main',{ty:-.21}),part('fore'+s,'elbow'+s,'fore','accent',{ty:-.185}),part('thigh'+s,'hip'+s,'thigh','main',{ty:-.31}),part('shin'+s,'knee'+s,'shin','dark',{ty:-.31}),part('foot'+s,'ankle'+s,'foot','dark',{ty:-.02,tz:.09}),part('joint'+s,'knee'+s,'joint','accent')])];
 const rig=skeleton(joints);bindModel(loadModel(model),rig,attachments);return {model,joints,attachments};
}
export function compileMovement(joints,names,duration,{blend=.18,sampleRate=12}={}){
 if(!Array.isArray(names)||!names.length||names.length>4||names.some(x=>!movementNames.includes(x))||!Number.isFinite(duration)||duration<=0||duration>120||!Number.isFinite(blend)||blend<0||blend>.45||!Number.isInteger(sampleRate)||sampleRate<6||sampleRate>30)throw Error('Invalid movement sequence');
 const rig=skeleton(joints),span=duration/names.length,clips=names.map(x=>motionLibrary[x]??custom[x]),channels={};
 const source=(i,t)=>sampleClip(clips[i],clips[i].loop?t:t/span*clips[i].duration);
 const steps=Math.max(1,Math.ceil(duration*sampleRate));
 for(let k=0;k<=steps;k++){
  const t=k/steps*duration,i=Math.min(names.length-1,Math.floor(t/span)),local=t-i*span,b=span*blend;
  let pose=source(i,local);
  if(i&&b>0&&local<b){const u=local/b;pose=blendPoses(rig,source(i-1,span+local),pose,u*u*(3-2*u))}
  for(const joint of rig.joints){const a=pose[joint.id]||{},c=channels[joint.id]??={rotation:[],translation:[]};c.rotation.push({time:t,value:a.rotation??joint.rotation??identityQ()});c.translation.push({time:t,value:a.translation??[0,0,0]})}
 }
 return motionClip({id:'trailer-sequence',duration,loop:false,channels});
}
