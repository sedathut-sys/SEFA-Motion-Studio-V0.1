import assert from 'node:assert/strict';import {spawn,execFileSync} from 'node:child_process';import {writeFileSync,mkdtempSync,rmSync,readFileSync,readdirSync} from 'node:fs';import {tmpdir} from 'node:os';import {createHash} from 'node:crypto';import {join} from 'node:path';
const wait=ms=>new Promise(r=>setTimeout(r,ms));let chrome;const profile=mkdtempSync(join(tmpdir(),'sefa-editor-'));
const bin=process.env.CHROME_BIN??execFileSync('sh',['-c','command -v google-chrome || command -v chromium || command -v chromium-browser'],{encoding:'utf8'}).trim();
const [label,port]=process.argv.slice(2);let ws;
try{
 chrome=spawn(bin,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=9222','--window-size=1440,1000','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
 let tabs;for(let i=0;i<100;i++){try{tabs=await(await fetch('http://127.0.0.1:9222/json')).json();break}catch{await wait(150)}}assert.ok(tabs);
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let id=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const {r,j}=pending.get(m.id);pending.delete(m.id);m.error?j(Error(m.error.message)):r(m.result)}};
 const call=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,{r,j});ws.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const x=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(x.exceptionDetails)throw Error(x.exceptionDetails.exception?.description??x.exceptionDetails.text);return x.result.value};
 const ready=async(expected='')=>{for(let i=0;i<150;i++){const s=await ev("document.querySelector('#status')?.textContent??''");if(s.startsWith('Hazır')&&s.includes(expected)){await wait(100);const again=await ev("document.querySelector('#status').textContent");if(again.startsWith('Hazır')&&again.includes(expected))return again;}if(s.startsWith('Hata'))throw Error(s);await wait(100)}throw Error('Editor timeout')};
 const click=async s=>{await ev('document.querySelector('+JSON.stringify(s)+').click()')};
 const change=async(s,v)=>{await ev('(()=>{const e=document.querySelector('+JSON.stringify(s)+');e.value='+JSON.stringify(String(v))+';e.dispatchEvent(new Event("change",{bubbles:true}));})()')};

 const hash=s=>createHash('sha256').update(s).digest('hex');
 const pages=Number(execFileSync('getconf',['PAGESIZE'],{encoding:'utf8'})),ticks=Number(execFileSync('getconf',['CLK_TCK'],{encoding:'utf8'}));
 const samples=new Map();let peak=0,sampleCount=0;
 function sample(){const all=[];for(const id of readdirSync('/proc').filter(x=>/^\d+$/.test(x))){try{const s=readFileSync('/proc/'+id+'/stat','utf8'),v=s.slice(s.lastIndexOf(')')+2).split(' ');all.push({id:+id,parent:+v[1],cpu:+v[11]+ +v[12],birth:v[19],rss:+v[21]*pages})}catch{}}
 const ids=new Set([chrome.pid]);let changed=true;while(changed){changed=false;for(const a of all)if(ids.has(a.parent)&&!ids.has(a.id)){ids.add(a.id);changed=true}}
 let rss=0;for(const a of all)if(ids.has(a.id)){rss+=Math.max(0,a.rss);const k=a.id+':'+a.birth;if(!samples.has(k))samples.set(k,{first:a.cpu,last:a.cpu});else samples.get(k).last=a.cpu}peak=Math.max(peak,rss);sampleCount++}
 const metrics=async()=>Object.fromEntries((await call('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
 const pixel=async()=>hash(await ev("document.querySelector('canvas').toDataURL()"));
 await call('Page.enable');await call('Performance.enable');await call('Page.navigate',{url:'http://127.0.0.1:'+port+'/'});await ready();
 await ev("[...document.querySelectorAll('#tracks .clip')].find(x=>x.textContent==='title').click()");
 await ev("[...document.querySelectorAll('#library button')].find(x=>x.textContent==='speaker-display').click()");await ready('three');
 // Warm-up both variants identically. Browser baseline and candidate each use fresh Chrome.
 const seek=async n=>ev('(()=>{const s=document.querySelector("#seek");s.value='+n+';s.dispatchEvent(new Event("input"))})()');
 await seek(12);await seek(0);const initial=await pixel();
 const before=await metrics();sample();const timer=setInterval(sample,100);const hashes=[],editMs=[];let scrubMs;
 const start=performance.now();
 try{for(const x of [300,420,540,480]){const t=performance.now();await change('[aria-label="x"]',x);
 // Poll readiness without a fixed 100 ms stabilization delay in the timed region.
 for(let i=0;i<400;i++){const s=await ev("document.querySelector('#status').textContent");if(s.startsWith('Hazır'))break;if(s.startsWith('Hata'))throw Error(s);if(i===399)throw Error('Edit timeout');await wait(10)}
 editMs.push(performance.now()-t);hashes.push(await pixel())}
 const t=performance.now();for(const f of [0,0,12,12,12,30,30,12,12,0,0,0])await seek(f);scrubMs=performance.now()-t;hashes.push(await pixel());
 }finally{clearInterval(timer);sample()}
 const after=await metrics(),result={label,initial,hashes,editMs,scrubMs,wallMs:performance.now()-start,rendererTaskSeconds:after.TaskDuration-before.TaskDuration,jsHeapBytes:after.JSHeapUsedSize,chromeTreeSampledPeakRssBytes:peak,chromeTreeSampledCpuSeconds:[...samples.values()].reduce((n,v)=>n+v.last-v.first,0)/ticks,sampleCount,cache:await ev("window.sefaPerformance?.()??null")};
 assert.ok(result.rendererTaskSeconds>=0&&result.chromeTreeSampledPeakRssBytes>0);assert.equal(new Set(hashes.slice(0,4)).size,4);
 writeFileSync('out/'+label+'.json',JSON.stringify(result,null,2));console.log('SEFA_PERF '+JSON.stringify(result));
}finally{ws?.close();chrome?.kill();await wait(200);try{rmSync(profile,{recursive:true,force:true})}catch{}}
