import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {buildTrailer,prepareTrailer,saveTrailer} from '../src/engine/trailers/engine.mjs';
import {createAssetLibrary} from '../src/engine/assets/library.mjs';
import {saveProject} from '../src/engine/timeline/project.mjs';
import {timelineWav} from '../src/engine/timeline/audio.mjs';
const [file,dir='out/trailer']=process.argv.slice(2);if(!file)throw Error('Usage: node scripts/trailer-build.mjs request.json [out-dir]');
const r=JSON.parse(readFileSync(file,'utf8')),p=buildTrailer(r),lib=createAssetLibrary(JSON.parse(readFileSync('public/library/manifest.json')),s=>readFileSync(join('public/library',s)));
const {decisions}=await prepareTrailer(r,{library:lib});mkdirSync(dir,{recursive:true});writeFileSync(join(dir,'request.json'),saveTrailer(r));writeFileSync(join(dir,'project.json'),saveProject(p));writeFileSync(join(dir,'plan.json'),JSON.stringify(decisions,null,2));writeFileSync(join(dir,'audio.wav'),timelineWav(p));console.log('SEFA_TRAILER '+JSON.stringify({id:p.id,frames:p.durationInFrames,scenes:p.scenes.length,engines:decisions.map(x=>x.chosen),markers:p.trailer.markers}));
