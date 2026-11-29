import {mkdirSync,writeFileSync} from 'node:fs';
import {score} from '../src/projects/audio-probe.mjs';
import {mixScore,encodeWav} from '../src/engine/audio/mixer.mjs';
import {analyzeMix} from '../src/engine/audio/rhythm.mjs';
const mix=mixScore(score);mkdirSync('public',{recursive:true});mkdirSync('out',{recursive:true});writeFileSync('public/audio-probe.wav',encodeWav(mix));const a=analyzeMix(mix);writeFileSync('out/audio-analysis.json',JSON.stringify({sampleRate:mix.sampleRate,channels:2,samples:mix.left.length,peak:mix.peak,rms:mix.rms,normalization:mix.normalization,trackPeaks:mix.trackPeaks,plannedBpm:score.bpm,beats:score.beats,onsets:a.onsets,estimatedBpm:a.estimatedBpm},null,2));console.log('Audio mix:',mix.left.length,'samples per channel, peak',mix.peak,'RMS',mix.rms);
