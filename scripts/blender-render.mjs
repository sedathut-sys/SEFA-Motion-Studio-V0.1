import {readFileSync,writeFileSync,mkdirSync,existsSync,renameSync,rmSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {canonical,blenderRequests,BLENDER_VERSION,requestIdentity} from '../src/engine/render/blender-packet.mjs';
import {loadProject} from '../src/engine/timeline/project.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const pngOk=(b,p)=>b.length>32&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&b.readUInt32BE(16)===p.width&&b.readUInt32BE(20)===p.height&&b[25]===6;
const [file,framesArg,dirArg='public/blender-cache']=process.argv.slice(2);
if(!file||!framesArg)throw Error('Usage: node scripts/blender-render.mjs project.json 12,15 [cache-dir]');
const frames=framesArg.split(',').map(Number);if(frames.length>120||!frames.every(Number.isInteger))throw Error('Invalid frame list');
const project=loadProject(readFileSync(file,'utf8')),dir=resolve(dirArg);mkdirSync(dir,{recursive:true});
const entries=[];const requests=blenderRequests(project,frames);if(!requests.length)throw Error('No Blender model frames requested');
for(const {packet,source,props} of requests){
 const key=hash(requestIdentity(props,source)),file=key+'.png',dest=join(dir,file),meta=join(dir,key+'.json');
 const packetFile=join(dir,key+'.packet.json');writeFileSync(packetFile,canonical(packet));
 let cached=false;
 if(existsSync(dest)&&existsSync(meta)){try{const old=JSON.parse(readFileSync(meta,'utf8')),b=readFileSync(dest);cached=old.key===key&&old.sha256===hash(b)&&pngOk(b,packet)}catch{}}
 if(!cached){
  const temp=join(dir,key+'.tmp.png');rmSync(temp,{force:true});
  const run=spawnSync(process.env.BLENDER_BIN||'blender',['--background','--factory-startup','--python-exit-code','1','--python',resolve('scripts/blender-render.py'),'--',packetFile,temp],{stdio:'inherit',timeout:360000});
  if(run.error||run.status!==0||!existsSync(temp)||!pngOk(readFileSync(temp),packet))throw Error('Cycles render failed: '+(run.error?.message||run.status));
  renameSync(temp,dest);writeFileSync(meta,JSON.stringify({key,sha256:hash(readFileSync(dest))}));
 }
 const sha256=hash(readFileSync(dest));entries.push({key,source,file,sha256});console.log((cached?'CACHE HIT ':'CYCLES FRAME ')+key+' '+sha256);
}
const manifest={schemaVersion:2,blenderVersion:BLENDER_VERSION,entries};writeFileSync(join(dir,'manifest.json'),JSON.stringify(manifest,null,2));console.log('PASS: '+entries.length+' prepared Blender frames');
