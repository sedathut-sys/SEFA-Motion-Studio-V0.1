import {writeFileSync,mkdirSync} from 'node:fs';import {cinematicProbe} from '../src/projects/cinematic-probe.mjs';import {makeJob,makeExportPlan} from '../src/engine/export/profile.mjs';import {prepareProductionProject,requiredOfflineFrames} from '../src/engine/render/production.mjs';import {canonical} from '../src/engine/render/blender-packet.mjs';
mkdirSync('out',{recursive:true});const jobs=[],offline=[];
for(const engine of ['three','blender'])for(const improved of [false,true]){
 const p=cinematicProbe(engine,improved),settings={profile:'720p',fps:30},job=makeJob(p,settings,'still',12);jobs.push({id:p.id,job});const {project}=await prepareProductionProject(makeExportPlan(p,settings,'still').project);if(engine==='blender')offline.push(project)
}
const outdoor=cinematicProbe('three',true,true);jobs.push({id:outdoor.id,job:makeJob(outdoor,{profile:'720p',fps:30},'still',12)});
const combined=structuredClone(offline[0]);combined.assets.after=offline[1].assets.model;combined.scenes[0].layers[0].clips.push({...combined.scenes[0].layers[0].clips[0],id:'after',asset:'after'});
const requests=await requiredOfflineFrames(combined,[12]);if(requests.length!==2)throw Error('Expected two Cycles sources');
const [a,b]=requests.map(x=>x.props);if(canonical(a.camera)!==canonical(b.camera))throw Error('Camera comparison mismatch');
writeFileSync('out/jobs.json',JSON.stringify(jobs,null,2));writeFileSync('out/offline.json',JSON.stringify(combined));writeFileSync('out/conditions.json',JSON.stringify({frame:12,width:1280,height:720,samples:24,sameCamera:true,sameSubjectAndMaterials:true,changes:['rounded edges','cyclorama','lighting rig'],keys:requests.map(x=>x.key)},null,2));
