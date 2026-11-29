import {mkdirSync,writeFileSync} from 'node:fs';
import {sonFiloTest as p} from '../src/projects/son-filo-v011-test.mjs';
import {saveProject,timelineAt} from '../src/engine/timeline/project.mjs';
import {timelineWav} from '../src/engine/timeline/audio.mjs';
import {loadModel} from '../src/engine/3d/loader.mjs';
for(const a of Object.values(p.assets))if(a.type==='model3d')loadModel(a.props.model);
for(let f=0;f<p.durationInFrames;f++)timelineAt(p,f);
mkdirSync('out',{recursive:true});writeFileSync('out/son-filo-v011.json',saveProject(p));writeFileSync('out/son-filo-v011.wav',timelineWav(p));
console.log('PASS: 300 timeline frames, validated model assets, JSON and WAV');
