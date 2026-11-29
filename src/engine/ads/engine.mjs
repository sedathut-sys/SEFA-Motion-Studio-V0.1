import {adFormats,adBlocks,shotNames,shotCamera} from './choreography.mjs';
import {instantiateTemplate} from '../templates/engine.mjs';
import {validateLogo} from '../type/render.mjs';
import {effectEvent} from '../audio/music.mjs';
import {validateTimeline,saveProject} from '../timeline/project.mjs';
import {prepareProductionProject} from '../render/production.mjs';
const clone=v=>JSON.parse(JSON.stringify(v)),own=(o,k)=>Object.hasOwn(o,k),fail=s=>{throw Error(s)};
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const str=(v,n=100)=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\r\n]/.test(v);
const id=v=>typeof v==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(v);
const color=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v);
const num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
const int=(v,a,b)=>Number.isInteger(v)&&num(v,a,b);
const strict=(o,keys)=>{if(!plain(o)||Object.keys(o).some(k=>!keys.includes(k)))fail('Unknown or invalid ad parameter');return o};
function safe(v,seen=new Set()){if(v===null||typeof v==='string'||typeof v==='boolean'||Number.isFinite(v))return;if(typeof v!=='object'||seen.has(v)||!Array.isArray(v)&&!plain(v))fail('Non-JSON campaign parameter');seen.add(v);for(const [k,x] of Object.entries(v)){if(['__proto__','constructor','prototype'].includes(k))fail('Unsafe campaign key');safe(x,seen)}seen.delete(v)}
const cues=['kick','snare','hat','impact','whoosh','chime','riser'];
const palette={background:'#101b27',panel:'#243748',text:'#f5f7fa',accent:'#58c7d9',muted:'#b2c6d3'};
const defaultBlocks=[{id:'opening',kind:'hook'},{id:'hero',kind:'hero'},{id:'detail',kind:'detail'},{id:'closing',kind:'cta'}];
const luminance=c=>{const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]};
export function contrast(a,b){if(!color(a)||!color(b))fail('Invalid contrast color');const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
export function campaignRequest(input){
 safe(input);strict(input,['id','format','seconds','fps','brand','products','blocks','cta','offer','music','sound','transition','goal']);
 const p={id:'ad-campaign',format:'wide',seconds:8,fps:30,cta:'Keşfet',offer:null,music:{enabled:true,bpm:110,root:45,seed:83,gain:.55},sound:{enabled:true,gain:.45},transition:{type:'dissolve',frames:4},goal:'balanced',...clone(input)};
 if(!id(p.id)||!own(adFormats,p.format)||!num(p.seconds,2,120)||!int(p.fps,12,60)||!str(p.cta,32)||!['preview','balanced','cinematic'].includes(p.goal))fail('Invalid campaign settings');
 strict(p.brand,['name','tagline','colors','logo','font']);const b=p.brand;
 if(!str(b.name,40)||b.tagline!==undefined&&!str(b.tagline,80))fail('Invalid brand identity');
 b.tagline??=b.name;b.font??='modern';
 if(!['modern','editorial','mono'].includes(b.font))fail('Unknown brand typography');
 strict(b.colors??{},Object.keys(palette));b.colors={...palette,...b.colors};if(!Object.values(b.colors).every(color))fail('Invalid brand colors');
 if(b.logo!==undefined&&b.logo!==null)validateLogo(b.logo);b.logo??=null;
 if(p.offer!==null){strict(p.offer,['headline','detail']);if(!str(p.offer.headline,44)||!str(p.offer.detail,100))fail('Invalid offer')}
 if(!Array.isArray(p.products)||!p.products.length||p.products.length>6)fail('Invalid product catalog');
 const productIds=new Set();
 for(const v of p.products){strict(v,['id','name','model','materials','environment','radius','targetY','targetX','targetZ','features']);if(!id(v.id)||productIds.has(v.id)||!str(v.name,70)||!id(v.model))fail('Invalid product');productIds.add(v.id);
  v.materials??={};v.environment??=null;v.radius??=7.5;v.targetY??=.2;v.targetX??=0;v.targetZ??=0;v.features??=[];
  if(!plain(v.materials)||Object.values(v.materials).some(x=>!id(x))||v.environment!==null&&!id(v.environment)||!num(v.radius,2,60)||![v.targetX,v.targetY,v.targetZ].every(x=>num(x,-10,10))||!Array.isArray(v.features)||v.features.length>8||!v.features.every(x=>str(x,80)))fail('Invalid product configuration');
 }
 strict(p.music,['enabled','bpm','root','seed','gain','score']);p.music={enabled:true,bpm:110,root:45,seed:83,gain:.55,...p.music};
 strict(p.sound,['enabled','gain']);p.sound={enabled:true,gain:.45,...p.sound};if(typeof p.sound.enabled!=='boolean'||!num(p.sound.gain,0,1))fail('Invalid ad sound');
 strict(p.transition,['type','frames']);if(!['cut','dissolve','wipe'].includes(p.transition.type)||!int(p.transition.frames,0,30)||(p.transition.type==='cut')!==(p.transition.frames===0))fail('Invalid ad transition');
 const recipes=adBlocks();p.blocks=clone(input.blocks??defaultBlocks);if(!Array.isArray(p.blocks)||!p.blocks.length||p.blocks.length>12)fail('Invalid ad blocks');
 const ids=new Set();
 for(const v of p.blocks){strict(v,['id','kind','product','title','subtitle','weight','shot','cue','feature','accent']);if(!id(v.id)||ids.has(v.id)||!own(recipes,v.kind))fail('Invalid ad block');ids.add(v.id);
  v.product??=p.products[0].id;if(!productIds.has(v.product))fail('Unknown campaign product');
  const r=recipes[v.kind];v.weight??=r.weight;v.shot??=r.shot;if(!own(v,'cue'))v.cue=r.cue;
  if(!num(v.weight,.1,100)||v.shot!==null&&!shotNames.includes(v.shot)||r.shot===null&&v.shot!==null||v.cue!==null&&!cues.includes(v.cue)||v.title!==undefined&&!str(v.title,100)||v.subtitle!==undefined&&!str(v.subtitle,120)||v.accent!==undefined&&!color(v.accent))fail('Invalid ad block settings');
  if(v.feature!==undefined&&(!int(v.feature,0,7)||v.feature>=p.products.find(x=>x.id===v.product).features.length))fail('Unknown feature index');
  if(v.kind==='offer'&&!p.offer)fail('Offer block requires explicit offer');
 }
 return p;
}
const families={modern:'Arial, sans-serif',editorial:'Georgia, serif',mono:'monospace'};
function copyFor(b,p,v){
 const feature=v.features[b.feature??0]??p.brand.tagline;
 const d={hook:[p.brand.name,p.brand.tagline],hero:[v.name,p.brand.tagline],detail:[v.name,feature],benefit:[feature,v.name],offer:[p.offer?.headline,p.offer?.detail],cta:[p.brand.name,p.cta]}[b.kind];
 return {title:b.title??d[0],subtitle:b.subtitle??d[1]};
}
const object=(type,props)=>({kind:'object',type,props});
const key=(a,b,n)=>[{frame:0,value:a},{frame:Math.max(1,n-1),value:b,ease:'smooth'}];
export function buildCampaign(input){
 const p=campaignRequest(input),format=adFormats[p.format],recipes=adBlocks(),c=p.brand.colors;
 const request={template:'ad',id:p.id,...format,fps:p.fps,seconds:p.seconds,colors:c,logo:p.brand.logo,model:p.products[0].model,music:p.music,sound:{enabled:false},transition:p.transition,goal:p.goal,scenes:p.blocks.map(b=>{const v=p.products.find(v=>v.id===b.product);return {id:b.id,layout:recipes[b.kind].layout,weight:b.weight,model:v.model,...copyFor(b,p,v),...(b.accent?{accent:b.accent}:{})}})};
 const q=instantiateTemplate(request),w=q.width,h=q.height,u=Math.min(w,h),vertical=h>w,fonts=families[p.brand.font],margin=u*.065;
 const add=(name,a)=>{if(own(q.assets,name))fail('Campaign asset collision');q.assets[name]=a;return name};
 const warnings=[];
 for(const [role,bg] of [['text','background'],['muted','background'],['text','panel'],['muted','panel']])if(contrast(c[role],c[bg])<4.5)warnings.push('Low contrast '+role+'/'+bg);
 const cuesOut=[];
 for(let i=0;i<q.scenes.length;i++){
  const s=q.scenes[i],b=p.blocks[i],v=p.products.find(x=>x.id===b.product),prefix=s.id+'-',len=s.end-s.start,accent=b.accent??c.accent;
  const panel=q.assets[prefix+'panel'].props;panel.width=w*.92;panel.height=h*.78;
  const bg=s.layers.find(l=>l.id==='background');bg.clips[0].base={x:w/2,y:h*.51,opacity:.26};bg.clips[1].base={x:w/2,y:h*.13,opacity:.7};q.assets[prefix+'line'].props.width=w-2*margin;
  const textLayer=s.layers.find(l=>l.id==='type'),title=q.assets[prefix+'title'].props,sub=q.assets[prefix+'subtitle'].props;
  const isModel=own(q.assets,prefix+'model'),isBrand=b.kind==='cta';
  title.style.family=fonts;sub.style.family=fonts;title.style.weight=700;sub.style.weight=400;title.style.size=Math.max(12,Math.min(u*(isModel?.062:.086),(w-2*margin)*1.35/Math.max(8,title.text.length)));sub.style.size=Math.max(10,Math.min(u*.037,(w-2*margin)*1.45/Math.max(12,sub.text.length)));
  title.maxWidth=w-2*margin;sub.maxWidth=w-2*margin;
  textLayer.clips[0].base.y=isModel?h*.22:isBrand?h*.65:h*.44;
  textLayer.clips[1].base.y=isModel?h*.86:isBrand?h*.76:h*.59;
  // Keep typography in front of a separately bounded product viewport.
  if(isModel){
   const a=q.assets[prefix+'model'].props,cl=s.layers.find(l=>l.id==='model').clips[0];
   a.libraryMaterials=clone(v.materials);if(v.environment)a.libraryEnvironment=v.environment;
   a.camera=shotCamera(b.shot??'orbit',len,v);
   a.render.width=Math.round(w*(vertical?.90:.88));a.render.height=Math.round(h*(vertical?.52:.56));a.render.exposure=1.02;a.render.environmentStrength=1.05;
   cl.base={x:w/2,y:h*.54};
  }
  if(isBrand){const l=s.layers.find(l=>l.id==='logo'),a=q.assets[prefix+'logo'].props.logo;l.clips[0].base={x:w/2,y:h*.40,scale:u*.23/Math.max(a.width,a.height)}}
  const start=i?p.transition.frames:0,end=len-(i<q.scenes.length-1?p.transition.frames:0);
  const brandName=add(prefix+'brand-strap',object('kineticText',{text:p.brand.name,style:{family:fonts,size:Math.min(u*.024,(w-2*margin)/Math.max(8,p.brand.name.length)),color:c.text,weight:700,tracking:1},maxWidth:w-2*margin,motion:{preset:'fade',unit:'all',duration:2,stagger:0}}));
  const progress=add(prefix+'progress',object('rect',{width:(w-2*margin)*(i+1)/q.scenes.length,height:Math.max(2,u*.004),color:accent}));
  const footer=add(prefix+'footer',object('rect',{width:w-2*margin,height:Math.max(2,u*.004),color:c.panel}));
  const chrome=[{id:'brand',asset:brandName,start,end,base:{x:w/2,y:h*.066}},{id:'rail',asset:footer,start:0,end:len,base:{x:w/2,y:h*.955}},{id:'progress',asset:progress,start:0,end:len,base:{x:margin+(w-2*margin)*(i+1)/q.scenes.length/2,y:h*.955}}];
  if(b.kind==='offer'||isBrand){
   const ink=contrast('#ffffff',accent)>=contrast('#111111',accent)?'#ffffff':'#111111',bw=Math.min(w-2*margin,Math.max(u*.30,p.cta.length*u*.027)),bh=u*.073,cy=h*(isBrand?.86:.765);
   const badge=add(prefix+'cta-panel',object('rect',{width:bw,height:bh,color:accent}));
   const label=add(prefix+'cta-label',object('kineticText',{text:p.cta,style:{family:fonts,size:Math.min(u*.031,bw*1.45/Math.max(6,p.cta.length)),color:ink},maxWidth:bw*.9,motion:{preset:'fade',unit:'all',duration:2,stagger:0}}));
   chrome.push({id:'cta-bg',asset:badge,start,end,base:{x:w/2,y:cy},tracks:{scale:key(.92,1,end-start)}},{id:'cta-label',asset:label,start,end,base:{x:w/2,y:cy}});
  }
  s.layers.push({id:'campaign-chrome',clips:chrome});
  if(p.sound.enabled&&b.cue){const n=Math.min(Math.round(q.fps*.55),q.durationInFrames-s.start);if(n>0){const name=prefix+'cue',duration=n/q.fps;add(name,{kind:'audio',score:{duration,sampleRate:48000,tracks:[{id:'cue',events:[effectEvent(b.cue,0,{duration,gain:.7,seed:91+i})]}]}});cuesOut.push({id:name,asset:name,start:s.start,end:s.start+n})}}
 }
 if(cuesOut.length)q.audioTracks.push({id:'ad-cues',gain:p.sound.gain,clips:cuesOut});
 q.campaign={schemaVersion:1,format:p.format,brand:p.brand.name,blocks:p.blocks.map(b=>({id:b.id,kind:b.kind,product:b.product,shot:b.shot,cue:b.cue})),warnings:[...new Set(warnings)]};
 return validateTimeline(q);
}
export const saveCampaign=input=>JSON.stringify(campaignRequest(input),null,2);
export const loadCampaign=s=>campaignRequest(JSON.parse(s));
export const campaignJson=input=>saveProject(buildCampaign(input));
export async function prepareCampaign(input,{library,...options}={}){const p=campaignRequest(input);return prepareProductionProject(buildCampaign(p),{library,goal:p.goal,...options})}
