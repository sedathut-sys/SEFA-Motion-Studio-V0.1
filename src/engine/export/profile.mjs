import {validateTimeline,saveProject} from '../timeline/project.mjs';
const clone=x=>JSON.parse(JSON.stringify(x)),own=(o,k)=>Object.hasOwn(o,k),fail=m=>{throw Error(m)},int=Number.isInteger;
export const profiles=Object.freeze({'720p':720,'1080p':1080,'4k':2160});
export const qualityProfiles=Object.freeze({draft:28,standard:20,high:16});
const fits=['wide','portrait','square','source'],fpsList=[12,24,25,30,48,50,60];
const bounded=(x,a,b)=>int(x)&&x>=a&&x<=b;
export function exportSettings(input={}){
 if(!input||Array.isArray(input)||typeof input!=='object'||Object.keys(input).some(k=>!['profile','format','fps','quality','bitrateKbps','audioKbps','concurrency','maxPixelFrames','maxBufferMiB','timeoutSeconds','modelResolution'].includes(k)))fail('Unknown export setting');
 const s={profile:'1080p',format:'source',fps:30,quality:'standard',bitrateKbps:null,audioKbps:256,concurrency:1,maxPixelFrames:3000000000,maxBufferMiB:768,timeoutSeconds:300,modelResolution:'native',...input};
 if(!own(profiles,s.profile)||!fits.includes(s.format)||!fpsList.includes(s.fps)||!own(qualityProfiles,s.quality)||s.bitrateKbps!==null&&!bounded(s.bitrateKbps,250,100000)||![128,192,256,320].includes(s.audioKbps)||!bounded(s.concurrency,1,4)||!bounded(s.maxPixelFrames,1,50000000000)||!bounded(s.maxBufferMiB,64,4096)||!bounded(s.timeoutSeconds,10,1800)||!['native','source'].includes(s.modelResolution))fail('Invalid export setting');
 return s
}
export function outputSize(p,s){
 const h=profiles[s.profile],w=Math.round(h*16/9),format=s.format==='source'?(p.width/p.height>1.12?'wide':p.height/p.width>1.12?'portrait':'square'):s.format;
 return format==='wide'?{width:w,height:h}:format==='portrait'?{width:h,height:w}:{width:h,height:h}
}
function scaleFields(o,keys,f){if(o)for(const k of keys)if(typeof o[k]==='number')o[k]*=f}
function scaleTracks(o,keys,f){if(o)for(const k of keys)if(o[k])for(const a of o[k])a.value*=f}
export function makeExportPlan(project,settings={},kind='video'){
 validateTimeline(project);const s=exportSettings(settings);if(!['video','still'].includes(kind))fail('Invalid output kind');
 const {width,height}=outputSize(project,s),scale=Math.min(width/project.width,height/project.height),cw=Math.max(1,Math.floor(project.width*scale+1e-7)),ch=Math.max(1,Math.floor(project.height*scale+1e-7));
 const duration=project.durationInFrames/project.fps,frames=Math.round(duration*s.fps);
 if(frames<1||Math.abs(frames-duration*s.fps)>1e-7)fail('FPS conversion must preserve exact duration; choose compatible FPS');
 const q=clone(project);q.width=cw;q.height=ch;
 const modelFactors={},layers=[];
 for(const [id,a] of Object.entries(q.assets)){
  let f=scale;
  if(a.kind==='object'&&a.type==='model3d'&&s.modelResolution==='native'){
   const p=a.props,oldW=p.render?.width??640,oldH=p.render?.height??360;
   const w=Math.max(1,Math.round(oldW*scale)),h=Math.max(1,Math.round(oldH*scale));
   if(w*h>8294400)fail('Model viewport exceeds renderer limit: '+id);
   p.render={...p.render,width:w,height:h};f=scale/(w/oldW);layers.push({id,width:w,height:h,mode:'native'})
  }else if(a.kind==='object'&&['model3d','rig3d','extrudedText'].includes(a.type))layers.push({id,width:a.props.render?.width??null,height:a.props.render?.height??null,mode:'source'});
  modelFactors[id]=f;
  // Preserve asset defaults; clip-level effective transforms are scaled below.
 }
 for(const scene of q.scenes){
  scaleFields(scene.camera?.base,['x','y'],scale);scaleTracks(scene.camera?.tracks,['x','y'],scale);
  if(scene.light){scene.light.base??={};scene.light.base.radius??=400;scaleFields(scene.light.base,['x','y','radius'],scale);scaleTracks(scene.light.tracks,['x','y','radius'],scale)}
  for(const l of scene.layers)for(const c of l.clips){
   const a=q.assets[c.asset],f=modelFactors[c.asset];c.base={...a.base,...c.base};c.tracks=clone({...a.tracks,...c.tracks});
   c.base.scale??=1;scaleFields(c.base,['x','y'],scale);scaleFields(c.base,['scale'],f);scaleTracks(c.tracks,['x','y'],scale);scaleTracks(c.tracks,['scale'],f)
  }
 }
 const pixelFrames=width*height*(kind==='still'?1:frames);
 const modelPixels=layers.reduce((n,l)=>n+(l.width||0)*(l.height||0),0);
 const bufferMiB=Math.ceil((width*height*4+cw*ch*12+modelPixels*24)*s.concurrency/1048576);
 if(pixelFrames>s.maxPixelFrames)fail('Pixel-frame budget exceeded');if(bufferMiB>s.maxBufferMiB)fail('Estimated buffer budget exceeded');
 return {project:validateTimeline(q),settings:s,width,height,contentWidth:cw,contentHeight:ch,offsetX:Math.floor((width-cw)/2),offsetY:Math.floor((height-ch)/2),scale,frames,duration,pixelFrames,bufferMiB,layers,kind}
}
export function sourceFrame(plan,outputFrame){if(!int(outputFrame)||outputFrame<0||outputFrame>=plan.frames)fail('Frame outside export');return Math.min(plan.project.durationInFrames-1,Math.floor(outputFrame*plan.project.fps/plan.settings.fps))}
export function encodingFlags(s){s=exportSettings(s);return s.bitrateKbps===null?['--crf='+qualityProfiles[s.quality]]:['--video-bitrate='+s.bitrateKbps+'k']}
export function makeJob(project,settings,kind='video',frame=0){const plan=makeExportPlan(project,settings,kind);if(kind==='still')sourceFrame(plan,frame);return {version:1,project:JSON.parse(saveProject(project)),settings:plan.settings,kind,frame}}
export function validateJobWithPlan(j){if(!j||j.version!==1||Object.keys(j).some(k=>!['version','project','settings','kind','frame'].includes(k)))fail('Invalid export job');const kind=j.kind??'video',frame=j.frame??0,plan=makeExportPlan(j.project,j.settings,kind);if(kind==='still')sourceFrame(plan,frame);return {job:{version:1,project:JSON.parse(saveProject(j.project)),settings:plan.settings,kind,frame},plan}}
export function validateJob(j){return validateJobWithPlan(j).job}
