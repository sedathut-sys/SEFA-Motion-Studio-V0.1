import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {buildSocial,prepareSocial,saveSocial} from '../src/engine/social/engine.mjs';
import {createAssetLibrary} from '../src/engine/assets/library.mjs';
import {saveProject} from '../src/engine/timeline/project.mjs';
import {timelineWav} from '../src/engine/timeline/audio.mjs';
const [file,dir='out/social']=process.argv.slice(2);if(!file)throw Error('Usage: node scripts/social-build.mjs request.json [out-dir]');
const r=JSON.parse(readFileSync(file,'utf8')),p=buildSocial(r),lib=createAssetLibrary(JSON.parse(readFileSync('public/library/manifest.json')),s=>readFileSync(join('public/library',s)));
const {decisions}=await prepareSocial(r,{library:lib});mkdirSync(dir,{recursive:true});writeFileSync(join(dir,'request.json'),saveSocial(r));writeFileSync(join(dir,'project.json'),saveProject(p));writeFileSync(join(dir,'plan.json'),JSON.stringify(decisions,null,2));writeFileSync(join(dir,'audio.wav'),timelineWav(p));console.log('SEFA_SOCIAL '+JSON.stringify({id:p.id,frames:p.durationInFrames,scenes:p.scenes.length,safeArea:p.social.safeArea,engines:decisions.map(d=>d.chosen)}));
