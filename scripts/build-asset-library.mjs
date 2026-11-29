// Original reusable fixtures. No external content or runtime network access.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {deflateSync} from 'node:zlib';
const root=process.argv[2]||'public/library',assets=[];
const license={id:'LicenseRef-SEFA-Original',author:'SEFA Motion Studio',source:'scripts/build-asset-library.mjs',attribution:'Original procedural SEFA fixture; no third-party asset. No additional redistribution license is granted by this metadata.'};
const hash=b=>createHash('sha256').update(b).digest('hex');
function add(id,kind,format,path,bytes,extra={}){const b=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes);mkdirSync(dirname(join(root,path)),{recursive:true});writeFileSync(join(root,path),b);assets.push({id,kind,format,path,bytes:b.length,sha256:hash(b),license,...extra})}
const json=x=>JSON.stringify(x,null,2)+'\n';
const modelA={geometries:{base:{kind:'cylinder',args:[1.4,.24,48]},top:{kind:'sphere',args:[.8,48,32]}},materials:{base:{baseColor:'#334a67',metallic:.65,roughness:.35},top:{baseColor:'#a4b7d2',metallic:.8,roughness:.24}},nodes:[{id:'base',geometry:'base',material:'base',transform:{ty:-.75}},{id:'orb',geometry:'top',material:'top',transform:{ty:.16}}]};
const modelB={geometries:{frame:{kind:'box',args:[1.6,1.1,.7]},dial:{kind:'cylinder',args:[.38,.12,40]}},materials:{frame:{baseColor:'#24374b',metallic:.2,roughness:.48},dial:{baseColor:'#d1a66d',metallic:.9,roughness:.26}},nodes:[{id:'frame',geometry:'frame',material:'frame',children:[{id:'dial',geometry:'dial',material:'dial',transform:{tz:.4,rx:Math.PI/2}}]}]};
add('studio-pedestal','model-json','json','models/studio-pedestal.json',json(modelA));add('modular-device','model-json','json','models/modular-device.json',json(modelB));
function glb(){
 const j={asset:{version:'2.0',generator:'SEFA original library'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{byteLength:0}]},parts=[];let offset=0;
 function view(array,target){const b=Buffer.from(array.buffer,array.byteOffset,array.byteLength);const i=j.bufferViews.length;j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target});parts.push(b);offset+=b.length;const pad=(4-offset%4)%4;if(pad){parts.push(Buffer.alloc(pad));offset+=pad}return i}
 function attr(a,type,target=34962){const array=a.array,componentType=array instanceof Float32Array?5126:array instanceof Uint32Array?5125:5123,i=j.accessors.length,o={bufferView:view(array,target),componentType,count:a.count,type};if(type==='VEC3'&&target===34962){o.min=[Infinity,Infinity,Infinity];o.max=[-Infinity,-Infinity,-Infinity];for(let k=0;k<a.count;k++)for(let c=0;c<3;c++){const x=array[k*3+c];o.min[c]=Math.min(o.min[c],x);o.max[c]=Math.max(o.max[c],x)}}j.accessors.push(o);return i}
 function mat(name,color,metal,rough){const i=j.materials.length;j.materials.push({name,pbrMetallicRoughness:{baseColorFactor:[...new T.Color(color).toArray(),1],metallicFactor:metal,roughnessFactor:rough}});return i}
 const cabinet=mat('Cabinet','#243a50',.15,.48),metal=mat('BrushedMetal','#bfc9d2',.9,.4),rubber=mat('Rubber','#171d26',.02,.72),rim=mat('Rim','#ba9163',.85,.28),floor=mat('Floor','#46566a',.1,.62);
 function mesh(name,g,m,t=[0,0,0],rot=null,scale=null){const attributes={POSITION:attr(g.attributes.position,'VEC3'),NORMAL:attr(g.attributes.normal,'VEC3'),TEXCOORD_0:attr(g.attributes.uv,'VEC2')},p={attributes,material:m};if(g.index)p.indices=attr(g.index,'SCALAR',34963);const mesh=j.meshes.length;j.meshes.push({name,primitives:[p]});const node={name,mesh,translation:t};if(rot)node.rotation=new T.Quaternion().setFromEuler(new T.Euler(...rot)).toArray();if(scale)node.scale=scale;j.scenes[0].nodes.push(j.nodes.length);j.nodes.push(node);g.dispose()}
 mesh('Cabinet',new RoundedBoxGeometry(3.2,2.03,1.38,4,.16),cabinet,[0,.44,0]);
 mesh('Front plate',new RoundedBoxGeometry(2.98,1.84,.14,3,.07),metal,[0,.44,.71]);
 for(const x of [-.78,.78]){
  mesh('Driver surround',new T.CylinderGeometry(.67,.67,.14,64),rubber,[x,.45,.86],[Math.PI/2,0,0]);
  mesh('Ring',new T.TorusGeometry(.59,.055,12,72),rim,[x,.45,.96]);
  mesh('Driver cone',new T.SphereGeometry(.54,48,24),rubber,[x,.45,.94],null,[1,1,.24]);
  mesh('Dust cap',new T.SphereGeometry(.22,32,16),metal,[x,.45,1.09],null,[1,1,.26]);
 }
 for(let i=0;i<3;i++)mesh('Control '+i,new T.CylinderGeometry(.105,.105,.09,24),i===1?rim:metal,[-.3+i*.3,1.49,0]);
 for(const x of [-1.08,1.08])mesh('Foot',new RoundedBoxGeometry(.52,.15,.82,2,.04),rubber,[x,-.65,0]);
 mesh('Plinth',new T.CylinderGeometry(2.05,2.1,.28,80),floor,[0,-.87,0]);
 mesh('Studio floor',new T.BoxGeometry(12,.12,10),floor,[0,-1.07,0]);
 j.buffers[0].byteLength=offset;const binary=Buffer.concat(parts),jb=Buffer.from(JSON.stringify(j));const pad=(4-jb.length%4)%4,jdata=Buffer.concat([jb,Buffer.alloc(pad,32)]),header=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);
 header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(28+jdata.length+binary.length,8);jh.writeUInt32LE(jdata.length);jh.writeUInt32LE(0x4e4f534a,4);bh.writeUInt32LE(binary.length);bh.writeUInt32LE(0x004e4942,4);return Buffer.concat([header,jh,jdata,bh,binary]);
}
add('speaker-display','model-glb','glb','models/speaker-display.glb',glb());
const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
function crc(b){let c=0xffffffff;for(const v of b)c=crcTable[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function chunk(type,data){const name=Buffer.from(type),head=Buffer.alloc(4),tail=Buffer.alloc(4);head.writeUInt32BE(data.length);tail.writeUInt32BE(crc(Buffer.concat([name,data])));return Buffer.concat([head,name,data,tail])}
const size=128,clamp=n=>Math.min(255,Math.max(0,Math.round(n)));
function png(fn){const raw=Buffer.alloc(size*(size*4+1));for(let y=0;y<size;y++)for(let x=0;x<size;x++){const c=fn(x,y),i=y*(size*4+1)+1+x*4;for(let k=0;k<4;k++)raw[i+k]=clamp(c[k]??255)}const ih=Buffer.alloc(13);ih.writeUInt32BE(size);ih.writeUInt32BE(size,4);ih[8]=8;ih[9]=6;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])}
const wave=(x,y)=>Math.sin(y*.88+x*.03)*.55+Math.sin(y*2.7)*.22+Math.sin(y*.19+x*.07)*.23;
function tex(id,space,fn){add(id,'texture','png','textures/'+id+'.png',png(fn),{colorSpace:space,width:size,height:size})}
tex('metal-color','srgb',(x,y)=>{const d=wave(x,y)*28;return [178+d,194+d,205+d]});
tex('metal-roughness','linear',(x,y)=>[255,110+wave(x,y)*47,255]);
tex('metal-normal','linear',(x,y)=>[128,128+wave(x,y)*40,250]);
tex('metal-metalness','linear',(x,y)=>[255,255,215+wave(x,y)*20]);
tex('cabinet-color','srgb',(x,y)=>{const d=(Math.sin(x*1.9)*Math.cos(y*1.9))*13;return [35+d,65+d,82+d]});
tex('cabinet-normal','linear',(x,y)=>[128+Math.sin(x*1.9)*22,128+Math.sin(y*1.9)*22,252]);
const mat=(id,data)=>add(id,'material','json','materials/'+id+'.json',json(data));
mat('brushed-alloy',{baseColor:'#ffffff',metallic:1,roughness:.95,emissive:0,maps:{baseColor:'metal-color',roughness:'metal-roughness',metalness:'metal-metalness',normal:'metal-normal'}});
mat('woven-cabinet',{baseColor:'#ffffff',metallic:.12,roughness:.58,emissive:0,maps:{baseColor:'cabinet-color',normal:'cabinet-normal'}});
mat('satin-brass',{baseColor:'#cba66d',metallic:.85,roughness:.29,emissive:0,maps:{}});
mat('soft-charcoal',{baseColor:'#283342',metallic:.05,roughness:.75,emissive:0,maps:{}});
function hdr(){const w=128,h=64,parts=[Buffer.from('#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y '+h+' +X '+w+'\n')];for(let y=0;y<h;y++){const channels=Array.from({length:4},()=>Buffer.alloc(w));for(let x=0;x<w;x++){const u=(x+.5)/w*2*Math.PI,v=(y+.5)/h*Math.PI,strip=8*Math.max(0,Math.cos(u-.6)*Math.sin(v))**55+5*Math.max(0,Math.cos(u-4.4)*Math.sin(v))**32,sky=.17+.30*Math.max(0,Math.cos(v)),rgb=[sky*.72+strip,sky*.88+strip*.89,sky+strip*.72],max=Math.max(...rgb),e=Math.floor(Math.log2(max))+1,k=256/2**e;for(let i=0;i<3;i++)channels[i][x]=Math.min(255,Math.floor(rgb[i]*k));channels[3][x]=e+128}
 parts.push(Buffer.from([2,2,w>>8,w&255]));for(const c of channels)parts.push(Buffer.from([128]),c);
 }return Buffer.concat(parts)}
add('studio-hdri','environment','hdr','environments/studio.hdr',hdr());
writeFileSync(join(root,'manifest.json'),json({schemaVersion:1,assets}));
console.log('SEFA_LIBRARY '+JSON.stringify({assets:assets.length,bytes:assets.reduce((s,a)=>s+a.bytes,0),kinds:Object.fromEntries([...new Set(assets.map(a=>a.kind))].map(k=>[k,assets.filter(a=>a.kind===k).length]))}));
