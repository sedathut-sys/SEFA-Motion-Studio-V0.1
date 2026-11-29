import {templates,themes} from './catalog.mjs';
import {validateTimeline,saveProject,loadProject} from '../timeline/project.mjs';
import {validateLogo} from '../type/render.mjs';
import {generateMusic,effectEvent} from '../audio/music.mjs';
import {validateScore} from '../audio/mixer.mjs';
import {presetNames} from '../fx/presets.mjs';
import {prepareProductionProject} from '../render/production.mjs';
const clone=x=>JSON.parse(JSON.stringify(x));
const own=(o,k)=>Object.hasOwn(o,k);
const fail=s=>{throw Error(s)};
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const safeId=x=>typeof x==='string'&&/^[a-z][a-z0-9-]{0,63}$/.test(x);
const color=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const number=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const integer=(x,a,b)=>Number.isInteger(x)&&number(x,a,b);
const text=x=>typeof x==='string'&&x.length<=120&&!/[\r\n]/.test(x);
function strict(o,keys){if(!plain(o)||Object.keys(o).some(k=>!keys.includes(k)))fail('Invalid or unknown parameter');return o}
function jsonSafe(v,seen=new Set()){if(v===null||typeof v==='string'||typeof v==='boolean'||Number.isFinite(v))return;if(typeof v!=='object'||seen.has(v)||(!Array.isArray(v)&&!plain(v)))fail('Non-JSON parameter');seen.add(v);for(const [k,x] of Object.entries(v)){if(['__proto__','constructor','prototype'].includes(k))fail('Unsafe parameter key');jsonSafe(x,seen)}seen.delete(v)}
const topKeys=['template','id','theme','colors','width','height','fps','seconds','model','materials','environment','logo','music','sound','scenes','transition','goal'];
const sceneKeys=['id','layout','title','subtitle','weight','model','effect','accent'];
const layouts=['headline','showcase','action','brand'];
export function templateCatalog(){return clone(templates)}
export function themeCatalog(){return clone(themes)}
export function templateRequest(input){
 jsonSafe(input);strict(input,topKeys);
 if(!own(templates,input.template))fail('Unknown template');
 const d=templates[input.template],p={id:'template-'+input.template,theme:d.theme,width:d.width,height:d.height,fps:30,seconds:d.seconds,model:d.model,materials:{},environment:null,logo:null,music:{enabled:true,bpm:d.bpm,root:45,seed:31,gain:.65},sound:{enabled:true,kind:d.effect,gain:.45},transition:{type:'cut',frames:0},goal:'balanced',...clone(input)};
 if(!safeId(p.id)||!own(themes,p.theme)||!integer(p.width,320,3840)||!integer(p.height,320,3840)||p.width*p.height>8294400||p.width%2||p.height%2||!integer(p.fps,12,60)||!number(p.seconds,1,120)||!['preview','balanced','cinematic'].includes(p.goal))fail('Invalid template settings');
 strict(p.colors??{},Object.keys(themes[p.theme]));p.colors={...themes[p.theme],...p.colors};if(!Object.values(p.colors).every(color))fail('Invalid theme color');
 const modelOk=x=>x===null||safeId(x);if(!modelOk(p.model)||!modelOk(p.environment))fail('Invalid model/environment reference');
 if(!plain(p.materials)||Object.entries(p.materials).some(([k,v])=>!k||!safeId(v)))fail('Invalid material bindings');
 if(p.logo!==null)validateLogo(p.logo);
 strict(p.music,['enabled','bpm','root','seed','gain','score']);p.music={enabled:true,bpm:d.bpm,root:45,seed:31,gain:.65,...p.music};
 if(typeof p.music.enabled!=='boolean'||!number(p.music.bpm,40,220)||!integer(p.music.root,24,84)||!integer(p.music.seed,0,2147483647)||!number(p.music.gain,0,1))fail('Invalid music');
 if(p.music.score)validateScore(p.music.score);
 strict(p.sound,['enabled','kind','gain']);p.sound={enabled:true,kind:d.effect,gain:.45,...p.sound};if(typeof p.sound.enabled!=='boolean'||!['kick','snare','hat','impact','whoosh','chime','riser'].includes(p.sound.kind)||!number(p.sound.gain,0,1))fail('Invalid sound');
 strict(p.transition,['type','frames']);if(!['cut','dissolve','wipe'].includes(p.transition.type)||!integer(p.transition.frames,0,30)||(p.transition.type==='cut')!==(p.transition.frames===0))fail('Invalid transition');
 p.scenes=clone(input.scenes??d.scenes);
 if(!Array.isArray(p.scenes)||!p.scenes.length||p.scenes.length>12)fail('Invalid scene list');
 const ids=new Set();for(const s of p.scenes){strict(s,sceneKeys);if(!safeId(s.id)||ids.has(s.id)||!layouts.includes(s.layout)||!text(s.title)||!text(s.subtitle)||!number(s.weight??1,.1,100)||own(s,'model')&&!modelOk(s.model)||own(s,'effect')&&s.effect!==null&&!presetNames.includes(s.effect)||own(s,'accent')&&!color(s.accent))fail('Invalid scene');ids.add(s.id);if(['showcase','action'].includes(s.layout)&&!(own(s,'model')?s.model:p.model))fail('Model required for scene '+s.id)}
 return p;
}
export function allocateFrames(total,weights,overlap=0){
 const n=weights.length,minimum=Math.max(8,overlap*2+1),gross=total+overlap*(n-1);
 if(!integer(total,1,7200)||!n||weights.some(w=>!number(w,.1,100))||gross<minimum*n)fail('Duration too short for scenes/transition');
 const remaining=gross-minimum*n,sum=weights.reduce((a,b)=>a+b,0),exact=weights.map(w=>remaining*w/sum),lengths=exact.map(x=>minimum+Math.floor(x));
 const order=exact.map((v,i)=>({i,r:v-Math.floor(v)})).sort((a,b)=>b.r-a.r||a.i-b.i);
 let left=gross-lengths.reduce((a,b)=>a+b,0);for(let i=0;i<left;i++)lengths[order[i].i]++;
 let end=0;return lengths.map((length,i)=>{const start=end-(i?overlap:0);end=start+length;return {start,end,length}})
}
const obj=(type,props)=>({kind:'object',type,props});
const keys=(a,b,n)=>[{frame:0,value:a},{frame:Math.max(1,n-1),value:b}];
const defaultLogo=accent=>({width:100,height:100,shapes:[{type:'polygon',color:accent,points:[[50,0],[100,50],[50,100],[0,50]]},{type:'polygon',color:'#ffffff',points:[[50,24],[76,50],[50,76],[24,50]]}]});
export function instantiateTemplate(input){
 const p=templateRequest(input),w=p.width,h=p.height,fps=p.fps,total=Math.round(p.seconds*fps),c=p.colors,unit=Math.min(w,h),vertical=h>w;
 const allocations=allocateFrames(total,p.scenes.map(s=>s.weight??1),p.transition.frames),assets={},scenes=[],audioTracks=[];
 const add=(id,a)=>{assets[id]=a;return id};
 for(let i=0;i<p.scenes.length;i++){
  const s=p.scenes[i],a=allocations[i],prefix=s.id+'-',accent=s.accent??c.accent,layout=s.layout,model=own(s,'model')?s.model:p.model;
  const layers=[],clip=(id,asset,base,start=0,end=a.length,tracks)=>({id,asset,start,end,base,...(tracks?{tracks}:{})});
  const layer=(id,...clips)=>layers.push({id,clips});
  const addObj=(id,type,props)=>add(prefix+id,obj(type,props));
  const shape=addObj('panel','rect',{width:w*.86,height:h*.69,color:c.panel});
  const rule=addObj('line','rect',{width:w*.64,height:Math.max(2,unit*.005),color:accent});
  layer('background',clip('panel',shape,{x:w*.5,y:h*.49,opacity:.45}),clip('line',rule,{x:w*.5,y:h*.18,opacity:.8}));
  if(layout==='showcase'||layout==='action'){
   const rw=Math.round(w*(vertical?.90:.72)),rh=Math.round(h*(vertical?.43:.62));
   const props={libraryModel:model,libraryMaterials:p.materials,camera:{orbit:true,base:{radius:model==='speaker-display'?7.5:5.2,elevation:.24,ty:.15,fov:40},tracks:{azimuth:keys(.25,layout==='action'?1.1:.72,a.length)}},render:{width:rw,height:rh,environmentStrength:1,shadows:true,lights:[{type:'ambient',intensity:.35,color:'#e0edff'},{type:'directional',direction:[-3,5,4],intensity:2.8,color:'#fff0dd'},{type:'directional',direction:[3,2,-4],intensity:1.4,color:'#a7d3ff',castsShadow:false}]}};
   if(p.environment)props.libraryEnvironment=p.environment;
   layer('model',clip('model',addObj('model','model3d',props),{x:w*.5,y:h*.51}));
  }
  const fx=own(s,'effect')?s.effect:layout==='action'?'energy':null;
  if(fx)layer('effects',clip('fx',addObj('fx','presetFX',{preset:fx,options:{seed:41+i,end:a.length/fps},projection:{scale:unit/600}}),{x:w*.5,y:h*.51,opacity:.55}));
  if(layout==='brand')layer('logo',clip('logo',addObj('logo','vectorLogo',{logo:p.logo??defaultLogo(accent),motion:{preset:'zoom',duration:Math.max(3,Math.min(18,a.length-1))}}),{x:w*.5,y:h*.42,scale:unit*.0022}));
  // Separate titles during overlaps: no double-title dissolve.
  const ts=i?p.transition.frames:0,te=a.length-(i<p.scenes.length-1?p.transition.frames:0),len=te-ts;
  const titleSize=Math.min(unit*(layout==='headline'?.088:.064),w*.80/Math.max(6,s.title.length)*1.55);
  const subSize=Math.min(unit*.036,w*.78/Math.max(8,s.subtitle.length)*1.7);
  const ty=layout==='headline'?h*.43:layout==='brand'?h*.66:h*.10,sy=layout==='headline'?h*.60:layout==='brand'?h*.78:h*.89;
  const title=addObj('title','kineticText',{text:s.title,style:{size:titleSize,color:c.text,tracking:0},maxWidth:w*.86,motion:{preset:'rise',unit:'all',duration:Math.max(2,Math.min(10,len-1)),stagger:0,distance:unit*.025}});
  const subtitle=addObj('subtitle','kineticText',{text:s.subtitle,style:{size:subSize,color:c.muted,weight:400},maxWidth:w*.84,motion:{preset:'fade',unit:'all',duration:Math.max(2,Math.min(8,len-1)),stagger:0}});
  layer('type',clip('title',title,{x:w*.5,y:ty},ts,te),clip('subtitle',subtitle,{x:w*.5,y:sy},ts,te));
  scenes.push({id:s.id,start:a.start,end:a.end,background:c.background,...(i?{transition:{...p.transition}}:{}),layers});
 }
 const duration=total/fps;
 if(p.music.enabled){const score=p.music.score??generateMusic({duration,bpm:p.music.bpm,root:p.music.root,seed:p.music.seed});if(score.duration+1e-8<duration)fail('Custom music score shorter than project');add('music',{kind:'audio',score});audioTracks.push({id:'music',gain:p.music.gain,clips:[{id:'bed',asset:'music',start:0,end:total,fadeOut:Math.min(total,Math.round(fps*.25))}]})}
 if(p.sound.enabled){const frames=Math.min(total,Math.max(1,Math.round(fps*.6))),d=frames/fps;add('sound',{kind:'audio',score:{duration:d,sampleRate:48000,tracks:[{id:'accent',events:[effectEvent(p.sound.kind,0,{duration:d,gain:.7})]}]}});audioTracks.push({id:'sound',gain:p.sound.gain,clips:scenes.map((s,i)=>({id:'sound-'+i,asset:'sound',start:s.start,end:Math.min(total,s.start+frames)}))})}
 return validateTimeline({schemaVersion:1,id:p.id,width:w,height:h,fps,durationInFrames:total,template:{schemaVersion:1,id:p.template},assets,scenes,audioTracks});
}
export const saveTemplateRequest=input=>JSON.stringify(templateRequest(input),null,2);
export function loadTemplateRequest(s){const p=JSON.parse(s); // normalized saved request includes all theme colors
 return templateRequest(p)}
export async function prepareTemplate(input,{library,...options}={}){const p=templateRequest(input),project=instantiateTemplate(input);return prepareProductionProject(project,{goal:p.goal,library,...options})}
export const projectJson=input=>saveProject(instantiateTemplate(input));
