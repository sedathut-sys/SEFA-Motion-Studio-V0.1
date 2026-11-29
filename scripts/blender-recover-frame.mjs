// One-time migration of the original verified Cycles frame without rendering again.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {canonical,blenderRequests,requestIdentity} from '../src/engine/render/blender-packet.mjs';
import {loadProject} from '../src/engine/timeline/project.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const [oldDir,newProject,dir='public/blender-cache']=process.argv.slice(2);
const read=n=>readFileSync(join(oldDir,n));
const project=loadProject(readFileSync(newProject,'utf8')),oldProject=loadProject(read('blender-project.json').toString());
if(canonical(project)!==canonical(oldProject))throw Error('Recovery project mismatch');
const m=JSON.parse(read('manifest.json')),e=m.entries[0];
if(m.schemaVersion!==1||m.entries.length!==1||e.source!==12)throw Error('Unexpected original manifest');
const req=blenderRequests(project,[12]);if(req.length!==1)throw Error('Unexpected frame requests');
const {packet,props,source}=req[0],p=read('blender-packet.json'),png=read('cycles-source.png');
if(hash(p)!==e.key||canonical(JSON.parse(p))!==canonical(packet)||hash(png)!==e.sha256||e.sha256!=='e4e97e3cc92ca9960335436e1d8a8996ee8237b86df34c65ac639d0481112af0')throw Error('Original frame provenance mismatch');
if(png.readUInt32BE(16)!==packet.width||png.readUInt32BE(20)!==packet.height||png[25]!==6)throw Error('Original frame dimensions mismatch');
const key=hash(requestIdentity(props,source));mkdirSync(dir,{recursive:true});
copyFileSync(join(oldDir,'cycles-source.png'),join(dir,key+'.png'));writeFileSync(join(dir,key+'.json'),JSON.stringify({key,sha256:e.sha256}));console.log('VERIFIED REUSE '+key+' original '+e.sha256);
