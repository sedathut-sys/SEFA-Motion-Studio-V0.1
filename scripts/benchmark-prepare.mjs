import {qualityProbe} from '../src/projects/render-probe.mjs';
import {blenderProbe} from '../src/projects/blender-probe.mjs';
import {canonical,buildBlenderPacket,requestIdentity} from '../src/engine/render/blender-packet.mjs';
import {cameraState,projectWorld} from '../src/engine/3d/camera.mjs';
import {flatten,transformPoint} from '../src/engine/3d/transform.mjs';
import {saveProject,loadProject} from '../src/engine/timeline/project.mjs';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {join} from 'node:path';
const sha=b=>createHash('sha256').update(b).digest('hex');
const oldAB='prior-ab',oldC='prior-c',out='out',cache='public/blender-cache';
mkdirSync(out,{recursive:true});mkdirSync(cache,{recursive:true});
for(const [src,dst,expected] of [
 [oldAB+'/legacy.png','legacy-12.png','3879ce7b542fe03338b44f76e9868ae40b3ec8b3f58111d94a37a9a0f3c5881e'],
 [oldAB+'/three.png','three-12.png','888aaf4ee7b50bd5f7663db1a46c7b11f119dcfc55cf230c83042345f9b3681b'],
 [oldC+'/blender.png','blender-12.png','128db6ba0f390daca18e82d850bce0f3571a4ac657a18c7099250453ee2d3166']
]){if(sha(readFileSync(src))!==expected)throw Error('Reference hash mismatch '+src);copyFileSync(src,join(out,dst))}
const p=blenderProbe(),old=loadProject(readFileSync(oldC+'/blender-project.json','utf8'));
if(canonical(p)!==canonical(old))throw Error('Prior Blender project differs');
const props=p.assets.model.props;
for(const id of ['legacy','three']){const a=qualityProbe(id).assets.model.props,b=JSON.parse(JSON.stringify(props));delete b.render.blender;if(canonical(a)!==canonical(b))throw Error('Shared source mismatch '+id)}
const m=JSON.parse(readFileSync(oldC+'/manifest.json')),e=m.entries[0],packet=buildBlenderPacket(props,12);
if(e.key!==sha(requestIdentity(props,12))||e.sha256!==sha(readFileSync(oldC+'/cycles-source.png'))||canonical(packet)!==canonical(JSON.parse(readFileSync(oldC+'/blender-packet.json'))))throw Error('Prior Cycles cache provenance mismatch');
copyFileSync(oldC+'/cycles-source.png',join(cache,e.file));writeFileSync(join(cache,e.key+'.json'),JSON.stringify({key:e.key,sha256:e.sha256}));
writeFileSync(join(out,'benchmark-project.json'),saveProject(p));
const states=[];
for(const frame of [12,42]){const c=cameraState(props.camera,frame,props.model.nodes),n=flatten(props.model.nodes,frame).find(n=>n.id==='detail'),world=transformPoint(n.world,[.2,.1,0]),pixel=projectWorld(world,c,1280,720);states.push({frame,camera:c.position,detailMatrix:n.world,detailPixel:pixel})}
if(canonical(states[0].detailMatrix)===canonical(states[1].detailMatrix)||canonical(states[0].camera)===canonical(states[1].camera))throw Error('Animation did not change');
writeFileSync(join(out,'animation-state.json'),JSON.stringify(states,null,2));
console.log('REUSED_REFERENCE_FRAMES 3; SOURCE_FRAMES 12,42; camera and detail matrix changed');
