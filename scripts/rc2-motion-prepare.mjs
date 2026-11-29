import {writeFileSync,mkdirSync} from 'node:fs';import {motionProbe} from '../src/projects/cinematic-motion-probe.mjs';import {makeJob} from '../src/engine/export/profile.mjs';import {planMotionJob} from '../src/engine/quality/motion-plan.mjs';import {buildBlenderPacket,canonical} from '../src/engine/render/blender-packet.mjs';
mkdirSync('out',{recursive:true});const {project,original,coverage,args}=motionProbe(),settings={profile:'720p',fps:12,quality:'standard'};
const job=makeJob(project,settings),plan=await planMotionJob(job,{chunkSize:6});
if(plan.requests.length!==12||!coverage.covered)throw Error('Motion coverage or unique frame count failed');
const a=plan.project.assets.model.props,packets=plan.requests.map(r=>buildBlenderPacket(a,r.source));
if(new Set(packets.map(p=>canonical(p.camera))).size!==12||new Set(packets.map(p=>canonical(p.nodes))).size!==12||new Set(packets.map(p=>canonical(p.lights))).size!==12)throw Error('Expected independently changing camera, object and light');
const old=motionProbe('three',false),fixed=motionProbe('three',true);
const jobs=[{id:'motion',job},{id:'three-open',job:makeJob(old.project,settings,'still',0)},{id:'three-fixed',job:makeJob(fixed.project,settings,'still',0)}];
writeFileSync('out/motion-job.json',JSON.stringify(job,null,2));writeFileSync('out/jobs.json',JSON.stringify(jobs,null,2));writeFileSync('out/conditions.json',JSON.stringify({original,coverage,args,sourceFrames:plan.requests.map(r=>r.source),sameBeforeAfterCamera:canonical(old.project.assets.model.props.camera)===canonical(fixed.project.assets.model.props.camera),threeOriginal:old.original,threeFixed:fixed.coverage,samples:8},null,2));
