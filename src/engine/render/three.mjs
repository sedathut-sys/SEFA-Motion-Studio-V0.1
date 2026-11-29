import * as T from 'three';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {areaLights,atmosphere} from '../quality/environment.mjs';
import {studioLook} from '../quality/look.mjs';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadModel} from '../3d/loader.mjs';
import {flatten} from '../3d/transform.mjs';
import {cameraState} from '../3d/camera.mjs';
import {lightAt3D} from '../3d/lights.mjs';
import {textureCanvas} from '../3d/material.mjs';

export function toThreeCamera(c,w,h){
 const aspect=w/h,hh=c.orthoHeight/2;
 const cam=c.type==='orthographic'?new T.OrthographicCamera(-hh*aspect,hh*aspect,hh,-hh,c.near,c.far):new T.PerspectiveCamera(c.fov,aspect,c.near,c.far);
 cam.zoom=c.zoom;cam.position.fromArray(c.position);cam.up.fromArray(c.up);cam.lookAt(...c.target);cam.updateProjectionMatrix();return cam;
}
export function toThreeGeometry(raw,g){
 if(raw.kind==='sphere')return new T.SphereGeometry(...raw.args);
 if(raw.kind==='box')return new T.BoxGeometry(...raw.args);
 if(raw.kind==='cylinder'){const [r=1,h=1,n=24]=raw.args||[];return new T.CylinderGeometry(r,r,h,n)}
 if(raw.kind==='plane')return new T.PlaneGeometry(...raw.args);
 const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(g.vertices.flat(),3));
 if(g.uvs)b.setAttribute('uv',new T.Float32BufferAttribute(g.uvs.flat(),2));
 b.setIndex(g.triangles.flat());if(g.normals)b.setAttribute('normal',new T.Float32BufferAttribute(g.normals.flat(),3));else b.computeVertexNormals();return b;
}
// GLB v2, embedded data only: no render-time network fetches, compressed decoders not yet supported.
export function embeddedGlb(base64){
 if(typeof base64!=='string'||base64.length>24000000)throw Error('Invalid GLB data');
 const b=Uint8Array.from(atob(base64),x=>x.charCodeAt(0)),d=new DataView(b.buffer);
 if(b.length<20||d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==b.length||d.getUint32(16,true)!==0x4e4f534a||20+d.getUint32(12,true)>b.length)throw Error('Invalid GLB header');
 const j=JSON.parse(new TextDecoder().decode(b.subarray(20,20+d.getUint32(12,true))));
 for(const a of [...(j.buffers||[]),...(j.images||[])])if(a.uri&&!a.uri.startsWith('data:'))throw Error('External GLB resource forbidden');
 if((j.extensionsRequired||[]).some(x=>['KHR_draco_mesh_compression','KHR_texture_basisu','EXT_meshopt_compression'].includes(x)))throw Error('Compressed GLB requires a decoder');
 return b.buffer;
}
export function createThreeBackend({prepareResources}={}){
 let renderer,environment,disposed=false;const scenes=new Map();
 function collect(scene,resources){scene.traverse(o=>{if(o.geometry)resources.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[])){for(const v of Object.values(m))if(v?.isTexture)resources.add(v);resources.add(m)}if(o.shadow)resources.add(o.shadow)});return resources}
 function release(scene,resources,cleanup,mixer){mixer?.stopAllAction();const original=new Set(resources);collect(scene,resources);cleanup?.();const images=new Set();for(const v of resources){if(original.has(v)&&v.isTexture&&v.image?.close)images.add(v.image);v.dispose?.()}for(const im of images)im.close()}
 function init(){if(renderer)return;renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment();environment=pm.fromScene(room,.04);room.dispose();pm.dispose()}
 function buildMaterial(m,textures,physical){
 const base={color:m.baseColor,metalness:m.metallic,roughness:m.roughness,emissive:m.baseColor,emissiveIntensity:m.emissive};
 const mat=physical?new T.MeshPhysicalMaterial({...base,clearcoat:physical.coat,clearcoatRoughness:physical.coatRoughness,ior:physical.ior,anisotropy:physical.anisotropy,anisotropyRotation:physical.anisotropyRotation}):new T.MeshStandardMaterial(base);
 if(m.texture){const tex=new T.CanvasTexture(textureCanvas(textures[m.texture]));tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;mat.map=tex;mat.color.set('#ffffff')}
 return mat;
 }
 async function prepare(p){
 if(disposed)throw Error('Three backend disposed');if(scenes.has(p))return;const look=studioLook(p),fog=atmosphere(p),areas=areaLights(p);init();const scene=new T.Scene();scene.environment=environment.texture;scene.environmentIntensity=p.render?.environmentStrength??.6;
 if(fog){scene.fog=new T.Fog(fog.color,fog.near,fog.far);scene.background=new T.Color(fog.color)}
 if(areas.length){RectAreaLightUniformsLib.init();for(const a of areas){const l=new T.RectAreaLight(a.color,a.intensity,a.width,a.height);l.position.fromArray(a.position);l.lookAt(...a.target);scene.add(l)}}
 const root=new T.Group();scene.add(root);let model=null,meshes=new Map(),mixer=null,actions=[],cleanup;const resources=new Set();try{
 if(p.glbBase64){const gltf=await new GLTFLoader().parseAsync(embeddedGlb(p.glbBase64),'');root.add(gltf.scene);gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});if(gltf.animations.length){mixer=new T.AnimationMixer(gltf.scene);actions=gltf.animations.map(a=>mixer.clipAction(a));actions[0].play()}}
 else{model=loadModel(p.model);const gs=Object.fromEntries(Object.entries(model.geometries).map(([k,g])=>[k,toThreeGeometry(p.model.geometries[k],g)]));for(const g of Object.values(gs))resources.add(g);const ms=Object.fromEntries(Object.entries(model.materials).map(([k,m])=>{const mat=buildMaterial(m,model.textures,look?.materials[k]);mat.name=k;resources.add(mat);if(mat.map)resources.add(mat.map);return [k,mat]}));for(const n of flatten(model.nodes,0)){const m=new T.Mesh(gs[n.geometry],ms[n.material]);m.matrixAutoUpdate=false;m.castShadow=true;m.receiveShadow=true;root.add(m);meshes.set(n.id,m)}}
 const lights=(p.render?.lights||[]).map(spec=>{const kind=spec.type??'directional';let l=kind==='ambient'?new T.AmbientLight():kind==='point'?new T.PointLight():new T.DirectionalLight();scene.add(l);if(l.isDirectionalLight){scene.add(l.target);Object.assign(l.shadow.camera,{left:-(look?.shadow.extent??7),right:look?.shadow.extent??7,top:look?.shadow.extent??7,bottom:-(look?.shadow.extent??7),near:.1,far:35});l.shadow.camera.updateProjectionMatrix()}if(l.shadow){const size=look?.shadow.mapSize??p.render?.shadowMapSize??1024;l.shadow.mapSize.set(size,size);l.shadow.bias=look?.shadow.bias??-.0002;l.shadow.normalBias=look?.shadow.normalBias??.02;l.shadow.radius=3}return {spec,l}});
 collect(scene,resources);if(disposed)throw Error('Three backend disposed during prepare');cleanup=await prepareResources?.({p,scene,root,renderer});
 if(disposed)throw Error('Three backend disposed during prepare');scenes.set(p,{scene,root,model,meshes,mixer,lights,cleanup,resources});
 }catch(e){release(scene,resources,cleanup,mixer);throw e}
 }
 function draw(ctx,p,e){
 const s=scenes.get(p);if(!s)throw Error('Three asset not prepared');if(renderer.getContext().isContextLost())throw Error('WebGL context lost');
 const w=p.render?.width??640,h=p.render?.height??360;
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>8294400)throw Error('Invalid Three render size');
 if(s.model)for(const n of flatten(s.model.nodes,e.local)){const m=s.meshes.get(n.id);m.matrix.set(...n.world);m.matrixWorldNeedsUpdate=true}
 if(s.mixer)s.mixer.setTime(e.local/e.time.fps);
 for(const {spec,l} of s.lights){const a=lightAt3D(spec,e.local);l.color.setRGB(...a.color);l.intensity=a.intensity;l.castShadow=!!l.shadow&&a.castsShadow&&p.render?.shadows!==false;if(l.isDirectionalLight)l.position.fromArray(a.direction).multiplyScalar(10);if(l.isPointLight){l.position.fromArray(a.position);l.distance=a.range}}
 const cam=toThreeCamera(cameraState(p.camera||{},e.local,s.model?.nodes||[]),w,h);
 renderer.setSize(w,h,false);renderer.setClearColor(0x000000,0);renderer.toneMappingExposure=p.render?.exposure??1;renderer.render(s.scene,cam);ctx.drawImage(renderer.domElement,-w/2,-h/2,w,h);
 }
 function dispose(){if(disposed)return;disposed=true;for(const {scene,mixer,cleanup,resources} of scenes.values())release(scene,resources,cleanup,mixer);scenes.clear();environment?.dispose();renderer?.dispose();renderer?.forceContextLoss();renderer=undefined;environment=undefined}
 return {id:'three',prepare,draw,dispose};
}
