import {mkdirSync,writeFileSync} from 'node:fs';
import {timelineProbe} from '../src/projects/timeline-probe.mjs';
import {saveProject} from '../src/engine/timeline/project.mjs';
import {mixTimeline} from '../src/engine/timeline/audio.mjs';
import {encodeWav} from '../src/engine/audio/mixer.mjs';
mkdirSync('out',{recursive:true});const m=mixTimeline(timelineProbe);writeFileSync('out/timeline-project.json',saveProject(timelineProbe));writeFileSync('out/timeline.wav',encodeWav(m));console.log('Timeline audio',m.left.length,m.rms,m.peak);
