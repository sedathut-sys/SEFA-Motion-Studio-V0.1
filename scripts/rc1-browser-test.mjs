import assert from 'node:assert/strict';import {spawn,execFileSync} from 'node:child_process';import {writeFileSync,mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const wait=ms=>new Promise(r=>setTimeout(r,ms));let chrome;const profile=mkdtempSync(join(tmpdir(),'sefa-editor-'));
const bin=process.env.CHROME_BIN??execFileSync('sh',['-c','command -v google-chrome || command -v chromium || command -v chromium-browser'],{encoding:'utf8'}).trim();
const checks=[];let ws;
try{
 chrome=spawn(bin,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--remote-debugging-port=9222','--window-size=1440,1000','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
 let tabs;for(let i=0;i<100;i++){try{tabs=await(await fetch('http://127.0.0.1:9222/json')).json();break}catch{await wait(150)}}assert.ok(tabs);
 ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});let id=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const {r,j}=pending.get(m.id);pending.delete(m.id);m.error?j(Error(m.error.message)):r(m.result)}};
 const call=(method,params={})=>new Promise((r,j)=>{const n=++id;pending.set(n,{r,j});ws.send(JSON.stringify({id:n,method,params}))});
 const ev=async expression=>{const x=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(x.exceptionDetails)throw Error(x.exceptionDetails.exception?.description??x.exceptionDetails.text);return x.result.value};
 const ready=async(expected='')=>{for(let i=0;i<150;i++){const s=await ev("document.querySelector('#status')?.textContent??''");if(s.startsWith('Hazır')&&s.includes(expected)){await wait(100);const again=await ev("document.querySelector('#status').textContent");if(again.startsWith('Hazır')&&again.includes(expected))return again;}if(s.startsWith('Hata'))throw Error(s);await wait(100)}throw Error('Editor timeout')};
 const click=async s=>{await ev('document.querySelector('+JSON.stringify(s)+').click()')};
 const change=async(s,v)=>{await ev('(()=>{const e=document.querySelector('+JSON.stringify(s)+');e.value='+JSON.stringify(String(v))+';e.dispatchEvent(new Event("change",{bubbles:true}));})()')};
 await call('Page.enable');await call('Page.navigate',{url:'http://127.0.0.1:4173/'});await ready();checks.push('initial live canvas');const pixel=await ev("document.querySelector('canvas').toDataURL()");
 await ev("[...document.querySelectorAll('#tracks .clip')].find(x=>x.textContent==='title').click()");
 await change('[aria-label="Metin"]','EDITOR ACCEPTANCE');await ready();assert.notEqual(await ev("document.querySelector('canvas').toDataURL()"),pixel);checks.push('real text edit changes canvas');
 await click('#add-layer');await ready();await click('[data-add="circle"]');await ready();await change('[aria-label="x"]',250);await ready();checks.push('layer and object creation');
 await change('[aria-label="Özellik"]','x');await change('#keys [aria-label="Kaynak kare"]',0);await change('[aria-label="Değer"]',250);await ev("[...document.querySelectorAll('#keys button')].find(x=>x.textContent==='Anahtar kare ekle').click()");await ready();
 await change('#keys [aria-label="Kaynak kare"]',60);await change('[aria-label="Değer"]',650);await ev("[...document.querySelectorAll('#keys button')].find(x=>x.textContent==='Anahtar kare ekle').click()");await ready();
 const a=await ev("document.querySelector('canvas').toDataURL()");await ev("(()=>{const s=document.querySelector('#seek');s.value=60;s.dispatchEvent(new Event('input'))})()");assert.notEqual(await ev("document.querySelector('canvas').toDataURL()"),a);checks.push('keyframe scrubbing changes real canvas');
 await click('#undo');await ready();await click('#redo');await ready();checks.push('undo redo');
 await click('#add-scene');await ready();await click('#add-audio');await ready();checks.push('scene and audio track');
 // Capture actual saved file through browser download Blob; then load via the real file-input handler.
 await ev("window.saved=null;const orig=URL.createObjectURL;URL.createObjectURL=b=>{window.saved=b;return orig(b)}");await click('#save');const json=await ev('window.saved.text()');const project=JSON.parse(json);assert.equal(project.scenes.length,2);assert.equal(project.audioTracks.length,1);writeFileSync('out/edited-project.json',json);
 await click('#new');await ready();await ev('(()=>{const d=new DataTransfer();d.items.add(new File(['+JSON.stringify(json)+'],"project.json",{type:"application/json"}));const f=document.querySelector("#file");f.files=d.files;f.dispatchEvent(new Event("change"))})()');for(let i=0;i<100;i++){if(await ev("document.querySelectorAll('#scenes button').length")===2)break;await wait(50)}await ready();await click('#save');assert.equal(await ev('window.saved.text()'),json);checks.push('JSON save and reload exact');
 await ev("[...document.querySelectorAll('#scenes button')][0].click()");await ev("[...document.querySelectorAll('#library button')].find(x=>x.textContent==='speaker-display').click()");assert.match(await ready('three'),/three/);checks.push('actual Three.js GLB library preview');
 const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});writeFileSync('out/editor.png',Buffer.from(shot.data,'base64'));
 await change('#preset','social');await click('#new');await ready();assert.match(await ev("document.querySelector('#info').textContent"),/1080/);checks.push('existing social project opens');

// V0.17 acceptance: real command dialog, preview without mutation, apply and undo.
 await change('#preset','blank');await click('#new');await ready();await click('#save');const before=await ev('window.saved.text()');
 const command=async text=>{await click('#command-open');await ev('(()=>{const e=document.querySelector("#command-input");e.value='+JSON.stringify(text)+';e.dispatchEvent(new Event("input"))})()');await click('#command-check');for(let i=0;i<150;i++){const s=await ev("document.querySelector('#command-status').textContent");if(s.startsWith('Doğrulandı')||s.startsWith('Hata'))return s;await wait(100)}throw Error('Command timeout')};
 assert.match(await command('oluştur; şablon=ürün; süre=6; biçim=dikey; başlık="SEFA KOMUT"; motor=three'),/^Doğrulandı/);
 await click('#command-close');await click('#save');assert.equal(await ev('window.saved.text()'),before);checks.push('Turkish preview does not mutate project');
 assert.match(await command('oluştur; şablon=ürün; süre=6; biçim=dikey; başlık="SEFA KOMUT"; motor=three'),/^Doğrulandı/);await click('#command-apply');assert.match(await ready('three'),/three/);assert.match(await ev("document.querySelector('#info').textContent"),/720 × 1280/);await click('#save');const created=await ev('window.saved.text()');assert.equal(JSON.parse(created).assets['hero-title'].props.text,'SEFA KOMUT');checks.push('Turkish create actual Three.js preview');await ev("(()=>{const s=document.querySelector('#seek');s.value=20;s.dispatchEvent(new Event('input'))})()");const createdShot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});writeFileSync('out/created-preview.png',Buffer.from(createdShot.data,'base64'));
 await click('#undo');await ready();await click('#save');assert.equal(await ev('window.saved.text()'),before);checks.push('command undo restores exact project');
 assert.match(await command('edit; type=object-prop; scene=scene-1; layer=text; clip=title; property=text; value="COMMAND EDIT"'),/^Doğrulandı/);await click('#command-apply');await ready();await click('#save');const edited=await ev('window.saved.text()');assert.equal(JSON.parse(edited).assets.title.props.text,'COMMAND EDIT');checks.push('English edit changes actual project');
 const bad=JSON.stringify({version:1,action:'edit',operations:[{type:'scene-add',frames:60},{type:'clip-remove',scene:'missing',layer:'text',clip:'title'}]});
 assert.match(await command(bad),/^Hata/);assert.equal(await ev("document.querySelector('#command-apply').disabled"),true);await click('#command-close');await click('#save');assert.equal(await ev('window.saved.text()'),edited);checks.push('invalid batch rejected without mutation');
 assert.match(await command(JSON.stringify({version:1,action:'edit',operations:[{type:'scene-add',frames:60},{type:'transform',scene:'scene-1',layer:'text',clip:'title',property:'x',value:300}]})),/^Doğrulandı/);
 const screenshot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});writeFileSync('out/command-panel.png',Buffer.from(screenshot.data,'base64'));
 await click('#command-apply');await ready();await click('#save');const final=await ev('window.saved.text()');assert.equal(JSON.parse(final).scenes.length,2);assert.equal(JSON.parse(final).scenes[0].layers[1].clips[0].base.x,300);writeFileSync('out/command-project.json',final);checks.push('JSON batch applies through real editor');
 await click('#undo');await ready();await click('#save');assert.equal(await ev('window.saved.text()'),edited);checks.push('batch undo is atomic');


 await click('#save');const old=await ev('window.saved.text()');
 await change('#export-profile','1080p');await change('#export-fps','24');await click('#export-job');
 const job=JSON.parse(await ev('window.saved.text()'));assert.equal(job.version,1);assert.equal(job.settings.fps,24);assert.deepEqual(job.project,JSON.parse(old));writeFileSync('out/editor-export-job.json',JSON.stringify(job,null,2));checks.push('real editor exports valid job JSON');
 await ev("[...document.querySelectorAll('#library button')].find(x=>x.textContent==='speaker-display').click()");await ready('three');
 const gc=async()=>{await call('HeapProfiler.collectGarbage');return (await call('Runtime.getHeapUsage')).usedSize};
 const startHeap=await gc(),initial=await ev("document.querySelector('canvas').toDataURL()"),startStats=await ev('window.sefaPerformance()');
 for(let i=0;i<20;i++){await change('[aria-label="x"]',i%2?480:350);await ready('three')}
 const endHeap=await gc(),endStats=await ev('window.sefaPerformance()');assert.equal(await ev("document.querySelector('canvas').toDataURL()"),initial);assert.ok(endStats.reused-startStats.reused>=20);assert.equal(endStats.prepared,startStats.prepared);
 writeFileSync('out/memory-check.json',JSON.stringify({startHeap,endHeap,startStats,endStats,edits:20,scope:'CDP used JS heap after explicit GC, short test, not process RAM or leak guarantee'},null,2));checks.push('20 edits reuse session and return exact canvas');

 writeFileSync('out/browser-verification.json',JSON.stringify({checks,browser:bin},null,2));console.log('SEFA_RC1_BROWSER '+JSON.stringify(checks))
}finally{ws?.close();chrome?.kill();await wait(200);try{rmSync(profile,{recursive:true,force:true})}catch{}}
