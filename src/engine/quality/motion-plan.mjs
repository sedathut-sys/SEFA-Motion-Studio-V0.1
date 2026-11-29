import {makeExportPlan,validateJob,sourceFrame} from '../export/profile.mjs';
import {prepareProductionProject,requiredOfflineFrames} from '../render/production.mjs';
import {verifyMotionProject} from './motion.mjs';
export async function planMotionJob(input,{library,chunkSize=24,maxSources=1200,maxSourcePixels=120000000}={}){
 if(!Number.isInteger(chunkSize)||chunkSize<1||chunkSize>120||!Number.isInteger(maxSources)||maxSources<1||maxSources>7200||!Number.isSafeInteger(maxSourcePixels)||maxSourcePixels<1)throw Error('Invalid motion budget');
 const job=validateJob(input);if(job.kind!=='video')throw Error('Motion job must be video');
 const p=makeExportPlan(job.project,job.settings);if(!['720p','1080p'].includes(p.settings.profile))throw Error('Motion profile suspended');
 const {project}=await prepareProductionProject(p.project,{library,goal:job.project.commandGoal??'balanced'});verifyMotionProject(project);
 const frames=[...new Set(Array.from({length:p.frames},(_,i)=>sourceFrame(p,i)))],requests=await requiredOfflineFrames(project,frames);
 const pixels=requests.reduce((n,r)=>n+(r.props.render?.width??640)*(r.props.render?.height??360),0);
 if(!requests.length||requests.length>maxSources||pixels>maxSourcePixels)throw Error('Motion source budget exceeded');
 const chunks=[];for(let i=0;i<frames.length;i+=chunkSize)chunks.push(frames.slice(i,i+chunkSize));
 return {project,frames,chunks,requests:requests.map(({key,source,assetId})=>({key,source,assetId})),sourcePixels:pixels,outputFrames:p.frames,outputFps:p.settings.fps}
}
export function mergeMotionEntries(expected,manifests){
 const wanted=new Map(expected.map(e=>[e.key,e.source])),found=new Map();
 for(const m of manifests){if(m.schemaVersion!==2||m.blenderVersion!=='4.5.16'||!Array.isArray(m.entries))throw Error('Invalid motion manifest');for(const e of m.entries){if(!wanted.has(e.key)||wanted.get(e.key)!==e.source||e.file!==e.key+'.png'||!/^[a-f0-9]{64}$/.test(e.key)||!/^[a-f0-9]{64}$/.test(e.sha256))throw Error('Unexpected motion entry');if(found.has(e.key)&&found.get(e.key).sha256!==e.sha256)throw Error('Conflicting motion entry');found.set(e.key,e)}}
 if(found.size!==wanted.size)throw Error('Incomplete motion manifest');return {schemaVersion:2,blenderVersion:'4.5.16',entries:expected.map(e=>found.get(e.key))}
}
