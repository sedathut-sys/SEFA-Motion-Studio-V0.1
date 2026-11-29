import {canonical,buildBlenderPacket,BLENDER_VERSION} from './blender-packet.mjs';
export async function sha256Bytes(bytes){const d=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(d),x=>x.toString(16).padStart(2,'0')).join('')}
export const packetKey=packet=>sha256Bytes(new TextEncoder().encode(canonical(packet)));
export function createBlenderBackend(manifest,{readBytes,decodeImage}={}){
 if(manifest?.schemaVersion!==1||manifest.blenderVersion!==BLENDER_VERSION||!Array.isArray(manifest.entries))throw Error('Invalid Blender frame manifest');
 const entries=new Map();for(const e of manifest.entries){if(!/^[a-f0-9]{64}$/.test(e.key)||!/^[a-f0-9]{64}$/.test(e.sha256)||e.file!==e.key+'.png'||!Number.isInteger(e.source)||e.source<0||entries.has(e.key))throw Error('Invalid or duplicate Blender frame entry');entries.set(e.key,e)}
 const prepared=new Map(),images=new Map();let disposed=false;
 const load=readBytes??(async()=>{throw Error('Blender frame reader is required')});
 const decode=decodeImage??(bytes=>createImageBitmap(new Blob([bytes],{type:'image/png'})));
 async function prepare(p){
  if(disposed)throw Error('Blender backend disposed');if(prepared.has(p))return;
  const frames=new Map();
  for(const source of new Set(manifest.entries.map(e=>e.source))){
   const packet=buildBlenderPacket(p,source),key=await packetKey(packet),e=entries.get(key);if(!e)continue;
   let im=images.get(key);if(!im){const bytes=await load(e.file);if(await sha256Bytes(bytes)!==e.sha256)throw Error('Blender PNG hash mismatch');im=await decode(bytes);if(im.width!==packet.width||im.height!==packet.height){im.close?.();throw Error('Blender PNG size mismatch')}if(disposed){im.close?.();throw Error('Blender backend disposed')}images.set(key,im)}
   frames.set(source,im);
  }
  if(!frames.size)throw Error('No prepared Blender frames for model');
  prepared.set(p,frames);
 }
 function draw(ctx,p,e){const im=prepared.get(p)?.get(e.local);if(!im||disposed)throw Error('Missing cached Blender source frame: '+e.local);ctx.drawImage(im,-im.width/2,-im.height/2,im.width,im.height)}
 function dispose(){if(disposed)return;disposed=true;for(const im of images.values())im.close?.();images.clear();prepared.clear()}
 return {id:'blender',prepare,draw,dispose};
}
