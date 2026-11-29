import {validateTimeline} from '../timeline/project.mjs';
import {audioDuration} from '../assets/media.mjs';
const fail=m=>{throw Error(m)},need=v=>v??fail('Selection missing'),integer=Number.isSafeInteger;
function next(items,prefix){let i=1;while(items.includes(prefix+'-'+i))i++;return prefix+'-'+i}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const advancedTypes=Object.freeze(['clip-drag','clip-duplicate','object-position','scene-timing','asset-rename','asset-delete','audio-clip-settings','audio-clip-remove','audio-solo']);
export function locateClip(p,ref){const scene=p.scenes.find(s=>s.id===ref.scene),track=ref.track===undefined?scene?.layers.find(l=>l.id===ref.layer):p.audioTracks.find(t=>t.id===ref.track);const clip=track?.clips.find(c=>c.id===ref.clip);return {scene,track,clip,audio:ref.track!==undefined,offset:ref.track!==undefined?0:scene?.start,limit:ref.track!==undefined?p.durationInFrames:scene?scene.end-scene.start:0}}
function sourceLimit(p,a){return a.kind==='audio'?Math.floor(audioDuration(a)*p.fps+1e-8):a.kind==='sequence'?Math.ceil(a.frames.length*p.fps/a.frameRate):Number.MAX_SAFE_INTEGER}
export function dragRange(p,ref,mode,delta,target=ref){if(!integer(delta)||!['move','left','right'].includes(mode))fail('Invalid drag');const a=locateClip(p,ref),c=need(a.clip),b=locateClip(p,target);need(b.track);if(a.audio!==b.audio||!a.audio&&a.scene!==b.scene||mode!=='move'&&a.track!==b.track)fail('Incompatible lane');const src=c.sourceStart??0,d=c.end-c.start,max=sourceLimit(p,p.assets[c.asset]),minLength=Math.max(1,c.fadeIn??0,c.fadeOut??0);if(mode==='move'){if(d>b.limit)fail('Clip exceeds lane');const start=clamp(c.start+delta,0,b.limit-d);return {start,end:start+d,sourceStart:src}}if(mode==='left'){const start=clamp(c.start+delta,Math.max(0,c.start-src),c.end-minLength);return {start,end:c.end,sourceStart:src+start-c.start}}return {start:c.start,end:clamp(c.end+delta,c.start+minLength,Math.min(a.limit,c.start+max-src)),sourceStart:src}}
export function advancedEdit(q,op){
 const a=locateClip(q,op),c=a.clip;
 switch(op.type){
 case 'clip-drag':{const range=dragRange(q,op,op.mode,op.delta,op.target??op),target=locateClip(q,op.target??op);if(target.track!==a.track){if(target.track.clips.some(x=>x.id===c.id))fail('Duplicate clip id in target lane');a.track.clips.splice(a.track.clips.indexOf(c),1);target.track.clips.push(c)}Object.assign(c,range);break}
 case 'clip-duplicate':{need(c);const copy=structuredClone(c);copy.id=next(a.track.clips.map(x=>x.id),'clip');a.track.clips.push(copy);break}
 case 'object-position':{need(c);if(a.audio||![op.x,op.y].every(Number.isFinite))fail('Invalid position');c.base={...c.base,x:op.x,y:op.y};break}
 case 'scene-timing':{const s=need(a.scene),index=q.scenes.indexOf(s);if(!integer(op.frames)||op.frames<1||!['cut','dissolve','wipe'].includes(op.transition)||!integer(op.overlap)||op.overlap<0||op.transition==='cut'&&op.overlap!==0||index===0&&op.overlap!==0)fail('Invalid scene timing');const lengths=q.scenes.map(x=>x.end-x.start);lengths[index]=op.frames;s.transition={type:op.transition,frames:op.overlap};let end=0;for(let i=0;i<q.scenes.length;i++){const x=q.scenes[i];x.start=end-(x.transition?.frames??0);x.end=x.start+lengths[i];end=x.end}q.durationInFrames=end;break}
 case 'asset-rename':{const asset=need(Object.hasOwn(q.assets,op.asset)?q.assets[op.asset]:null);if(typeof op.name!=='string'||!op.name.trim()||op.name.length>160||/[\u0000-\u001f]/.test(op.name))fail('Invalid asset name');asset.name=op.name.trim();break}
 case 'asset-delete':{need(Object.hasOwn(q.assets,op.asset)?q.assets[op.asset]:null);if([...q.scenes.flatMap(s=>s.layers),...q.audioTracks].some(t=>t.clips.some(c=>c.asset===op.asset)))fail('Asset in use');delete q.assets[op.asset];break}
 case 'audio-clip-settings':{need(c);if(!a.audio)fail('Not audio');for(const k of ['gain','fadeIn','fadeOut'])if(Object.hasOwn(op,k))c[k]=op[k];break}
 case 'audio-clip-remove':{need(c);if(!a.audio)fail('Not audio');a.track.clips.splice(a.track.clips.indexOf(c),1);break}
 case 'audio-solo':{if(!a.audio)fail('Not audio');need(a.track).solo=!!op.value;break}
 default:fail('Unknown advanced edit')
 }return validateTimeline(q)
}
