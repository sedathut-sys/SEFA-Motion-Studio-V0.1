import {validateProject} from '../engine/scene.mjs';
import {typeRenderers} from '../engine/type/render.mjs';
import {textMesh,textModel} from '../engine/type/extrude.mjs';
import {drawRasterModel} from '../engine/3d/raster.mjs';
import {cameraState} from '../engine/3d/camera.mjs';
const label=(text)=>({id:'label',type:'text',base:{x:320,y:33,z:3},props:{text,size:13,color:'#8fa9be'}});
const kinetic=(id,text,y,style,motion)=>({id,type:'kineticText',base:{x:320,y,z:2},props:{text,style,motion}});
const logo={width:128,height:100,shapes:[{type:'polygon',color:'#62e1ef',points:[[12,50],[49,8],[75,8],[37,50],[75,92],[49,92]]},{type:'polygon',color:'#c8f5ff',points:[[53,50],[91,8],[116,8],[78,50],[116,92],[91,92]]}]};
export const typeProbe=validateProject({id:'TypeProbe',width:640,height:360,fps:30,durationInFrames:120,scenes:[
{id:'kinetic',start:0,end:40,background:'#0b1828',objects:[label('01 / KINETIC TYPE'),kinetic('headline','HAREKETE GEÇ',150,{size:48,color:'#e6f4ff',tracking:1},{preset:'rise',unit:'letter',duration:16,stagger:1.5}),kinetic('sub','Fikirden görüntüye',212,{size:24,color:'#63dfec',weight:500},{preset:'slide',unit:'word',start:7,duration:18,stagger:5})]},
{id:'extrude',start:40,end:80,background:'#111b2b',objects:[label('02 / EXTRUDED 3D TYPE'),{id:'mesh',type:'extrudedText',base:{x:320,y:174,scale:1.5},props:{text:'SEFA'}},kinetic('sub','3D GEOMETRY',292,{size:19,color:'#9dc3e0'},{preset:'fade',unit:'all',duration:18})]},
{id:'logo',start:80,end:120,background:'#0b1828',objects:[label('03 / VECTOR LOGO REVEAL'),{id:'mark',type:'vectorLogo',base:{x:320,y:138,scale:1.1},props:{logo,motion:{preset:'reveal',duration:26},glow:{blur:12,color:'#3fc6e3'},shine:true}},kinetic('brand','SEFA MOTION',235,{size:36,tracking:3,color:'#f1f8ff'},{preset:'pop',unit:'letter',start:8,duration:15,stagger:1}),kinetic('sub','STUDIO',278,{size:16,tracking:7,color:'#8fc5dc'},{preset:'fade',unit:'all',start:20,duration:14})]}]});
const lights=[{type:'ambient',color:'#c1d8ff',intensity:.5},{type:'directional',direction:[-1,2,1],color:'#fff4db',intensity:3.6}];
export const typeProbeRenderers={...typeRenderers,extrudedText(ctx,p,e){const mesh=textMesh(p.text,{resolution:18,height:1.1,depth:.25});const model=textModel(mesh,{baseColor:'#93c9e9',metallic:.65,roughness:.27},{ry:-.65+e.local/39*1.18,rx:.15});drawRasterModel(ctx,model,e.local,{width:360,height:156,camera:cameraState({base:{pz:5.8,fov:35}}),lights,environmentStrength:1,shadows:false})}};
