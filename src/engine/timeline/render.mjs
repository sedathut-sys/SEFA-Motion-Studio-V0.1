import {base64Bytes} from '../assets/media.mjs';
import {timelineAt,activeClips} from './project.mjs';
import {clock} from '../timing.mjs';
import {cameraAt,applyCamera} from '../camera.mjs';
import {lightAt,drawLight} from '../lighting.mjs';
import {objectAt,drawObject,primitives} from '../objects.mjs';
import {typeRenderers} from '../type/render.mjs';
import {textMesh,textModel} from '../type/extrude.mjs';
import {fxRenderers} from '../fx/render.mjs';
import {effectPreset} from '../fx/presets.mjs';
import {loadModel} from '../3d/loader.mjs';
import {drawRasterModel} from '../3d/raster.mjs';
import {cameraState} from '../3d/camera.mjs';
import {skeleton} from '../motion/rig.mjs';
import {motionLibrary,motionClip,sampleClip} from '../motion/clips.mjs';
import {bindModel} from '../motion/binding.mjs';
const cache=new WeakMap();
function cached(p,f){if(!cache.has(p))cache.set(p,f());return cache.get(p)}
function camera(p,e,nodes=[]){return cameraState(p.camera||{},e.local,nodes)}
export const timelineRenderers={...primitives,...typeRenderers,...fxRenderers,
 model3d(ctx,p,e){const model=cached(p.model,()=>loadModel(p.model));drawRasterModel(ctx,model,e.local,{...p.render,camera:camera(p,e,model.nodes)})},
 rig3d(ctx,p,e){const model=cached(p.model,()=>loadModel(p.model)),rig=cached(p.joints,()=>skeleton(p.joints)),clip=typeof p.motion==='string'?motionLibrary[p.motion]:cached(p.motion,()=>motionClip(p.motion));if(!clip)throw Error('Unknown motion clip');const posed=bindModel(model,rig,p.attachments,sampleClip(clip,e.local/e.time.fps));drawRasterModel(ctx,posed,e.local,{...p.render,camera:camera(p,e,posed.nodes)})},
 extrudedText(ctx,p,e){const mesh=textMesh(p.text,p.mesh),model=textModel(mesh,p.material,p.transform);drawRasterModel(ctx,model,e.local,{...p.render,camera:camera(p,e,model.nodes)})},
 presetFX(ctx,p,e){fxRenderers.particles(ctx,{emitters:cached(p,()=>effectPreset(p.preset,p.options)),projection:p.projection},e)}
};
export function sourceFrame(asset,frame,fps){return asset.kind==='image'?asset:asset.frames[Math.floor(frame*asset.frameRate/fps)]}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
const imageCache=new WeakMap();
function pixelImage(a){if(imageCache.has(a))return imageCache.get(a);const c=canvas(a.width,a.height),ctx=c.getContext('2d'),im=ctx.createImageData(a.width,a.height);im.data.set(a.rgbaBase64?base64Bytes(a.rgbaBase64):a.pixels);ctx.putImageData(im,0,0);imageCache.set(a,c);return c}
export function renderScene(ctx,p,s,local,registry=timelineRenderers){ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.clearRect(0,0,p.width,p.height);ctx.fillStyle=s.background||'#000';ctx.fillRect(0,0,p.width,p.height);const cam=cameraAt(s.camera,local),light=lightAt(s.light,local);applyCamera(ctx,cam,p.width,p.height);for(const {clip:c,source} of activeClips(s.layers,local)){const a=p.assets[c.asset],isRaster=a.kind!=='object',node={type:isRaster?'timelineRaster':a.type,base:{...a.base,...c.base},tracks:{...a.tracks,...c.tracks},props:a.props||{}},env={scene:s,local:source,time:clock(source,p.fps),camera:cam,light,width:p.width,height:p.height};const r=isRaster?{...registry,timelineRaster(ctx){const image=sourceFrame(a,source,p.fps),w=c.displayWidth??image.width,h=c.displayHeight??image.height;ctx.drawImage(pixelImage(image),-w/2,-h/2,w,h)}}:registry;drawObject(ctx,node,objectAt(node,source),env,r)}if(s.light?.overlay)drawLight(ctx,light)}finally{ctx.restore()}}
const surfaces=new WeakMap();
export function renderTimeline(ctx,p,frame,registry=timelineRenderers){const t=timelineAt(p,frame);if(!t.previous){renderScene(ctx,p,t.current,t.local,registry);return}let pair=surfaces.get(ctx);if(!pair||pair[0].width!==p.width||pair[0].height!==p.height){pair=[canvas(p.width,p.height),canvas(p.width,p.height)];surfaces.set(ctx,pair)}renderScene(pair[0].getContext('2d'),p,t.previous,t.previousLocal,registry);renderScene(pair[1].getContext('2d'),p,t.current,t.local,registry);ctx.save();try{ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.drawImage(pair[0],0,0);if(t.type==='wipe'){ctx.beginPath();ctx.rect(0,0,p.width*t.mix,p.height);ctx.clip()}else ctx.globalAlpha=t.mix;ctx.drawImage(pair[1],0,0)}finally{ctx.restore()}}
