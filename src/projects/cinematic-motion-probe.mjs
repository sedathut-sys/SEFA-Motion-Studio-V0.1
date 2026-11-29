import {cinematicProbe} from './cinematic-probe.mjs';
import {animateSubject,animatedLighting,fitStudioSweep,studioCoverage,verifyMotionProject} from '../engine/quality/motion.mjs';
import {cinematicCamera} from '../engine/quality/environment.mjs';
import {cinematicModel} from '../engine/quality/models.mjs';
import {effectEvent} from '../engine/audio/music.mjs';
import {validateTimeline} from '../engine/timeline/project.mjs';
export function motionProbe(backend='blender',fixed=true){
 const p=cinematicProbe(backend,true),a=p.assets.model.props;
 p.id='motion-'+backend+'-'+(fixed?'fixed':'open');p.fps=12;p.durationInFrames=12;p.scenes[0].end=12;p.scenes[0].layers[0].clips[0].end=12;
 const floor=a.model.nodes.pop(),subject=cinematicModel('optical-module');
 a.model.nodes=[...animateSubject(subject,{frames:12,yaw:.24}).nodes,floor];
 a.camera=cinematicCamera(subject,{frames:12,shot:'orbit',padding:1.06,fov:36});
 // Keep modest motion to demonstrate continuous sampling, not fast stroboscopic cuts.
 a.camera.tracks.azimuth=[{frame:0,value:.48,ease:'smooth'},{frame:11,value:.12,ease:'smooth'}];
 a.render=animatedLighting(a.render,{frames:12,fillStart:.92,fillEnd:1.08,index:1});
 if(backend==='blender')a.render.blender={samples:8};
 const frames=Array.from({length:12},(_,i)=>i),original=studioCoverage(a,frames);
 let coverage=original,args=a.model.geometries['env-floor'].args;
 if(fixed){const f=fitStudioSweep(a,frames);p.assets.model.props=f.props;coverage=f.coverage;args=f.args}
 p.assets.cue={kind:'audio',score:{duration:1,sampleRate:48000,tracks:[{id:'cue',events:[effectEvent('chime',.5,{duration:.18,gain:.55,frequency:880,fadeIn:.003,fadeOut:.025})]}]}};
 p.audioTracks=[{id:'cue',clips:[{id:'cue',asset:'cue',start:0,end:12}]}];
 // Explicit visible sync indicator overlaid only on two frames.
 p.assets.marker={kind:'object',type:'rect',props:{width:50,height:28,color:'#ff00ff'}};
 p.scenes[0].layers.push({id:'sync',clips:[{id:'marker',asset:'marker',start:6,end:8,base:{x:1180,y:670}}]});
 validateTimeline(p);if(backend==='blender')verifyMotionProject(p);return {project:p,original,coverage,args}
}
