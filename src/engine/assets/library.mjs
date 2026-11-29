import {createMemo} from '../performance/memo.mjs';
import {loadModel} from '../3d/loader.mjs';
import {embeddedGlb} from '../render/three.mjs';
import {validateTimeline} from '../timeline/project.mjs';
import {backendId} from '../render/session.mjs';
const id=s=>typeof s==='string'&&/^[a-z][a-z0-9-]{0,79}$/.test(s);
const hex=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const allowed={'model-json':'json','model-glb':'glb',material:'json',texture:'png',environment:'hdr'};
const roles=['baseColor','roughness','metalness','normal','ao','emissive'];
const licenses=['LicenseRef-SEFA-Original','CC0-1.0','CC-BY-4.0','MIT','Apache-2.0'];
const validColor=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
const fail=s=>{throw Error(s)};
// Buffer.slice() aliases memory; normalize to owned plain Uint8Array before hashing.
const bytesOf=b=>b instanceof Uint8Array?Uint8Array.from(b):new Uint8Array(b).slice();
export async function assetHash(bytes){const d=await globalThis.crypto.subtle.digest('SHA-256',bytesOf(bytes));return Array.from(new Uint8Array(d),b=>b.toString(16).padStart(2,'0')).join('')}
export function assetBase64(bytes){const b=bytesOf(bytes);let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)}
export const fromBase64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const allAssets=m=>[...m.assets,...(m.extraAssets??[])];
export function validateAssetManifest(m){
 if(m?.schemaVersion!==1||!Array.isArray(m.assets)||(m.extraAssets!==undefined&&!Array.isArray(m.extraAssets))||m.assets.length+(m.extraAssets?.length??0)>2000)fail('Invalid library manifest');
 const ids=new Set(),paths=new Set();
 for(const a of allAssets(m)){
  if(!id(a.id)||ids.has(a.id)||!Object.hasOwn(allowed,a.kind)||a.format!==allowed[a.kind])fail('Invalid or duplicate asset id/kind');
  if(typeof a.path!=='string'||!a.path.split('/').every(s=>/^[a-z0-9][a-z0-9._-]*$/.test(s))||!a.path.endsWith('.'+a.format)||paths.has(a.path))fail('Invalid or duplicate asset path');
  if(!hex(a.sha256)||!Number.isInteger(a.bytes)||a.bytes<=0||a.bytes>18000000)fail('Invalid asset integrity metadata');
  const l=a.license;if(!l||!licenses.includes(l.id)||![l.author,l.source,l.attribution].every(x=>typeof x==='string'&&x.trim()))fail('Missing license provenance');
  if(l.id!=='LicenseRef-SEFA-Original'&&(!/^https:\/\//.test(l.source)||!/^https:\/\//.test(l.url||'')))fail('External license requires source and license URL');
  if(a.kind==='texture'&&(!['srgb','linear'].includes(a.colorSpace)||!Number.isInteger(a.width)||!Number.isInteger(a.height)||a.width<1||a.height<1||a.width*a.height>16777216))fail('Invalid texture metadata');
  ids.add(a.id);paths.add(a.path);
 }
 return m;
}
export function validatePbr(m){
 if(!m||!validColor(m.baseColor)||![m.metallic,m.roughness,m.emissive??0].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||m.maps&&typeof m.maps!=='object'||Array.isArray(m.maps))fail('Invalid PBR material');
 for(const [role,ref] of Object.entries(m.maps||{}))if(!roles.includes(role)||!id(ref))fail('Invalid PBR map role');
 return m;
}
export function createAssetLibrary(manifest,readBytes,{rawMaxBytes=32*1048576,rawMaxEntries=128}={}){
 validateAssetManifest(manifest);if(typeof readBytes!=='function')fail('Asset reader required');
 const index=new Map(allAssets(manifest).map(a=>[a.id,JSON.parse(JSON.stringify(a))])),cache=createMemo({maxBytes:rawMaxBytes,maxEntries:rawMaxEntries,size:v=>v.byteLength,copy:v=>v.slice()}),derived=createMemo();
 const entry=(ref,kind)=>{const a=index.get(ref);if(!a||kind&&a.kind!==kind)fail('Missing or incompatible library asset: '+ref);return a};
 async function bytes(ref,kind){const a=entry(ref,kind);return cache.get(ref,async()=>{const b=bytesOf(await readBytes(a.path));if(b.length!==a.bytes||await assetHash(b)!==a.sha256)fail('Asset integrity mismatch: '+ref);return b})}
 async function json(ref,kind){return JSON.parse(new TextDecoder().decode(await bytes(ref,kind)))}
 async function model(ref){const a=entry(ref);if(a.kind==='model-json'){const model=await json(ref,'model-json');loadModel(model);return {model}}if(a.kind==='model-glb'){const glbBase64=assetBase64(await bytes(ref,'model-glb'));embeddedGlb(glbBase64);return {glbBase64}}fail('Not a model: '+ref)}
 async function material(ref){const m=validatePbr(await json(ref,'material')),maps={};for(const [role,key] of Object.entries(m.maps||{})){const a=entry(key,'texture'),colorSpace=['baseColor','emissive'].includes(role)?'srgb':'linear';if(a.colorSpace!==colorSpace)fail('Texture color space mismatch: '+role);const b=await bytes(key,'texture');if(b.length<33||b[0]!==137||b[1]!==80||b[2]!==78||b[3]!==71)fail('Invalid PNG texture');const d=new DataView(b.buffer,b.byteOffset,b.byteLength);if(d.getUint32(16)!==a.width||d.getUint32(20)!==a.height)fail('PNG texture dimensions mismatch');maps[role]={base64:assetBase64(b),colorSpace,width:a.width,height:a.height,sha256:a.sha256}}return {...m,maps}}
 async function environment(ref){const a=entry(ref,'environment'),b=await bytes(ref,'environment');if(!new TextDecoder().decode(b.subarray(0,11)).startsWith('#?RADIANCE'))fail('Invalid Radiance HDR');return {base64:assetBase64(b),sha256:a.sha256}}
 return {entry:(ref,kind)=>JSON.parse(JSON.stringify(entry(ref,kind))),bytes,json,model:ref=>derived.get('model:'+ref,()=>model(ref)),material:ref=>derived.get('material:'+ref,()=>material(ref)),environment:ref=>derived.get('environment:'+ref,()=>environment(ref)),cacheStats:()=>derived.stats(),rawCacheStats:()=>cache.stats(),clearCaches:()=>{cache.clear();derived.clear()},list:()=>[...index.values()].map(a=>JSON.parse(JSON.stringify(a)))};
}
export async function resolveLibraryProject(project,library){
 validateTimeline(project);const p=JSON.parse(JSON.stringify(project));
 for(const a of Object.values(p.assets)){
  if(a.kind!=='object'||a.type!=='model3d')continue;
  const v=a.props||{},backend=backendId(p,v),has=v.libraryModel||v.libraryMaterials||v.libraryEnvironment;if(!has)continue;
  if(v.libraryModel){if(v.model||v.glbBase64)fail('Library model conflicts with inline model');Object.assign(v,await library.model(v.libraryModel))}
  if(v.glbBase64&&backend!=='three')fail('Library GLB currently requires Three.js');
  const materials={};
  for(const [name,ref] of Object.entries(v.libraryMaterials||{})){
   if(['__proto__','constructor','prototype'].includes(name))fail('Unsafe material binding');
   const m=await library.material(ref);
   if(v.model){if(!Object.hasOwn(v.model.materials,name))fail('Unknown model material: '+name);const {baseColor,metallic,roughness,emissive=0}=m;Object.assign(v.model.materials[name],{baseColor,metallic,roughness,emissive})}
   if(backend!=='three'&&(v.glbBase64||Object.keys(m.maps).length))fail('File PBR maps currently require Three.js');
   if(backend==='three')materials[name]=m;
  }
  let environment=null;if(v.libraryEnvironment){if(backend!=='three')fail('Library HDRI currently requires Three.js');environment=await library.environment(v.libraryEnvironment)}
  if(backend==='three'&&(Object.keys(materials).length||environment))v.libraryResources={materials,environment};
  delete v.libraryModel;delete v.libraryMaterials;delete v.libraryEnvironment;
 }
 return validateTimeline(p);
}
