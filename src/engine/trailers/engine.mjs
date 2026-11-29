import {instantiateTemplate} from '../templates/engine.mjs';
import {shotCamera,shotNames} from '../ads/choreography.mjs';
import {characterRig,compileMovement,movementNames} from './motion.mjs';
import {environmentNames,environmentPlate,atmosphere} from './environment.mjs';
import {validateTimeline,saveProject} from '../timeline/project.mjs';
import {prepareProductionProject} from '../render/production.mjs';
import {effectEvent} from '../audio/music.mjs';
import {presetNames,effectPreset} from '../fx/presets.mjs';
const clone=x=>JSON.parse(JSON.stringify(x)),own=(o,k)=>Object.hasOwn(o,k),fail=s=>{throw Error(s)};
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const id=v=>typeof v==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(v),num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b,int=(x,a,b)=>Number.isInteger(x)&&num(x,a,b),color=x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x);
const text=(x,n)=>typeof x==='string'&&x.trim()&&x.length<=n&&!/[\r\n]/.test(x);
const strict=(o,keys)=>{if(!plain(o)||Object.keys(o).some(k=>!keys.includes(k)))fail('Unknown or invalid trailer parameter')};
function safe(v,seen=new Set()){if(v===null||typeof v==='string'||typeof v==='boolean'||Number.isFinite(v))return;if(typeof v!=='object'||seen.has(v)||!Array.isArray(v)&&!plain(v))fail('Non-JSON trailer parameter');seen.add(v);for(const [k,x] of Object.entries(v)){if(['__proto__','constructor','prototype'].includes(k))fail('Unsafe trailer key');safe(x,seen)}seen.delete(v)}
const recipes={establish:{weight:1,shot:'reveal',motion:['idle'],fx:null,cue:'riser'},character:{weight:1.5,shot:'orbit',motion:['idle','walk'],fx:null,cue:'whoosh'},action:{weight:2,shot:'dolly',motion:['run','leap','brace'],fx:'sparks',cue:'impact'},reveal:{weight:1.5,shot:'orbit',motion:[],fx:'energy',cue:'chime'},title:{weight:1,shot:'static',motion:[],fx:null,cue:'chime'}};
export const trailerBlocks=()=>clone(recipes);
const effects=['kick','snare','hat','impact','whoosh','chime','riser'];
const defaults=[{id:'world',kind:'establish'},{id:'hero',kind:'character'},{id:'action',kind:'action'},{id:'end',kind:'title'}];
export function trailerRequest(input){
 safe(input);strict(input,['id','name','tagline','width','height','fps','seconds','environment','seed','colors','character','model','materials','hdri','cameraRadius','blocks','music','sound','transition','goal','logo']);
 const p={id:'game-trailer',width:1280,height:720,fps:30,seconds:8,environment:'neon',seed:82,colors:{background:'#101827',panel:'#24344b',text:'#eef6ff',accent:'#6ad9ee',muted:'#a9c5d6'},character:{primary:'#568eb5',accent:'#e9b467'},model:'modular-device',materials:{},hdri:null,cameraRadius:5.5,music:{enabled:true,bpm:144,root:40,seed:82,gain:.55},sound:{enabled:true,gain:.6},transition:{type:'dissolve',frames:4},goal:'balanced',logo:null,...clone(input)};
 if(!id(p.id)||!text(p.name,70)||!text(p.tagline,100)||!environmentNames.includes(p.environment)||!int(p.seed,0,2147483647)||!id(p.model)||!num(p.cameraRadius,2,60)||!['preview','balanced','cinematic'].includes(p.goal))fail('Invalid trailer settings');
 strict(p.colors,['background','panel','text','accent','muted']);p.colors={background:'#101827',panel:'#24344b',text:'#eef6ff',accent:'#6ad9ee',muted:'#a9c5d6',...p.colors};if(!Object.values(p.colors).every(color))fail('Invalid trailer colors');
 strict(p.character,['primary','accent']);p.character={primary:'#568eb5',accent:'#e9b467',...p.character};if(!Object.values(p.character).every(color))fail('Invalid character colors');
 if(!plain(p.materials)||Object.values(p.materials).some(x=>!id(x))||p.hdri!==null&&!id(p.hdri))fail('Invalid trailer model resources');
 strict(p.sound,['enabled','gain']);p.sound={enabled:true,gain:.6,...p.sound};if(typeof p.sound.enabled!=='boolean'||!num(p.sound.gain,0,1))fail('Invalid trailer sound');
 p.blocks=clone(input.blocks??defaults);
 if(!Array.isArray(p.blocks)||!p.blocks.length||p.blocks.length>12)fail('Invalid trailer blocks');
 const ids=new Set();
 for(const b of p.blocks){strict(b,['id','kind','title','subtitle','weight','shot','motion','fx','cue','impact','environment','model','weather','shake']);if(!id(b.id)||ids.has(b.id)||!own(recipes,b.kind))fail('Invalid trailer block');ids.add(b.id);
  const d=recipes[b.kind];b.weight??=d.weight;b.shot??=d.shot;b.motion??=clone(d.motion);if(!own(b,'fx'))b.fx=d.fx;if(!own(b,'cue'))b.cue=d.cue;b.impact??=b.kind==='action'?.42:0;b.environment??=p.environment;b.model??=p.model;b.weather??=b.kind!=='title';b.shake??=b.kind==='action'?.025:0;
  if(!num(b.weight,.1,100)||!shotNames.includes(b.shot)||!Array.isArray(b.motion)||b.motion.length>4||b.motion.some(x=>!movementNames.includes(x))||b.fx!==null&&!presetNames.includes(b.fx)||b.cue!==null&&!effects.includes(b.cue)||!num(b.impact,0,.9)||!environmentNames.includes(b.environment)||!id(b.model)||typeof b.weather!=='boolean'||!num(b.shake,0,.15)||b.title!==undefined&&!text(b.title,100)||b.subtitle!==undefined&&!text(b.subtitle,120))fail('Invalid trailer block settings');
  if(['title','reveal'].includes(b.kind)&&b.motion.length)fail('Character motion requires character scene');
 }
 return p;
}
const obj=(type,props)=>({kind:'object',type,props}),keys=(a,b,n)=>[{frame:0,value:a},{frame:Math.max(1,n-1),value:b,ease:'smooth'}];
const labels={establish:['THE WORLD',''],character:['THE HERO',''],action:['THE CHALLENGE',''],reveal:['THE UNKNOWN',''],title:['','']};
export function buildTrailer(input){
 const p=trailerRequest(input),q=instantiateTemplate({template:'game',id:p.id,width:p.width,height:p.height,fps:p.fps,seconds:p.seconds,colors:p.colors,model:p.model,logo:p.logo,music:p.music,sound:{enabled:false},transition:p.transition,goal:p.goal,scenes:p.blocks.map(b=>({id:b.id,layout:b.kind==='title'?'brand':b.kind==='reveal'?'showcase':'headline',model:b.model,title:b.title??(b.kind==='title'?p.name:labels[b.kind][0]),subtitle:b.subtitle??p.tagline,weight:b.weight,effect:null}))});
 const w=q.width,h=q.height,u=Math.min(w,h),rig=characterRig(p.character.primary,p.character.accent),events=[],markers=[];
 const add=(id,a)=>{if(own(q.assets,id))fail('Trailer asset collision');q.assets[id]=a;return id};
 const clip=(id,asset,start,end,base,tracks)=>({id,asset,start,end,base,...(tracks?{tracks}:{})});
 for(let i=0;i<q.scenes.length;i++){
  const s=q.scenes[i],b=p.blocks[i],n=s.end-s.start,pre=s.id+'-',duration=n/q.fps,impact=Math.min(n-1,Math.floor(n*b.impact)),visual=s.layers.find(l=>l.id==='type'),title=q.assets[pre+'title'].props,sub=q.assets[pre+'subtitle'].props;
  const plate='world-'+b.environment;
  if(!own(q.assets,plate))add(plate,environmentPlate(b.environment,p.seed));
  s.layers=s.layers.filter(l=>l.id!=='background');
  s.layers.unshift({id:'environment',clips:[{...clip('plate',plate,0,n,{x:w/2,y:h/2,scale:1}, {x:keys(w*.49,w*.51,n)}),displayWidth:Math.round(w*1.04),displayHeight:h}]});
  const matte=add(pre+'matte',obj('rect',{width:w,height:h*.18,color:p.colors.background}));
  s.layers.splice(1,0,{id:'cinema-matte',clips:[clip('top',matte,0,n,{x:w/2,y:h*.09,opacity:.82}),clip('bottom',matte,0,n,{x:w/2,y:h*.91,opacity:.85})]});
  title.style.size=Math.min(u*.07,w*1.1/Math.max(8,title.text.length));title.style.tracking=u*.004;
  title.motion={preset:b.kind==='action'?'pop':b.kind==='title'?'rise':'slide',unit:'all',duration:Math.min(9,Math.max(2,visual.clips[0].end-visual.clips[0].start-1)),stagger:0,distance:u*.035};
  if(b.kind!=='title'){visual.clips[0].base.y=h*.09;visual.clips[1].base.y=h*.91;sub.style.size=Math.min(u*.034,w*1.1/Math.max(12,sub.text.length))}
  if(b.kind==='title'){const l=s.layers.find(l=>l.id==='logo');l.clips[0].base.y=h*.36;visual.clips[0].base.y=h*.62;visual.clips[1].base.y=h*.76}
  if(b.motion.length){
   const camera=shotCamera(b.shot,n,{radius:5.6,targetY:1.28});if(b.shake)camera.shake={amplitude:b.shake,frequency:.3,seed:p.seed+i};
   const props={...rig,motion:compileMovement(rig.joints,b.motion,duration),camera,render:{width:Math.round(w*.72),height:Math.round(h*.68),lights:[{type:'ambient',intensity:.55,color:'#b9d5ed'},{type:'directional',direction:[-2,4,3],intensity:3.2,color:'#ffe7cc'},{type:'point',position:[3,2,4],intensity:5,color:'#6bd4ff',range:10}],environmentStrength:.65,shadows:false}};
   const actor=add(pre+'character',obj('rig3d',props));
   s.layers.splice(s.layers.indexOf(visual),0,{id:'character',clips:[clip('actor',actor,0,n,{x:w/2,y:h*.52},b.kind==='action'?{x:keys(w*.39,w*.57,n)}:undefined)]});
  }
  if(b.kind==='reveal'){
   const a=q.assets[pre+'model'].props;a.libraryMaterials=clone(p.materials);if(p.hdri)a.libraryEnvironment=p.hdri;a.camera=shotCamera(b.shot,n,{radius:p.cameraRadius,targetY:.2});if(b.shake)a.camera.shake={amplitude:b.shake,frequency:.3,seed:p.seed+i};
   a.render.width=Math.round(w*.85);a.render.height=Math.round(h*.67);s.layers.find(l=>l.id==='model').clips[0].base.y=h*.52;
  }
  if(b.weather){const props=atmosphere(b.environment,duration,p.seed+i);props.projection.scale=u/540;effectPreset(props.preset,props.options);const a=add(pre+'weather',obj('presetFX',props));s.layers.splice(s.layers.indexOf(visual),0,{id:'weather',clips:[clip('air',a,0,n,{x:w/2,y:b.environment==='desert'?h*.68:h*.23,opacity:.65})]})}
  if(b.fx){const props={preset:b.fx,options:{seed:p.seed+i+100,end:(n-impact)/q.fps},projection:{scale:u/420}};effectPreset(b.fx,props.options);const a=add(pre+'impact',obj('presetFX',props));s.layers.splice(s.layers.indexOf(visual),0,{id:'action-fx',clips:[clip('burst',a,impact,n,{x:w*.59,y:h*.59,opacity:.85})]})}
  if(b.cue){const at=s.start+impact;markers.push({scene:s.id,frame:at,cue:b.cue,fx:b.fx});if(p.sound.enabled){const length=Math.min(q.durationInFrames-at,Math.max(1,Math.round(q.fps*.7))),d=length/q.fps;const a=add(pre+'cue', {kind:'audio',score:{duration:d,sampleRate:48000,tracks:[{id:'cue',events:[effectEvent(b.cue,0,{duration:d,gain:.72,seed:p.seed+i,pan:b.kind==='action'?.2:0})]}]}});events.push({id:pre+'cue',asset:a,start:at,end:at+length})}}
 }
 if(events.length)q.audioTracks.push({id:'trailer-cues',gain:p.sound.gain,clips:events});
 q.trailer={schemaVersion:1,name:p.name,blocks:p.blocks.map(b=>({id:b.id,kind:b.kind,motion:b.motion,environment:b.environment,shot:b.shot})),markers,characterBackend:'legacy-rigid'};
 return validateTimeline(q);
}
export const saveTrailer=input=>JSON.stringify(trailerRequest(input),null,2);
export const loadTrailer=s=>trailerRequest(JSON.parse(s));
export const trailerJson=input=>saveProject(buildTrailer(input));
export async function prepareTrailer(input,{library,...options}={}){const p=trailerRequest(input);return prepareProductionProject(buildTrailer(p),{library,goal:p.goal,...options})}
