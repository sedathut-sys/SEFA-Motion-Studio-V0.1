import {advancedTypes,advancedEdit} from './advanced.mjs';
import {validateTimeline,saveProject,loadProject,editProject} from '../timeline/project.mjs';
import {audioDuration} from '../assets/media.mjs';
import {generateMusic} from '../audio/music.mjs';
const clone=x=>JSON.parse(JSON.stringify(x)),fail=m=>{throw Error(m)},int=Number.isInteger;
const props=['x','y','scale','rotation','opacity'];
export const editableProperties=Object.freeze(props);
export function blankProject(){return validateTimeline({schemaVersion:1,id:'editor-project',width:960,height:540,fps:30,durationInFrames:120,assets:{title:{kind:'object',type:'text',props:{text:'SEFA MOTION STUDIO',size:36,color:'#e8f5ff'}},panel:{kind:'object',type:'rect',props:{width:360,height:160,color:'#294e70'}}},scenes:[{id:'scene-1',start:0,end:120,background:'#101a28',layers:[{id:'background',clips:[{id:'panel',asset:'panel',start:0,end:120,base:{x:480,y:270}}]},{id:'text',clips:[{id:'title',asset:'title',start:0,end:120,base:{x:480,y:270}}]}]}],audioTracks:[]})}
function next(items,prefix){let i=1;while(items.includes(prefix+'-'+i))i++;return prefix+'-'+i}
export function selection(p,s={}){const scene=p.scenes.find(x=>x.id===s.scene)??p.scenes[0],layer=scene.layers.find(x=>x.id===s.layer)??scene.layers[0],clip=layer?.clips.find(x=>x.id===s.clip)??layer?.clips[0];return {scene,layer,clip,asset:clip?p.assets[clip.asset]:null}}
export function editorEdit(p,op){
 const q=clone(validateTimeline(p)),s=q.scenes.find(x=>x.id===op.scene),l=s?.layers.find(x=>x.id===op.layer),c=l?.clips.find(x=>x.id===op.clip),t=q.audioTracks.find(x=>x.id===op.track);
 const need=(v)=>{if(!v)fail('Selection missing');return v};
 switch(op.type){
 case 'scene-add':{const n=op.frames??q.fps*2;if(!int(n)||n<1)fail('Invalid duration');q.scenes.push({id:next(q.scenes.map(x=>x.id),'scene'),start:q.durationInFrames,end:q.durationInFrames+n,background:'#101a28',layers:[{id:'layer-1',clips:[]}]});q.durationInFrames+=n;break}
 case 'scene-remove':{need(s);if(q.scenes.length===1)fail('Keep one scene');if(q.scenes.some(x=>x.transition?.frames))fail('Remove transitions before deleting scenes');const n=s.end-s.start;q.scenes.splice(q.scenes.indexOf(s),1);for(const a of q.scenes)if(a.start>=s.end){a.start-=n;a.end-=n}q.durationInFrames-=n;for(const a of q.audioTracks)a.clips=a.clips.filter(c=>c.end<=q.durationInFrames);break}
 case 'scene-color':need(s).background=op.value;break;
 case 'layer-add':need(s).layers.push({id:next(s.layers.map(x=>x.id),'layer'),clips:[]});break;
 case 'layer-hidden':need(l).hidden=!!op.value;break;
 case 'layer-remove':need(s);need(l);s.layers.splice(s.layers.indexOf(l),1);break;
 case 'layer-move':return editProject(q,{type:'reorderLayer',scene:op.scene,layer:op.layer,index:op.index});
 case 'object-add':{need(s);need(l);const id=next(Object.keys(q.assets),'asset');let a;
 if(op.kind==='text')a={kind:'object',type:'text',props:{text:'Yeni metin',size:32,color:'#ffffff'}};
 else if(op.kind==='rect')a={kind:'object',type:'rect',props:{width:180,height:100,color:'#56a4ce'}};
 else if(op.kind==='circle')a={kind:'object',type:'circle',props:{radius:60,color:'#e8b65e'}};
 else if(op.kind==='model'&&typeof op.ref==='string'&&/^[a-z][a-z0-9-]+$/.test(op.ref))a={kind:'object',type:'model3d',props:{libraryModel:op.ref,camera:{orbit:true,base:{radius:7.5,azimuth:.4,elevation:.24,fov:40}},render:{width:320,height:240,lights:[{type:'ambient',intensity:.55},{type:'directional',direction:[-3,5,4],intensity:2.5}],shadows:true}}};
 else fail('Invalid object kind');q.assets[id]=a;l.clips.push({id:next(l.clips.map(x=>x.id),'clip'),asset:id,start:0,end:s.end-s.start,base:{x:q.width/2,y:q.height/2}});break}
 case 'media-import':{const id=next(Object.keys(q.assets),'media');q.assets[id]=clone(op.asset);if(op.asset.kind!=='audio'&&s&&!l&&s.layers.length===0){s.layers.push({id:'layer-1',clips:[]});op={...op,layer:'layer-1'}}return editorEdit(q,{...op,type:op.asset.kind==='audio'?'audio-asset-add':'asset-add',asset:id})}
 case 'audio-asset-add':{const a=q.assets[op.asset];if(!a||a.kind!=='audio')fail('Invalid audio asset');const end=Math.min(q.durationInFrames,Math.floor(audioDuration(a)*q.fps+1e-8));if(end<1)fail('Audio too short');q.audioTracks.push({id:next(q.audioTracks.map(x=>x.id),'audio'),clips:[{id:'clip-1',asset:op.asset,start:0,end}]});break}
 case 'asset-add':{need(l);need(s);const a=q.assets[op.asset];if(!a||a.kind==='audio')fail('Invalid visual asset');const end=a.kind==='sequence'?Math.min(s.end-s.start,Math.floor(a.frames.length*q.fps/a.frameRate)):s.end-s.start;const size=a.rgbaBase64?a:a.kind==='sequence'&&a.frames[0].rgbaBase64?a.frames[0]:null;const fit=size?Math.min(1,q.width/size.width,q.height/size.height):1;l.clips.push({id:next(l.clips.map(x=>x.id),'clip'),asset:op.asset,start:0,end,base:{x:q.width/2,y:q.height/2,...(size&&fit<1?{scale:fit}:{})}});break}
 case 'clip-remove':return editProject(q,{type:'removeClip',scene:op.scene,layer:op.layer,clipId:op.clip});
 case 'clip-range':need(c);c.start=op.start;c.end=op.end;c.sourceStart=op.sourceStart??c.sourceStart??0;break;
 case 'transform':{need(c);if(!props.includes(op.property)||!Number.isFinite(op.value)||op.property==='scale'&&op.value<=0||op.property==='opacity'&&(op.value<0||op.value>1))fail('Invalid transform');c.base={...c.base,[op.property]:op.value};break}
 case 'key-add':{need(c);if(!props.includes(op.property)||!int(op.frame)||op.frame<(c.sourceStart??0)||op.frame>=(c.sourceStart??0)+c.end-c.start||!Number.isFinite(op.value)||op.property==='scale'&&op.value<=0||op.property==='opacity'&&(op.value<0||op.value>1))fail('Invalid keyframe');return editProject(q,{type:'setKeyframe',scene:op.scene,layer:op.layer,clipId:op.clip,property:op.property,key:{frame:op.frame,value:op.value,ease:op.ease??'smooth'}})}
 case 'key-remove':{need(c);const a=c.tracks?.[op.property];if(!a)fail('Missing key');c.tracks[op.property]=a.filter(k=>k.frame!==op.frame);if(!c.tracks[op.property].length)delete c.tracks[op.property];break}
 case 'object-prop':{need(c);const a=q.assets[c.asset];if(a.kind!=='object')fail('Not object');const k=op.property,v=op.value;
 if(k==='text'&&['text','kineticText'].includes(a.type)&&typeof v==='string'&&v.length<=300)a.props.text=v;
 else if(k==='color'&&['text','kineticText','rect','circle'].includes(a.type)&&/^#[0-9a-f]{6}$/i.test(v)){if(a.type==='kineticText')a.props.style={...a.props.style,color:v};else a.props.color=v}
 else if(k==='backend'&&a.type==='model3d'&&['auto','legacy','three','blender'].includes(v)){if(v==='auto')delete a.props.backend;else a.props.backend=v;delete q.renderBackend}
 else fail('Unsupported property');break}
 case 'audio-add':{const id=next(Object.keys(q.assets),'music');q.assets[id]={kind:'audio',score:generateMusic({duration:q.durationInFrames/q.fps,bpm:110,seed:32})};q.audioTracks.push({id:next(q.audioTracks.map(x=>x.id),'audio'),gain:.7,clips:[{id:'music',asset:id,start:0,end:q.durationInFrames}]});break}
 case 'audio-mute':need(t).mute=!!op.value;break;
 case 'audio-gain':need(t).gain=op.value;break;
 case 'audio-range':{const c=need(t).clips.find(x=>x.id===op.clip);need(c);Object.assign(c,{start:op.start,end:op.end,sourceStart:op.sourceStart??0});break}
 default:if(advancedTypes.includes(op.type))return loadProject(saveProject(advancedEdit(q,op)));fail('Unknown editor operation');
 }
 return loadProject(saveProject(q));
}
export function createEditor(initial=blankProject(),limit=30){let p=clone(validateTimeline(initial)),past=[],future=[];return {get project(){return p},get canUndo(){return !!past.length},get canRedo(){return !!future.length},apply(op){const n=editorEdit(p,op);past.push(p);if(past.length>limit)past.shift();p=n;future=[];return p},undo(){if(past.length){future.push(p);p=past.pop()}return p},redo(){if(future.length){past.push(p);p=future.pop()}return p},load(s){const n=loadProject(s);past.push(p);if(past.length>limit)past.shift();p=n;future=[];return p},save(){return saveProject(p)}}}
