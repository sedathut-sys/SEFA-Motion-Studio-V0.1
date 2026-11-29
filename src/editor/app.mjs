import {importMedia} from './media-import.mjs';
import {createEditor,blankProject,selection,editableProperties} from '../engine/editor/state.mjs';
import {createAssetLibrary} from '../engine/assets/library.mjs';
import {prepareProductionProject,createProductionSession,requiredOfflineFrames} from '../engine/render/production.mjs';
import {instantiateTemplate} from '../engine/templates/engine.mjs';
import {buildCampaign} from '../engine/ads/engine.mjs';
import {campaignRequests} from '../projects/campaign-probe.mjs';
import {buildTrailer} from '../engine/trailers/engine.mjs';
import {trailerRequests} from '../projects/trailer-probe.mjs';
import {buildSocial} from '../engine/social/engine.mjs';
import {socialRequests} from '../projects/social-probe.mjs';
import {timelineWav} from '../engine/timeline/audio.mjs';
import {timelineAt,saveProject} from '../engine/timeline/project.mjs';
const $=id=>document.getElementById(id),el=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e},button=(text,fn,active=false)=>{const b=el('button',text);b.onclick=fn;if(active)b.classList.add('active');return b};
import {reusePreparedProject,createDrawCache} from '../engine/performance/preview.mjs';
const drawCache=createDrawCache();let preparedAuthored=null,preparedResolved=null,preparedDecisions=[],displayed=null;const perf={reused:0,prepared:0};
const ed=createEditor();let sel={},frame=0,session=null,library,playing=false,epoch=0,queue=Promise.resolve(),audioSelection=null;
const canvas=$('canvas'),ctx=canvas.getContext('2d');
const status=s=>{$('status').textContent=s};
const get=async path=>{const r=await fetch(path);if(!r.ok)throw Error('Eksik kaynak: '+path);return r};
const p=()=>ed.project;
function current(){return selection(p(),sel)}
function stop(){playing=false;$('play').textContent='▶ Oynat'}
function error(e){status('Hata: '+e.message)}
function apply(op,after){try{stop();const {scene,layer,clip}=current();ed.apply({scene:scene.id,layer:layer?.id,clip:clip?.id,...op});after?.();refresh();prepare()}catch(e){error(e)}}
function load(text){try{stop();ed.load(text);sel={};frame=0;audioSelection=null;refresh();prepare()}catch(e){error(e)}}
function draw(){if(!session||displayed!==p())return;try{drawCache.draw(ctx,frame,(c,f)=>session.draw(c,f));canvas.dataset.frame=String(frame)}catch(e){error(e);stop()}}
function prepare(){const token=++epoch;status('Hazırlanıyor…');const project=p();queue=queue.catch(()=>{}).then(async()=>{if(token!==epoch)return;drawCache.invalidate();try{const reused=session&&reusePreparedProject(project,preparedAuthored,preparedResolved);if(reused){session.replaceProject(reused);preparedAuthored=project;preparedResolved=reused;displayed=project;perf.reused++;if(canvas.width!==project.width||canvas.height!==project.height){canvas.width=project.width;canvas.height=project.height}status('Hazır • '+(preparedDecisions.map(x=>x.chosen).join(', ')||'2D'));draw();return}session?.dispose();session=null;displayed=null;canvas.width=project.width;canvas.height=project.height;const result=await prepareProductionProject(project,{library,goal:project.commandGoal??'balanced'});const frames=Array.from({length:project.durationInFrames},(_,i)=>i),needs=await requiredOfflineFrames(result.project,frames);let manifest;if(needs.length)manifest=await(await get('/public/blender-cache/manifest.json')).json();const s=await createProductionSession(result.project,{manifest,frames,readBytes:async n=>(await get('/public/blender-cache/'+n)).arrayBuffer()});try{await s.prepare()}catch(e){s.dispose();throw e}if(token!==epoch){s.dispose();return}session=s;preparedAuthored=project;preparedResolved=result.project;preparedDecisions=result.decisions;displayed=project;perf.prepared++;status('Hazır • '+(result.decisions.map(x=>x.chosen).join(', ')||'2D'));draw()}catch(e){if(token===epoch)error(e)}})}
function field(parent,label,value,fn,type='number',options){const row=el('div');row.className='field';row.append(el('label',label));const x=el(options?'select':'input');x.setAttribute('aria-label',label);if(options)for(const v of options){const o=el('option',v);o.value=v;x.append(o)}else{x.type=type;if(type==='number')x.step='any'}x.value=value;x.onchange=()=>fn(type==='number'&&!options?Number(x.value):x.value);row.append(x);parent.append(row);return x}
function setFrame(n){frame=Math.max(0,Math.min(p().durationInFrames-1,Math.round(n)));$('seek').value=frame;$('time').value=frame+' / '+(p().durationInFrames-1)+' • '+(frame/p().fps).toFixed(2)+' sn';document.querySelectorAll('.playhead').forEach(x=>x.style.left=(frame/p().durationInFrames*100)+'%');draw()}
function selectScene(s){sel={scene:s.id};audioSelection=null;setFrame(s.start);refresh()}
function selectClip(s,l,c){sel={scene:s.id,layer:l.id,clip:c?.id};audioSelection=null;setFrame(s.start+(c?.start??0));refresh()}
function refresh(){const {scene,layer,clip,asset}=current();sel={scene:scene.id,layer:layer?.id,clip:clip?.id};$('info').textContent=p().width+' × '+p().height+' • '+p().fps+' FPS';$('timeline-info').textContent=p().durationInFrames+' kare';$('seek').max=p().durationInFrames-1;$('undo').disabled=!ed.canUndo;$('redo').disabled=!ed.canRedo;
 $('scenes').replaceChildren(...p().scenes.map(s=>button(s.id+'  ['+s.start+'–'+s.end+']',()=>selectScene(s),s.id===scene.id)));
 $('assets').replaceChildren(...Object.entries(p().assets).filter(([,a])=>a.kind!=='audio'||a.pcm).map(([id,a])=>button((a.name??id)+' · '+(a.type??a.kind),()=>apply({type:a.kind==='audio'?'audio-asset-add':'asset-add',asset:id},()=>{if(a.kind==='audio'){const t=p().audioTracks.at(-1);audioSelection={track:t.id,clip:t.clips[0].id}}else{const l=current().layer;sel.clip=l.clips.at(-1).id;audioSelection=null}}))));
 const box=$('properties');box.replaceChildren();const keys=$('keys');keys.replaceChildren();
 if(audioSelection){const t=p().audioTracks.find(t=>t.id===audioSelection.track),c=t?.clips.find(c=>c.id===audioSelection.clip);if(t&&c){box.append(el('b',t.id));field(box,'Ses düzeyi',t.gain??1,v=>apply({type:'audio-gain',track:t.id,value:v}));box.append(button(t.mute?'Sesi aç':'Sessiz',()=>apply({type:'audio-mute',track:t.id,value:!t.mute})));const a=field(box,'Ses başlangıç',c.start,()=>{}),b=field(box,'Ses bitiş',c.end,()=>{}),d=field(box,'Ses kaynak',c.sourceStart??0,()=>{});box.append(button('Ses aralığını uygula',()=>apply({type:'audio-range',track:t.id,clip:c.id,start:+a.value,end:+b.value,sourceStart:+d.value})));} }
 else{box.append(el('b',scene.id));field(box,'Arka plan',scene.background??'#000000',v=>apply({type:'scene-color',value:v}),'color');
 if(layer){box.append(el('p',layer.id));box.append(button(layer.hidden?'Katmanı göster':'Katmanı gizle',()=>apply({type:'layer-hidden',value:!layer.hidden})));const idx=scene.layers.indexOf(layer);const row=el('div');row.className='row';const up=button('↑',()=>apply({type:'layer-move',index:idx-1})),down=button('↓',()=>apply({type:'layer-move',index:idx+1}));up.disabled=idx===0;down.disabled=idx===scene.layers.length-1;row.append(up,down,button('Katmanı sil',()=>apply({type:'layer-remove'})));box.append(row)}
 if(clip){box.append(el('p',clip.id+' / '+clip.asset));const a=field(box,'Başlangıç',clip.start,()=>{}),b=field(box,'Bitiş',clip.end,()=>{}),d=field(box,'Kaynak kare',clip.sourceStart??0,()=>{});box.append(button('Klip aralığını uygula',()=>apply({type:'clip-range',start:+a.value,end:+b.value,sourceStart:+d.value})));for(const k of editableProperties)field(box,k,clip.base?.[k]??(['scale','opacity'].includes(k)?1:0),v=>apply({type:'transform',property:k,value:v}));
 if(['text','kineticText'].includes(asset.type))field(box,'Metin',asset.props.text,v=>apply({type:'object-prop',property:'text',value:v}),'text');
 if(['text','kineticText','rect','circle'].includes(asset.type))field(box,'Renk',asset.props.style?.color??asset.props.color??'#ffffff',v=>apply({type:'object-prop',property:'color',value:v}),'color');
 if(asset.type==='model3d')field(box,'Motor',asset.props.backend??'auto',v=>apply({type:'object-prop',property:'backend',value:v}),'text',['auto','legacy','three','blender']);
 box.append(button('Klibi sil',()=>apply({type:'clip-remove'})));
 const prop=field(keys,'Özellik','x',()=>{},'text',editableProperties),f=field(keys,'Kaynak kare',(clip.sourceStart??0)+Math.max(0,Math.min(clip.end-clip.start-1,frame-scene.start-clip.start)),()=>{}),v=field(keys,'Değer',clip.base?.x??0,()=>{}),ease=field(keys,'Geçiş','smooth',()=>{},'text',['linear','smooth','in','out']);keys.append(button('Anahtar kare ekle',()=>apply({type:'key-add',property:prop.value,frame:+f.value,value:+v.value,ease:ease.value})));for(const [k,a] of Object.entries(clip.tracks??{}))for(const item of a){const row=el('div');row.className='keyrow';row.append(el('span',k+' @ '+item.frame+' = '+item.value),button('Sil',()=>apply({type:'key-remove',property:k,frame:item.frame})));keys.append(row)}
 }}
 const tracks=$('tracks');tracks.replaceChildren();function lane(name,clips,offset,onSelect,audio=false){const row=el('div');row.className='track'+(audio?' audio':'');row.append(button(name,()=>onSelect(null)));const bar=el('div');bar.className='lane';for(const c of clips){const b=button(c.id,()=>onSelect(c),audio?audioSelection?.clip===c.id:c.id===clip?.id&&name===scene.id+' / '+layer?.id);b.classList.add('clip');b.style.left=(offset+c.start)/p().durationInFrames*100+'%';b.style.width=(c.end-c.start)/p().durationInFrames*100+'%';bar.append(b)}const h=el('div');h.className='playhead';bar.append(h);bar.onclick=e=>{if(e.target===bar)setFrame((e.clientX-bar.getBoundingClientRect().left)/bar.clientWidth*p().durationInFrames)};row.append(bar);tracks.append(row)}
 for(const s of p().scenes)for(const l of s.layers)lane(s.id+' / '+l.id,l.clips,s.start,c=>selectClip(s,l,c));
 for(const t of p().audioTracks)lane('♫ '+t.id,t.clips,0,c=>{audioSelection={track:t.id,clip:(c??t.clips[0])?.id};refresh()},true);
 setFrame(frame)
}
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type}));const a=el('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('new').onclick=()=>{try{const k=$('preset').value;const q=k==='blank'?blankProject():k==='template'?instantiateTemplate({template:'product'}):k==='ad'?buildCampaign(campaignRequests.AdWide):k==='trailer'?buildTrailer(trailerRequests.TrailerTundra):buildSocial(socialRequests.SocialSquare);load(saveProject(q))}catch(e){error(e)}};
$('save').onclick=()=>download(p().id+'.json',ed.save(),'application/json');$('load').onclick=()=>$('file').click();$('file').onchange=async()=>{const f=$('file').files[0];if(f)load(await f.text());$('file').value=''};
$('media-import').onclick=()=>$('media-file').click();
$('media-file').onchange=async()=>{const f=$('media-file').files[0];$('media-file').value='';if(!f)return;const expected=p(),target=current();$('media-import').disabled=true;stop();status('Medya çözümleniyor…');try{const asset=await importMedia(f);if(p()!==expected||current().scene.id!==target.scene.id||current().layer?.id!==target.layer?.id)throw Error('Proje veya seçim değişti; yeniden aktarın');apply({type:'media-import',asset},()=>{if(asset.kind==='audio'){const t=p().audioTracks.at(-1);audioSelection={track:t.id,clip:t.clips[0].id}}else{const l=current().layer;sel.clip=l.clips.at(-1).id;audioSelection=null}})}catch(e){error(e)}finally{$('media-import').disabled=false}};
$('wav').onclick=()=>{try{download(p().id+'.wav',timelineWav(p()),'audio/wav')}catch(e){error(e)}};
$('undo').onclick=()=>{stop();ed.undo();refresh();prepare()};$('redo').onclick=()=>{stop();ed.redo();refresh();prepare()};
$('add-scene').onclick=()=>apply({type:'scene-add'},()=>{sel={scene:p().scenes.at(-1).id};frame=p().scenes.at(-1).start});$('del-scene').onclick=()=>apply({type:'scene-remove'});$('add-layer').onclick=()=>apply({type:'layer-add'},()=>{sel.layer=current().scene.layers.at(-1).id});$('add-audio').onclick=()=>apply({type:'audio-add'});
function addObject(kind,ref){if(!current().layer)apply({type:'layer-add'});apply({type:'object-add',kind,...(ref?{ref}:{})},()=>{sel.clip=current().layer.clips.at(-1).id})}
document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>addObject(b.dataset.add));$('seek').oninput=()=>{stop();setFrame(+$('seek').value)};$('prev').onclick=()=>{stop();setFrame(frame-1)};$('next').onclick=()=>{stop();setFrame(frame+1)};
$('play').onclick=()=>{if(playing){stop();return}if(!session||displayed!==p())return;playing=true;$('play').textContent='Ⅱ Duraklat';const start=performance.now(),initial=frame;function tick(now){if(!playing)return;setFrame(initial+Math.floor((now-start)*p().fps/1000));if(frame>=p().durationInFrames-1)stop();else requestAnimationFrame(tick)}requestAnimationFrame(tick)};
canvas.addEventListener('pointerdown',e=>{const {scene,clip}=current();if(!clip||frame<scene.start+clip.start||frame>=scene.start+clip.end)return;const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*p().width,y=(e.clientY-b.top)/b.height*p().height;apply({type:'transform',property:'x',value:x});apply({type:'transform',property:'y',value:y})});
window.sefaPerformance=()=>({...perf,draw:drawCache.stats(),assets:library?.cacheStats()});
refresh();try{library=createAssetLibrary(await(await get('/public/library/manifest.json')).json(),async path=>(await get('/public/library/'+path)).arrayBuffer());$('library').replaceChildren(...library.list().filter(a=>a.kind.startsWith('model-')).map(a=>button(a.id,()=>addObject('model',a.id))));prepare()}catch(e){error(e)}

// V0.17 command panel: check first; only a validated preview can commit.
import {readCommand,preflightCommand,commitCommand} from '../engine/commands/engine.mjs';
let commandPreview=null,commandEpoch=0;
const cmdStatus=s=>{$('command-status').textContent=s};
function invalidateCommand(){commandEpoch++;commandPreview=null;$('command-apply').disabled=true;$('command-result').textContent=''}
$('command-open').onclick=()=>{$('command-dialog').showModal();invalidateCommand();cmdStatus('Komut bekleniyor')};
$('command-close').onclick=()=>$('command-dialog').close();
$('command-input').oninput=()=>{invalidateCommand();cmdStatus('Yeniden doğrulayın')};
$('command-check').onclick=async()=>{invalidateCommand();const token=commandEpoch,expected=ed.save();cmdStatus('Doğrulanıyor…');try{
 const command=readCommand($('command-input').value);
 const preview=await preflightCommand(command,p(),{library,manifest:async()=> (await get('/public/blender-cache/manifest.json')).json()});
 if(token!==commandEpoch)return;if(ed.save()!==expected)throw Error('Proje değişti; yeniden doğrulayın');
 commandPreview={preview,expected};$('command-result').textContent=JSON.stringify({command,summary:preview.summary,engines:preview.decisions.map(d=>({asset:d.assetId,engine:d.chosen})),offlineFrames:preview.offlineFrames},null,2);
 $('command-apply').disabled=false;cmdStatus('Doğrulandı • uygulamaya hazır')
 }catch(e){if(token===commandEpoch)cmdStatus('Hata: '+e.message)}};
$('command-apply').onclick=()=>{try{if(!commandPreview)throw Error('Önce doğrulayın');const {preview,expected}=commandPreview;commitCommand(ed,preview,expected);stop();sel={};frame=0;audioSelection=null;invalidateCommand();$('command-dialog').close();refresh();prepare()}catch(e){invalidateCommand();cmdStatus('Hata: '+e.message)}};

import {makeJob} from '../engine/export/profile.mjs';
$('export-job').onclick=()=>{try{const settings={profile:$('export-profile').value,fps:Number($('export-fps').value),quality:$('export-quality').value};const job=makeJob(p(),settings);download(p().id+'-export.json',JSON.stringify(job,null,2),'application/json');status('Dışa aktarım işi kaydedildi • CLI ile render')}catch(e){error(e)}};
