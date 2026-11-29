import {canonical,requestIdentity,BLENDER_VERSION} from './blender-packet.mjs';
export async function sha256Bytes(bytes){const d=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(d),x=>x.toString(16).padStart(2,'0')).join('')}
export const packetKey=packet=>sha256Bytes(new TextEncoder().encode(canonical(packet)));
export const requestKey=(props,source)=>sha256Bytes(new TextEncoder().encode(requestIdentity(props,source)));
export function createBlenderBackend(manifest,{readBytes,decodeImage}={}){
 if(manifest?.schemaVersion!==2||manifest.blenderVersion!==BLENDER_VERSION||!Array.isArray(manifest.entries))throw Error('Invalid Blender frame manifest');
 const entries=new Map();for(const e of manifest.entries){if(!/^[a-f0-9]{64}$/.test(e.key)||!/^[a-f0-9]{64}$/.test(e.sha256)||e.file!==e.key+'.png'||!Number.isInteger(e.source)||e.source<0||entries.has(e.key))throw Error('Invalid or duplicate Blender frame entry');entries.set(e.key,e)}
 const prepared=new Map(),images=new Map();let disposed=false;
 const load=readBytes??(async()=>{throw Error('Blender frame reader is required')});
 const decode=decodeImage??(bytes=>createImageBitmap(new Blob([bytes],{type:'image/png'})));
 async function prepare(p){
  if(disposed)throw Error('Blender backend disposed');if(prepared.has(p))return;
  const frames=new Map();
  for(const source of new Set(manifest.entries.map(e=>e.source))){
   const key=await requestKey(p,source),e=entries.get(key);if(!e)continue;
   let im=images.get(key);if(!im){const bytes=await load(e.file);if(await sha256Bytes(bytes)!==e.sha256)throw Error('Blender PNG hash mismatch');im=await decode(bytes);if(im.width!==(p.render?.width??640)||im.height!==(p.render?.height??360)){im.close?.();throw Error('Blender PNG size mismatch')}if(disposed){im.close?.();throw Error('Blender backend disposed')}images.set(key,im)}
   frames.set(source,im);
  }
  prepared.set(p,frames);
 }
 function draw(ctx,p,e){const im=prepared.get(p)?.get(e.local);if(!im||disposed)throw Error('Missing cached Blender source frame: '+e.local);ctx.drawImage(im,-im.width/2,-im.height/2,im.width,im.height)}
 function dispose(){if(disposed)return;disposed=true;for(const im of images.values())im.close?.();images.clear();prepared.clear()}
 return {id:'blender',prepare,draw,dispose};
}
