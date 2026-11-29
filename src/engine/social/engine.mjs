import {campaignRequest,buildCampaign,contrast} from '../ads/engine.mjs';
import {shotCamera} from '../ads/choreography.mjs';
import {cameraState} from '../3d/camera.mjs';
import {safeArea,splitLayout,cardGrid,fitText,center,inset,inside} from './layout.mjs';
import {validateTimeline,saveProject} from '../timeline/project.mjs';
import {prepareProductionProject} from '../render/production.mjs';
const clone=x=>JSON.parse(JSON.stringify(x)),own=(o,k)=>Object.hasOwn(o,k),fail=s=>{throw Error(s)};
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const id=x=>typeof x==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(x),str=(x,n)=>typeof x==='string'&&x.trim()&&x.length<=n&&!/[\r\n]/.test(x),num=(x,a,b)=>Number.isFinite(x)&&x>=a&&x<=b;
const strict=(o,keys)=>{if(!plain(o)||Object.keys(o).some(k=>!keys.includes(k)))fail('Invalid social parameter')};
function safe(x,seen=new Set()){if(x===null||typeof x==='string'||typeof x==='boolean'||Number.isFinite(x))return;if(typeof x!=='object'||seen.has(x)||!Array.isArray(x)&&!plain(x))fail('Non-JSON social parameter');seen.add(x);for(const [k,v] of Object.entries(x)){if(['__proto__','constructor','prototype'].includes(k))fail('Unsafe social key');safe(v,seen)}seen.delete(x)}
const types={showcase:{kind:'hero',weight:2},turntable:{kind:'hero',weight:3},features:{kind:'benefit',weight:2},infographic:{kind:'benefit',weight:2},cta:{kind:'cta',weight:1}};
export const socialBlocks=()=>clone(types);
const defaults=[{id:'hero',type:'showcase'},{id:'rotate',type:'turntable'},{id:'features',type:'features'},{id:'end',type:'cta'}];
export function turntableCamera(frames,{radius=7.5,targetX=0,targetY=.2,targetZ=0,startAngle=0,direction=1}={}){
 if(!Number.isInteger(frames)||frames<2||!num(startAngle,-Math.PI*2,Math.PI*2)||![-1,1].includes(direction))fail('Invalid turntable');
 const c=shotCamera('static',frames,{radius,targetX,targetY,targetZ});c.tracks.azimuth=[{frame:0,value:startAngle},{frame:frames-1,value:startAngle+direction*2*Math.PI,ease:'linear'}];
 cameraState(c,0);cameraState(c,frames-1);return c;
}
export function socialRequest(input){
 safe(input);strict(input,['id','format','seconds','fps','brand','products','blocks','cta','music','sound','transition','goal','safeMargins','metrics','metricUnit','metricMax','features']);
 const p={id:'social-production',format:'portrait',seconds:8,fps:30,cta:'Keşfet',safeMargins:{},metrics:[],metricUnit:'',metricMax:null,features:[],...clone(input)};
 if(!plain(p.safeMargins))fail('Invalid safe margins');safeArea(p.format,p.safeMargins);
 if(!Array.isArray(p.features)||p.features.length>6||p.features.some(x=>{strict(x,['title','detail']);return !str(x.title,36)||!str(x.detail,80)}))fail('Invalid feature cards');
 if(!Array.isArray(p.metrics)||p.metrics.length>5||p.metrics.some(x=>{strict(x,['label','value']);return !str(x.label,28)||!num(x.value,0,1e9)}))fail('Invalid infographic data');
 if(typeof p.metricUnit!=='string'||p.metricUnit.length>12||/[\r\n]/.test(p.metricUnit)||p.metricMax!==null&&!num(p.metricMax,1e-9,1e9))fail('Invalid metric scale');
 if(p.metrics.length&&p.metricMax!==null&&p.metrics.some(x=>x.value>p.metricMax))fail('Metric exceeds axis maximum');
 p.blocks=clone(input.blocks??defaults);if(!Array.isArray(p.blocks)||!p.blocks.length||p.blocks.length>12)fail('Invalid social blocks');const ids=new Set();
 for(const b of p.blocks){strict(b,['id','type','product','title','subtitle','weight','direction','startAngle']);if(!id(b.id)||ids.has(b.id)||!own(types,b.type))fail('Invalid social block');ids.add(b.id);b.weight??=types[b.type].weight;b.direction??=1;b.startAngle??=0;
  if(!num(b.weight,.1,100)||![-1,1].includes(b.direction)||!num(b.startAngle,-2*Math.PI,2*Math.PI)||b.title!==undefined&&!str(b.title,70)||b.subtitle!==undefined&&!str(b.subtitle,100))fail('Invalid social block settings');
  if(b.type==='features'&&!p.features.length)fail('Features block requires cards');if(b.type==='infographic'&&!p.metrics.length)fail('Infographic requires data');
 }
 const mapped=toCampaign(p);const c=campaignRequest(mapped);
 return {...p,brand:c.brand,products:c.products,music:c.music,sound:c.sound,transition:c.transition,goal:c.goal,blocks:p.blocks.map((b,i)=>({...b,product:c.blocks[i].product}))};
}
function toCampaign(p){return {id:p.id,format:p.format,seconds:p.seconds,fps:p.fps,brand:p.brand,products:p.products,cta:p.cta,...(p.music?{music:p.music}:{}),...(p.sound?{sound:p.sound}:{}),...(p.transition?{transition:p.transition}:{}),...(p.goal?{goal:p.goal}:{}),blocks:p.blocks.map(b=>({id:b.id,kind:types[b.type].kind,weight:b.weight,...(b.product?{product:b.product}:{}),...(b.title?{title:b.title}:{}),...(b.subtitle?{subtitle:b.subtitle}:{})}))}}
const obj=(type,props)=>({kind:'object',type,props});
const box=(x,y,width,height)=>({x,y,width,height});
export function buildSocial(input){
 const p=socialRequest(input),q=buildCampaign(toCampaign(p)),safeBox=safeArea(p.format,p.safeMargins),l=splitLayout(safeBox),c=p.brand.colors,u=Math.min(q.width,q.height),family={modern:'Arial, sans-serif',editorial:'Georgia, serif',mono:'monospace'}[p.brand.font],placements=[];
 for(let i=0;i<q.scenes.length;i++){
  const s=q.scenes[i],b=p.blocks[i],product=p.products.find(v=>v.id===b.product),pre=s.id+'-social-',n=s.end-s.start,start=i?p.transition.frames:0,end=n-(i<q.scenes.length-1?p.transition.frames:0);
  const clips=[],layout=[];
  const put=(name,asset,rect,{from=start,to=end,fade=false}={})=>{
   if(!inside(rect,safeBox))fail('Layout outside safe area: '+name);
   const k=pre+name;if(own(q.assets,k))fail('Social asset collision');q.assets[k]=asset;
   const clip={id:name,asset:k,start:from,end:to,base:center(rect)};
   if(fade&&to-from>1)clip.tracks={opacity:[{frame:0,value:0},{frame:Math.min(7,to-from-1),value:1,ease:'smooth'}]};
   clips.push(clip);layout.push({id:name,...rect});return clip;
  };
  const text=(name,value,bounds,opts={})=>{const fitted=fitText(value,bounds,{max:opts.max??u*.06,min:opts.min??12,lines:opts.lines??2});return put(name,obj('kineticText',{text:fitted.text,style:{family,size:fitted.size,lineHeight:fitted.lineHeight,color:opts.color??c.text,weight:opts.weight??700},maxWidth:bounds.width,motion:{preset:'fade',unit:'all',duration:3,stagger:0}}),bounds,{from:opts.from??start,to:end})};
  const rect=(name,bounds,color,opts)=>put(name,obj('rect',{width:bounds.width,height:bounds.height,color}),bounds,opts);
  const title=b.title??(b.type==='features'?'ÖNE ÇIKANLAR':b.type==='infographic'?'SAYILARLA':b.type==='cta'?p.brand.name:product.name);
  const header=box(l.header.x,l.header.y,l.header.width,l.header.height*.66),strap=box(l.header.x,l.header.y+l.header.height*.68,l.header.width,l.header.height*.30);
  text('heading',title,header,{max:u*.066});text('strap',b.subtitle??p.brand.name,strap,{max:u*.029,weight:400,color:c.muted,lines:1,min:10});
  const footer=box(l.footer.x,l.footer.y,l.footer.width,l.footer.height*.78);
  const footerInk=contrast('#ffffff',c.accent)>=contrast('#111111',c.accent)?'#ffffff':'#111111';
  rect('footer-bg',footer,c.accent);text('footer',p.cta, inset(footer,8,5),{max:u*.032,color:footerInk,lines:1});
  // Existing campaign audio and selected model resources retained; replace visual layout only.
  if(b.type==='showcase'||b.type==='turntable'){
   const a=q.assets[s.id+'-model'].props,viewport=inset(l.body,Math.max(4,l.gap/3));
   a.render.width=Math.floor(viewport.width);a.render.height=Math.floor(viewport.height);
   if(b.type==='turntable')a.camera=turntableCamera(n,{...product,startAngle:b.startAngle,direction:b.direction});
   const k=s.id+'-model';clips.unshift({id:'model',asset:k,start:0,end:n,base:center(viewport)});layout.push({id:'model',...viewport});
  }else if(b.type==='features'){
   const cells=cardGrid(l.body,p.features.length,{columns:p.format==='portrait'?1:2,gap:l.gap*.55});
   for(let j=0;j<cells.length;j++){const card=cells[j],f=p.features[j],pad=Math.min(14,card.height*.07),area=inset(card,pad),at=Math.min(end-1,start+j*3);
    rect('card-'+j,card,c.panel,{from:at,to:end,fade:true});
    const a=box(area.x,area.y,area.width,area.height*.43),d=box(area.x,area.y+area.height*.46,area.width,area.height*.54);
    text('feature-'+j,f.title,a,{max:u*.044,from:at,lines:1});text('detail-'+j,f.detail,d,{max:u*.027,from:at,weight:400,color:c.muted});
   }
  }else if(b.type==='infographic'){
   const max=p.metricMax??Math.max(1,...p.metrics.map(x=>x.value)),cells=cardGrid(l.body,p.metrics.length,{gap:l.gap*.65});
   for(let j=0;j<cells.length;j++){const row=cells[j],m=p.metrics[j],at=Math.min(end-1,start+j*4),a=inset(row,Math.min(12,row.height*.06));
    rect('metric-card-'+j,row,c.panel,{from:at,to:end,fade:true});
    const label=box(a.x,a.y,a.width*.58,a.height*.46),value=box(a.x+a.width*.60,a.y,a.width*.40,a.height*.46);
    text('metric-label-'+j,m.label,label,{max:u*.036,from:at,lines:1});text('metric-value-'+j,String(m.value)+(p.metricUnit?' '+p.metricUnit:''),value,{max:u*.038,color:c.accent,from:at,lines:1});
    const rail=box(a.x,a.y+a.height*.66,a.width,a.height*.22);rect('rail-'+j,rail,c.background,{from:at,to:end});
    // Segment reveal grows monotonically to the exact value/max width, no fake data.
    const width=rail.width*m.value/max,segments=width>0?Math.min(12,Math.max(1,end-at)):0;
    for(let k=0;k<segments;k++){const t=Math.min(end-1,at+k),part=box(rail.x+width*k/segments,rail.y,width/segments,rail.height);rect('bar-'+j+'-'+k,part,c.accent,{from:t,to:end})}
    layout.push({id:'metric-scale-'+j,...rail,value:m.value,max,fillWidth:width});
   }
  }else{
   const a=q.assets[s.id+'-logo'].props.logo,scale=Math.min(l.body.width*.55/a.width,l.body.height*.62/a.height),logoBox=box(l.body.x+(l.body.width-a.width*scale)/2,l.body.y+(l.body.height-a.height*scale)/2,a.width*scale,a.height*scale);
   clips.unshift({id:'logo',asset:s.id+'-logo',start,end,base:{...center(logoBox),scale}});layout.push({id:'logo',...logoBox});
  }
  s.layers=[{id:'social-layout',clips}];placements.push({scene:s.id,type:b.type,items:layout});
 }
 // Discard unused old visual assets so the selector does not prepare unused models.
 const used=new Set([...q.scenes.flatMap(s=>s.layers.flatMap(l=>l.clips.map(c=>c.asset))),...q.audioTracks.flatMap(t=>t.clips.map(c=>c.asset))]);for(const k of Object.keys(q.assets))if(!used.has(k))delete q.assets[k];
 q.social={schemaVersion:1,format:p.format,safeArea:safeBox,placements,metricUnit:p.metricUnit,metricMax:p.metricMax??Math.max(1,...p.metrics.map(x=>x.value)),metrics:clone(p.metrics),warnings:q.campaign.warnings,layoutEstimate:'conservative grapheme width, not measured glyph bounds'};
 return validateTimeline(q);
}
export const saveSocial=input=>JSON.stringify(socialRequest(input),null,2);
export const loadSocial=s=>socialRequest(JSON.parse(s));
export const socialJson=input=>saveProject(buildSocial(input));
export async function prepareSocial(input,{library,...options}={}){const p=socialRequest(input);return prepareProductionProject(buildSocial(p),{library,goal:p.goal,...options})}
