import {instantiateTemplate,templateCatalog} from '../templates/engine.mjs';
import {buildCampaign} from '../ads/engine.mjs';
import {buildTrailer} from '../trailers/engine.mjs';
import {buildSocial} from '../social/engine.mjs';
import {editorEdit,blankProject} from '../editor/state.mjs';
import {validateTimeline,saveProject} from '../timeline/project.mjs';
import {prepareProductionProject,requiredOfflineFrames,verifyOfflineCoverage} from '../render/production.mjs';
const fail=m=>{throw Error(m)},own=(o,k)=>Object.hasOwn(o,k),clone=x=>JSON.parse(JSON.stringify(x));
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
function safe(v,depth=0){if(depth>40)fail('Command nesting too deep');if(v===null||typeof v==='string'||typeof v==='boolean'||Number.isFinite(v))return;if(typeof v!=='object'||!Array.isArray(v)&&!plain(v))fail('Invalid JSON value');for(const [k,x] of Object.entries(v)){if(['__proto__','constructor','prototype'].includes(k))fail('Unsafe command key');safe(x,depth+1)}}
function fields(o,required,optional=[]){if(!plain(o)||required.some(k=>!own(o,k))||Object.keys(o).some(k=>![...required,...optional].includes(k)))fail('Missing or unknown command field')}
const alias={oluştur:'create',olustur:'create',düzenle:'edit',duzenle:'edit',tür:'template',tur:'template',şablon:'template',sablon:'template',süre:'seconds',sure:'seconds',tema:'theme',biçim:'format',bicim:'format',başlık:'title',baslik:'title',model:'model',müzik:'music',muzik:'music',ses:'sound',motor:'engine',sahne:'scene',katman:'layer',klip:'clip',işlem:'type',islem:'type',özellik:'property',ozellik:'property',değer:'value',deger:'value',kare:'frame',geçiş:'ease',gecis:'ease',başlangıç:'start',baslangic:'start',bitiş:'end',bitis:'end',kaynak:'sourceStart',nesne:'kind',varlık:'asset',varlik:'asset',referans:'ref',iz:'track',kareler:'frames'};
const values={reklam:'ad',ürün:'product',urun:'product',oyun:'game',fragman:'game',logo:'logo',sosyal:'social',dikey:'portrait',yatay:'wide',kare:'square',açık:'true',acik:'true',kapalı:'false',kapali:'false',otomatik:'auto',metin:'text',renk:'color',ölçek:'scale',olcek:'scale',dönüş:'rotation',donus:'rotation',saydamlık:'opacity',saydamlik:'opacity',konum:'transform',anahtar:'key-add',arka_plan:'scene-color',özellik:'object-prop',ozellik:'object-prop',ekle:'object-add',sil:'clip-remove',aralık:'clip-range',aralik:'clip-range',doğrusal:'linear',dogrusal:'linear',yumuşak:'smooth',yumusak:'smooth'};
const lower=s=>s.toLocaleLowerCase('tr-TR'),key=s=>alias[lower(s)]??s, val=s=>values[lower(s)]??s;
const number=v=>{if(typeof v!=='string'||!/^[-+]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(v)||!Number.isFinite(Number(v)))fail('Expected number: '+v);return Number(v)};
const bool=v=>{if(!['true','false'].includes(val(v)))fail('Expected true/false');return val(v)==='true'};
const formats={wide:{width:1280,height:720},portrait:{width:720,height:1280},square:{width:1080,height:1080}};
const engines=['auto','legacy','three','blender'];
const definitions={
 'scene-add':[[],['frames']], 'scene-remove':[['scene'],[]], 'scene-color':[['scene','value'],[]],
 'layer-add':[['scene'],[]], 'layer-hidden':[['scene','layer','value'],[]], 'layer-remove':[['scene','layer'],[]], 'layer-move':[['scene','layer','index'],[]],
 'object-add':[['scene','layer','kind'],['ref']], 'asset-add':[['scene','layer','asset'],[]],
 'clip-remove':[['scene','layer','clip'],[]], 'clip-range':[['scene','layer','clip','start','end'],['sourceStart']],
 'transform':[['scene','layer','clip','property','value'],[]], 'key-add':[['scene','layer','clip','property','frame','value'],['ease']], 'key-remove':[['scene','layer','clip','property','frame'],[]],
 'object-prop':[['scene','layer','clip','property','value'],[]], 'audio-add':[[],[]], 'audio-mute':[['track','value'],[]], 'audio-gain':[['track','value'],[]], 'audio-range':[['track','clip','start','end'],['sourceStart']]
};
export function parseText(input){
 if(typeof input!=='string'||input.length>12000)fail('Invalid text command');
 // Semicolons delimit fields; JSON-quoted strings may contain semicolons and escaped quotes.
 const chunks=input.trim().match(/(?:[^;"\\]|"(?:[^"\\]|\\.)*")+/g);
 if(!chunks||chunks.join(';')!==input.trim())fail('Use verb; key=value; quoted strings for special characters');
 const action=key(chunks.shift().trim()),o={};
 for(const chunk of chunks){const m=chunk.trim().match(/^([\p{L}\p{N}_-]+)\s*=\s*(.+)$/u);if(!m)fail('Expected key=value');const k=key(m[1]);if(['__proto__','constructor','prototype'].includes(k)||own(o,k))fail('Duplicate or unsafe field: '+k);let v=m[2].trim();if(v.startsWith('"')){v=JSON.parse(v);if(typeof v!=='string')fail('Expected string')}else if(v.includes('"'))fail('Invalid quote');o[k]=v}
 if(action==='create'){
  fields(o,['template'],['seconds','theme','format','title','model','music','sound','engine','fps']);
  const template=val(o.template),request={template};
  if(!own(templateCatalog(),template))fail('Unknown template');
  if(own(o,'seconds'))request.seconds=number(o.seconds);if(own(o,'fps'))request.fps=number(o.fps);
  if(own(o,'theme'))request.theme=o.theme;if(own(o,'model'))request.model=o.model;
  if(own(o,'music'))request.music={enabled:bool(o.music)};if(own(o,'sound'))request.sound={enabled:bool(o.sound)};
  if(own(o,'format')){const f=val(o.format);if(!own(formats,f))fail('Unknown format');Object.assign(request,formats[f])}
  if(own(o,'title')){request.scenes=templateCatalog()[template].scenes;request.scenes[0].title=o.title}
  return validateCommand({version:1,action:'create',module:'template',request,engine:val(o.engine??'auto')})
 }
 if(action==='edit'){
  const op={...o,type:val(o.type??'')};if(own(op,'property'))op.property=val(op.property);if(own(op,'kind'))op.kind=val(op.kind);
  for(const k of ['frames','index','start','end','sourceStart','frame'])if(own(op,k))op[k]=number(op[k]);
  if(own(op,'ease'))op.ease=val(op.ease);
  if(own(op,'value')){if(['transform','key-add','audio-gain'].includes(op.type))op.value=number(op.value);else if(['layer-hidden','audio-mute'].includes(op.type))op.value=bool(op.value);else if(op.property==='backend')op.value=val(op.value)}
  return validateCommand({version:1,action:'edit',operations:[op]})
 }
 fail('Unknown verb: '+action)
}
export function validateCommand(input){
 safe(input);if(!plain(input)||input.version!==1)fail('Command version must be 1');
 if(input.action==='create'){
  fields(input,['version','action','module','request'],['engine']);if(!['template','campaign','trailer','social','blank'].includes(input.module)||!plain(input.request)||!engines.includes(input.engine??'auto'))fail('Invalid creation command');
  if(input.module==='blank'&&Object.keys(input.request).length)fail('Blank request must be empty');
 }else if(input.action==='edit'){
  fields(input,['version','action','operations']);if(!Array.isArray(input.operations)||!input.operations.length||input.operations.length>40)fail('Expected 1–40 operations');
  for(const op of input.operations){
   if(!plain(op)||!own(definitions,op.type))fail('Unsupported edit operation');
   const [req,opt]=definitions[op.type];fields(op,['type',...req],opt);
   for(const k of ['scene','layer','clip','track','asset','ref'])if(own(op,k)&&(typeof op[k]!=='string'||!op[k]||op[k].length>100))fail('Invalid target: '+k);
   for(const k of ['frames','index','start','end','sourceStart','frame'])if(own(op,k)&&(!Number.isInteger(op[k])||op[k]<0))fail('Invalid frame/index: '+k);
   if(['transform','key-add','key-remove'].includes(op.type)&&!['x','y','scale','rotation','opacity'].includes(op.property))fail('Invalid transform property');
   if(['transform','key-add','audio-gain'].includes(op.type)&&!Number.isFinite(op.value))fail('Invalid numeric value');
   if(['layer-hidden','audio-mute'].includes(op.type)&&typeof op.value!=='boolean')fail('Expected boolean');
   if(op.type==='scene-color'&&(typeof op.value!=='string'||!/^#[0-9a-f]{6}$/i.test(op.value)))fail('Invalid color');
   if(op.type==='object-add'&&(!['text','rect','circle','model'].includes(op.kind)||op.kind==='model'&&!op.ref))fail('Invalid object kind');
   if(op.type==='object-prop'&&!['text','color','backend'].includes(op.property))fail('Unsupported object property');
   if(own(op,'ease')&&!['linear','smooth','in','out'].includes(op.ease))fail('Invalid easing');
  }
 }else fail('Unknown command action');
 return clone(input)
}
export function readCommand(input){if(typeof input!=='string'||input.length>120000)fail('Invalid command size');return input.trim().startsWith('{')?validateCommand(JSON.parse(input)):parseText(input)}
export function compileCommand(command,current){
 const c=validateCommand(command);
 if(c.action==='create'){
  const builders={template:instantiateTemplate,campaign:buildCampaign,trailer:buildTrailer,social:buildSocial,blank:blankProject};
  const p=builders[c.module](c.request);if(c.engine&&c.engine!=='auto'){delete p.renderBackend;for(const a of Object.values(p.assets))if(a.type==='model3d'&&a.kind==='object')a.props.backend=c.engine}
  if(c.request.goal!==undefined)p.commandGoal=c.request.goal;
  return validateTimeline(p)
 }
 let p=clone(validateTimeline(current));
 for(const op of c.operations)p=editorEdit(p,op);
 return p
}
export async function preflightCommand(command,current,{library,manifest,available}={}){
 const project=compileCommand(command,current),plan=await prepareProductionProject(project,{library,available,goal:project.commandGoal??'balanced'});
 const frames=Array.from({length:project.durationInFrames},(_,i)=>i);
 const needed=await requiredOfflineFrames(plan.project,frames);
 if(needed.length){const m=typeof manifest==='function'?await manifest():manifest;await verifyOfflineCoverage(plan.project,frames,m)}
 return {project,decisions:plan.decisions,offlineFrames:needed.length,summary:{id:project.id,width:project.width,height:project.height,frames:project.durationInFrames,scenes:project.scenes.length,audioTracks:project.audioTracks.length}}
}
export function commitCommand(editor,preview,expected){if(editor.save()!==expected)fail('Project changed; preview again');return editor.load(saveProject(preview.project))}
