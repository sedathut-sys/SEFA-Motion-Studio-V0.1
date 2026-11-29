import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';
import {createAssetLibrary} from '../src/engine/assets/library.mjs';
import {planMotionJob,mergeMotionEntries} from '../src/engine/quality/motion-plan.mjs';
import {requiredOfflineFrames} from '../src/engine/render/production.mjs';
const [file,work='out/motion-prep',cache='public/blender-cache',chunk='24',limit='120000000']=process.argv.slice(2);
if(!file)throw Error('Usage: node scripts/blender-motion.mjs job.json [work] [cache] [chunkSize] [maxSourcePixels]');
const library=createAssetLibrary(JSON.parse(readFileSync('public/library/manifest.json')),p=>readFileSync(join('public/library',p))),p=await planMotionJob(JSON.parse(readFileSync(file)),{library,chunkSize:Number(chunk),maxSourcePixels:Number(limit)});
mkdirSync(work,{recursive:true});mkdirSync(cache,{recursive:true});const resolved=join(work,'resolved.json'),dest=join(cache,'manifest.json'),previous=existsSync(dest)?readFileSync(dest):null;
writeFileSync(resolved,JSON.stringify(p.project));writeFileSync(join(work,'plan.json'),JSON.stringify({...p,project:undefined},null,2));const manifests=[];
try{for(const frames of p.chunks){
 if(!(await requiredOfflineFrames(p.project,frames)).length)continue;
 execFileSync(process.execPath,['scripts/blender-render.mjs',resolved,frames.join(','),cache],{stdio:'inherit',timeout:frames.length*360000+10000});
 manifests.push(JSON.parse(readFileSync(dest)));if(previous)writeFileSync(dest,previous);else rmSync(dest,{force:true});
 }
 const m=mergeMotionEntries(p.requests,manifests);for(const e of m.entries){const b=readFileSync(join(cache,e.file));if(createHash('sha256').update(b).digest('hex')!==e.sha256)throw Error('Motion source hash mismatch')}
 const temp=dest+'.tmp';writeFileSync(temp,JSON.stringify(m,null,2));renameSync(temp,dest);writeFileSync(join(work,'manifest.json'),JSON.stringify(m,null,2));console.log('SEFA_MOTION '+JSON.stringify({sources:m.entries.length,chunks:p.chunks.length,sourcePixels:p.sourcePixels,outputFrames:p.outputFrames}));
}catch(e){if(previous)writeFileSync(dest,previous);else rmSync(dest,{force:true});throw e}
