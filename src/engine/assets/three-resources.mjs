import * as T from 'three';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {fromBase64} from './library.mjs';
const bindings={baseColor:'map',roughness:'roughnessMap',metalness:'metalnessMap',normal:'normalMap',ao:'aoMap',emissive:'emissiveMap'};
export async function prepareLibraryResources({p,scene,root,renderer}){
 const r=p.libraryResources;if(!r)return;
 const made=new Set();let target;
 try{
  if(r.environment){const data=fromBase64(r.environment.base64),hdr=new RGBELoader().parse(data.buffer);const tex=new T.DataTexture(hdr.data,hdr.width,hdr.height,T.RGBAFormat,hdr.type);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.LinearSRGBColorSpace;tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.flipY=true;tex.needsUpdate=true;
   const pm=new T.PMREMGenerator(renderer);try{target=pm.fromEquirectangular(tex);scene.environment=target.texture}finally{pm.dispose();tex.dispose()}}
  const materialIndex=new Map();root.traverse(o=>{if(o.isMesh)for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m){if(!materialIndex.has(m.name))materialIndex.set(m.name,new Set());materialIndex.get(m.name).add(m)}});
  for(const [name,config] of Object.entries(r.materials||{})){
   const mats=materialIndex.get(name);if(!mats?.size)throw Error('Missing material binding: '+name);
   const maps={};
   for(const [role,a] of Object.entries(config.maps||{})){
    const bytes=fromBase64(a.base64),bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}),{colorSpaceConversion:'none',imageOrientation:p.glbBase64?'none':'flipY'});
    if(bitmap.width!==a.width||bitmap.height!==a.height){bitmap.close();throw Error('Decoded texture dimensions mismatch')}
    const tex=new T.Texture(bitmap);tex.colorSpace=a.colorSpace==='srgb'?T.SRGBColorSpace:T.NoColorSpace;tex.flipY=false;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.needsUpdate=true;made.add(tex);maps[role]=tex;
   }
   for(const m of mats){if(!m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial)throw Error('Material does not support PBR: '+name);m.color.set(config.baseColor);m.metalness=config.metallic;m.roughness=config.roughness;m.emissive.set(config.baseColor);m.emissiveIntensity=config.emissive??0;for(const [role,tex] of Object.entries(maps))m[bindings[role]]=tex;m.needsUpdate=true}
  }
  return ()=>{target?.dispose();for(const t of made){t.image?.close?.();t.dispose()}};
 }catch(e){target?.dispose();for(const t of made){t.image?.close?.();t.dispose()}throw e}
}
