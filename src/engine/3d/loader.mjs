import {geometry,primitives3D} from './geometry.mjs';
import {material,texture} from './material.mjs';
import {validateTracks} from '../animation.mjs';
import {transformAt} from './transform.mjs';
function resolve(raw,n){if(!/^-?\d+$/.test(raw))throw Error('Invalid OBJ index');let i=Number(raw);i=i<0?n+i:i-1;if(i<0||i>=n)throw Error('OBJ index out of range');return i}
export function parseOBJ(text){if(typeof text!=='string')throw Error('Expected OBJ text');const source=[],tex=[],v=[],uv=[],f=[];let hasUV=true;
for(const raw of text.split(/\r?\n/)){const line=raw.split('#')[0].trim();if(!line)continue;const [tag,...p]=line.split(/\s+/);if(tag==='v'||tag==='vt'){const count=tag==='v'?3:2,n=p.slice(0,count).map(Number);if(n.length!==count||!n.every(Number.isFinite))throw Error('Invalid OBJ vertex');(tag==='v'?source:tex).push(n)}else if(tag==='f'){if(p.length<3)throw Error('Invalid OBJ face');let indices=p.map(s=>{let [a,b]=s.split('/');v.push(source[resolve(a,source.length)]);if(b){uv.push(tex[resolve(b,tex.length)])}else{uv.push([0,0]);hasUV=false}return v.length-1});for(let i=1;i<indices.length-1;i++)f.push([indices[0],indices[i],indices[i+1]])}}
return geometry(v,f,hasUV?uv:null)}
export function loadModel(input){const data=typeof input==='string'?JSON.parse(input):input;if(!data||typeof data!=='object'||!Array.isArray(data.nodes))throw Error('Invalid model');
const geometries=Object.fromEntries(Object.entries(data.geometries||{}).map(([id,g])=>{let value;if(g.kind==='obj')value=parseOBJ(g.source);else if(g.kind==='mesh')value=geometry(g.vertices,g.triangles,g.uvs??null);else{if(!Object.hasOwn(primitives3D,g.kind))throw Error('Unknown geometry '+g.kind);value=primitives3D[g.kind](...(g.args||[]))}return [id,value]}));
const textures=Object.fromEntries(Object.entries(data.textures||{}).map(([id,t])=>[id,texture(t)]));
const materials=Object.fromEntries(Object.entries(data.materials||{}).map(([id,m])=>{let v=material(m);if(v.texture&&!Object.hasOwn(textures,v.texture))throw Error('Unknown texture '+v.texture);return [id,v]}));
const ids=new Set(),active=new Set();function visit(n){if(!n||typeof n.id!=='string'||!n.id||ids.has(n.id)||active.has(n))throw Error('Invalid or duplicate model node');ids.add(n.id);active.add(n);if(n.geometry&&(!Object.hasOwn(geometries,n.geometry)||!Object.hasOwn(materials,n.material)))throw Error('Unknown model reference');if(n.children!==undefined&&!Array.isArray(n.children))throw Error('Invalid children');validateTracks(n.tracks);transformAt(n,0);(n.children||[]).forEach(visit);active.delete(n)}
data.nodes.forEach(visit);return {geometries,textures,materials,nodes:data.nodes}}

// Browser File/Blob-like input; no network, path traversal or upload needed.
export async function loadModelFile(file){if(!file||typeof file.name!=='string'||typeof file.text!=='function')throw Error('Invalid model file');const source=await file.text();if(/\.json$/i.test(file.name))return loadModel(source);if(/\.obj$/i.test(file.name))return loadModel({geometries:{asset:{kind:'obj',source}},materials:{default:{}},nodes:[{id:'imported',geometry:'asset',material:'default'}]});throw Error('Unsupported model extension')}
