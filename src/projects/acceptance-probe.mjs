import {qualityProbe} from './render-probe.mjs';
import {validateTimeline} from '../engine/timeline/project.mjs';
import {effectEvent} from '../engine/audio/music.mjs';
export function acceptanceProbe(){
 const p={schemaVersion:1,id:'rc1-engine-integration',width:1280,height:720,fps:12,durationInFrames:24,assets:{},scenes:[],audioTracks:[]};
 const defs=[['legacy',0,10,'01 / LEGACY'],['three',8,18,'02 / THREE.JS'],['blender',16,24,'03 / CYCLES']];
 for(const [backend,start,end,title] of defs){
  const props=structuredClone(qualityProbe('three').assets.model.props);props.backend=backend;props.render.width=640;props.render.height=360;
  if(backend==='blender'){props.sourceHold=12;props.render.blender={samples:24}}
  p.assets[backend]={kind:'object',type:'model3d',props};
  p.assets[backend+'-title']={kind:'object',type:'text',props:{text:title,color:'#ecf5ff',size:34}};
  p.assets[backend+'-note']={kind:'object',type:'text',props:{text:'SEFA MOTION STUDIO  /  ENGINE INTEGRATION',color:'#a4bdd3',size:17}};
  const n=end-start,clip=(id,asset,x,y,extra={})=>({id,asset,start:0,end:n,base:{x,y},...extra});
  p.scenes.push({id:backend,start,end,background:'#141a26',...(start?{transition:{type:'dissolve',frames:2}}:{}),layers:[{id:'model',clips:[clip('model',backend,640,365)]},{id:'labels',clips:[clip('title',backend+'-title',640,100),clip('note',backend+'-note',640,630)]}]})
 }
 // Explicit short audiovisual timing marker, not an artistic claim.
 p.assets.marker={kind:'object',type:'rect',props:{width:90,height:48,color:'#ff00ff'}};
 p.scenes[1].layers.push({id:'sync',clips:[{id:'marker',asset:'marker',start:4,end:6,base:{x:1150,y:630}}]});
 p.assets.cue={kind:'audio',score:{duration:2,sampleRate:48000,tracks:[{id:'cue',events:[effectEvent('chime',1,{duration:.16,gain:.65,frequency:880,fadeIn:.003,fadeOut:.025})]}]}};
 p.audioTracks=[{id:'cue',clips:[{id:'cue',asset:'cue',start:0,end:24}]}];return validateTimeline(p)
}
