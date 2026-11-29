import assert from 'node:assert/strict';import {readFileSync,writeFileSync} from 'node:fs';
const load=n=>JSON.parse(readFileSync('out/'+n+'.json')),before=[load('before-1'),load('before-2')],after=[load('after-1'),load('after-2')];
for(const x of [...before,...after]){assert.equal(x.initial,before[0].initial);assert.deepEqual(x.hashes,before[0].hashes)}
for(const x of after){assert.ok(x.cache.reused>=4);assert.ok(x.cache.draw.hits>=5)}
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
const summarize=a=>({editMs:avg(a.flatMap(x=>x.editMs)),scrubMs:avg(a.map(x=>x.scrubMs)),wallMs:avg(a.map(x=>x.wallMs)),rendererTaskSeconds:avg(a.map(x=>x.rendererTaskSeconds)),chromeTreeSampledPeakRssMiB:avg(a.map(x=>x.chromeTreeSampledPeakRssBytes))/1048576,chromeTreeSampledCpuSeconds:avg(a.map(x=>x.chromeTreeSampledCpuSeconds)),jsHeapMiB:avg(a.map(x=>x.jsHeapBytes))/1048576});
const result={before:summarize(before),after:summarize(after),pixelEquality:true,runs:4,editCount:16,scrubCount:48,notes:'Two runs per version on same runner, ABBA order, 960x540 editor, same scene/GLB and settings; sampled RSS includes shared pages, CPU delta undercounts processes between samples, JS heap snapshot not peak; not full video benchmark.'};writeFileSync('out/performance-summary.json',JSON.stringify(result,null,2));console.log('SEFA_PERFORMANCE '+JSON.stringify(result));
