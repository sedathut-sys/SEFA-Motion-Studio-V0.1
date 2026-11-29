import {readFileSync,writeFileSync,mkdirSync,renameSync,existsSync,statSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';import {join,resolve} from 'node:path';import {execFileSync} from 'node:child_process';
import {validateJobWithPlan,encodingFlags} from '../src/engine/export/profile.mjs';
import {createMemo} from '../src/engine/performance/memo.mjs';
import {runQueue} from '../src/engine/export/queue.mjs';
import {timelineWav} from '../src/engine/timeline/audio.mjs';
import {createAssetLibrary} from '../src/engine/assets/library.mjs';
import {prepareProductionProject,requiredOfflineFrames,verifyOfflineCoverage} from '../src/engine/render/production.mjs';
import {sourceFrame} from '../src/engine/export/profile.mjs';
const [input,dir='out/export']=process.argv.slice(2);if(!input)throw Error('Usage: node scripts/export-queue.mjs jobs.json [output-directory]');
const raw=JSON.parse(readFileSync(input,'utf8')),jobs=Array.isArray(raw)?raw:[{id:'export',job:raw}];mkdirSync(dir,{recursive:true});
const library=createAssetLibrary(JSON.parse(readFileSync('public/library/manifest.json')),p=>readFileSync(join('public/library',p)));
const audioCache=createMemo({maxBytes:32*1048576,maxEntries:4,size:v=>v.byteLength,copy:v=>v.slice()});
const status=x=>{writeFileSync(join(dir,'queue.tmp'),JSON.stringify(x,null,2));renameSync(join(dir,'queue.tmp'),join(dir,'queue.json'))};
const results=await runQueue(jobs,async({id,job})=>{
 const {job:j,plan:p}=validateJobWithPlan(job),folder=join(dir,id);if(existsSync(folder)&&readdirSync(folder).length)throw Error('Job output directory is not empty: '+id);mkdirSync(folder,{recursive:true});
 const start=Date.now(),run=(cmd,args)=>execFileSync(cmd,args,{stdio:'inherit',timeout:Math.max(1,p.settings.timeoutSeconds*1000-(Date.now()-start))});
 const {project,decisions}=await prepareProductionProject(p.project,{library,goal:j.project.commandGoal??'balanced'});
 const frames=j.kind==='still'?[sourceFrame(p,j.frame)]:[...new Set(Array.from({length:p.frames},(_,i)=>sourceFrame(p,i)))];
 const needs=await requiredOfflineFrames(project,frames);if(needs.length)await verifyOfflineCoverage(project,frames,JSON.parse(readFileSync('public/blender-cache/manifest.json')));
 const props=join(folder,'props.json');writeFileSync(props,JSON.stringify(j));
 const common=['src/export-entry.jsx','ProjectExport', '--props='+resolve(props),'--gl=swangle','--concurrency='+p.settings.concurrency];
 const command=process.platform==='win32'?'npx.cmd':'npx';
 if(j.kind==='still'){const out=join(folder,'frame.png');run(command,['remotion','still',...common,out,'--frame=0']);return {file:out,bytes:statSync(out).size,width:p.width,height:p.height,sourceFrame:frames[0],bufferMiB:p.bufferMiB,pixelFrames:p.pixelFrames,engines:decisions.map(d=>d.chosen)}}
 const rawVideo=join(folder,'raw.mp4'),wav=join(folder,'audio.wav'),temp=join(folder,'final.tmp.mp4'),out=join(folder,'final.mp4');
 const audioKey=createHash('sha256').update(JSON.stringify([j.project.fps,j.project.durationInFrames,j.project.audioTracks,Object.entries(j.project.assets).filter(([,a])=>a.kind==='audio')])).digest('hex');
 writeFileSync(wav,await audioCache.get(audioKey,()=>timelineWav(j.project)));
 run(command,['remotion','render',...common,rawVideo,'--codec=h264','--muted',...encodingFlags(p.settings)]);
 run('ffmpeg',['-v','error','-y','-i',rawVideo,'-i',wav,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a',p.settings.audioKbps+'k','-movflags','+faststart','-t',String(p.duration),temp]);
 const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',temp],{encoding:'utf8',timeout:10000})),v=meta.streams.find(x=>x.codec_type==='video'),a=meta.streams.find(x=>x.codec_type==='audio');
 if(v?.width!==p.width||v?.height!==p.height||Number(v.nb_frames)!==p.frames||a?.channels!==2||Number(a.sample_rate)!==48000||Math.abs(Number(v.duration)-p.duration)>.002||Math.abs(Number(a.duration)-p.duration)>.025||Math.abs(Number(v.start_time))>.001||Math.abs(Number(a.start_time))>.001)throw Error('Export stream verification failed');
 run('ffmpeg',['-v','error','-xerror','-i',temp,'-f','null','-']);renameSync(temp,out);
 return {file:out,bytes:statSync(out).size,width:p.width,height:p.height,frames:p.frames,fps:p.settings.fps,duration:p.duration,bufferMiB:p.bufferMiB,pixelFrames:p.pixelFrames,engines:decisions.map(d=>d.chosen),videoCodec:v.codec_name,audioCodec:a.codec_name}
},{onStatus:status});if(results.some(x=>x.status!=='completed')){console.error(JSON.stringify(results));process.exitCode=1}
