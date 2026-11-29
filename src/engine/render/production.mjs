import {validateTimeline,timelineAt,activeClips} from '../timeline/project.mjs';
import {planRenderProject} from './select.mjs';
import {resolveLibraryProject} from '../assets/library.mjs';
import {createRenderSession,backendId} from './session.mjs';
import {requestKey,createBlenderBackend} from './blender.mjs';
import {createThreeBackend} from './three.mjs';
import {prepareLibraryResources} from '../assets/three-resources.mjs';
export async function prepareProductionProject(project,options={}){
 const {library}=options;
 const plan=await planRenderProject(project,options);
 const hasRefs=Object.values(plan.project.assets).some(a=>a.kind==='object'&&a.type==='model3d'&&(a.props.libraryModel||a.props.libraryMaterials||a.props.libraryEnvironment));
 if(hasRefs&&!library)throw Error('Production library required');
 const p=hasRefs?await resolveLibraryProject(plan.project,library):plan.project;
 for(const a of Object.values(p.assets))if(a.kind==='object'&&a.type==='model3d'&&a.props.sourceHold!==undefined){
   if(backendId(p,a.props)!=='blender'||!Number.isInteger(a.props.sourceHold)||a.props.sourceHold<0)throw Error('Invalid offline sourceHold');
 }
 return {project:validateTimeline(p),decisions:plan.decisions};
}
// Explicit offline hold is an authored source choice, never a fallback.
export function offlineSource(props,source){return props.sourceHold??source}
export async function requiredOfflineFrames(project,frames){
 validateTimeline(project);const map=new Map(),keys=new WeakMap();
 if(!Object.values(project.assets).some(a=>a.kind==='object'&&a.type==='model3d'&&backendId(project,a.props)==='blender')){for(const f of frames)if(!Number.isInteger(f)||f<0||f>=project.durationInFrames)throw Error('Frame outside timeline');return []}
 for(const f of frames){const t=timelineAt(project,f);for(const [s,l] of [[t.current,t.local],...(t.previous?[[t.previous,t.previousLocal]]:[])]){
  for(const {clip,source} of activeClips(s.layers,l)){const a=project.assets[clip.asset];if(a.kind!=='object'||a.type!=='model3d'||backendId(project,a.props)!=='blender')continue;
   const frame=offlineSource(a.props,source);let byFrame=keys.get(a.props);if(!byFrame){byFrame=new Map();keys.set(a.props,byFrame)}if(!byFrame.has(frame))byFrame.set(frame,await requestKey(a.props,frame));const key=byFrame.get(frame);
   if(!map.has(key))map.set(key,{key,source:frame,assetId:clip.asset,props:a.props});
  }
 }}
 return [...map.values()];
}
export async function verifyOfflineCoverage(project,frames,manifest){
 const needed=await requiredOfflineFrames(project,frames),entries=new Map((manifest?.entries||[]).map(e=>[e.key,e]));
 for(const n of needed){const e=entries.get(n.key);if(!e||e.source!==n.source)throw Error('Missing required offline frame: '+n.assetId+' / '+n.source)}
 return needed;
}
export function wrapOfflineHold(adapter){return {...adapter,draw(ctx,p,e){return adapter.draw(ctx,p,{...e,local:offlineSource(p,e.local)})}}}
export async function createProductionSession(project,{manifest,readBytes,frames,threeFactory=createThreeBackend,blenderFactory=createBlenderBackend}={}){
 const requested=frames??Array.from({length:project.durationInFrames},(_,i)=>i);
 await verifyOfflineCoverage(project,requested,manifest);
 const adapters=[threeFactory({prepareResources:prepareLibraryResources})];
 if(Object.values(project.assets).some(a=>a.kind==='object'&&a.type==='model3d'&&backendId(project,a.props)==='blender'))adapters.push(wrapOfflineHold(blenderFactory(manifest,{readBytes})));
 return createRenderSession(project,adapters);
}
