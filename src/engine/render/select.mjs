import {areaLights,atmosphere} from '../quality/environment.mjs';
import {studioLook} from '../quality/look.mjs';
import {validateTimeline} from '../timeline/project.mjs';
import {backendId} from './session.mjs';
export const engineCapabilities=Object.freeze({
 legacy:Object.freeze({features:Object.freeze(['json','scalarPbr','proceduralTexture','camera','keyframes','shadows']),maxPixels:4000000,offline:false}),
 three:Object.freeze({features:Object.freeze(['json','scalarPbr','proceduralTexture','camera','keyframes','shadows','glb','fileMaps','hdri','smoothNormals','studioLook','areaLights','distanceFog']),maxPixels:8294400,offline:false}),
 blender:Object.freeze({features:Object.freeze(['json','scalarPbr','proceduralTexture','camera','keyframes','shadows','smoothNormals','globalIllumination','objectReflections','pathTracing','studioLook','areaLights']),maxPixels:8294400,offline:true})
});
const engines=Object.keys(engineCapabilities),known=new Set(Object.values(engineCapabilities).flatMap(x=>x.features));
export function assetRequirements(props={},library){
 const out=new Set(['camera','keyframes']);
 if(props.model||props.libraryModel&&!library)out.add('json');
 if(props.glbBase64)out.add('glb');
 if(props.libraryModel&&library){const a=library.entry(props.libraryModel);if(a.kind==='model-glb')out.add('glb');else if(a.kind==='model-json')out.add('json');else throw Error('Not a library model')}
 if(props.model?.textures&&Object.keys(props.model.textures).length)out.add('proceduralTexture');
 if(props.libraryEnvironment||props.libraryResources?.environment)out.add('hdri');
 for(const ref of Object.values(props.libraryMaterials||{})){out.add('scalarPbr');if(library){/* Async material inspection is done before selection. */}else out.add('fileMaps')}
 for(const m of Object.values(props.libraryResources?.materials||{})){out.add('scalarPbr');if(Object.keys(m.maps||{}).length)out.add('fileMaps')}
 if(props.render?.studioLook!==undefined){studioLook(props);if(out.has('glb'))throw Error('Studio look currently requires JSON geometry');out.add('studioLook')}
 if(areaLights(props).length)out.add('areaLights');if(atmosphere(props))out.add('distanceFog');
 if(props.render?.shadows!==false)out.add('shadows');
 return [...out].sort();
}
export async function inspectRequirements(props,library){
 if((props.libraryModel||props.libraryMaterials||props.libraryEnvironment)&&!library)throw Error('Library required for selection');
 const f=new Set(assetRequirements(props,library));
 for(const ref of Object.values(props.libraryMaterials||{})){const m=await library.material(ref);if(Object.keys(m.maps).length)f.add('fileMaps')}
 return [...f].sort();
}
export function selectEngine({features=[],width=1280,height=720,frames=1,goal='balanced',available=engines,allowOffline=true,budgetSeconds=null,budgetMiB=null,preferred=null,measurements=null}={}){
 if(!Array.isArray(features)||features.some(f=>!known.has(f)))throw Error('Unknown render requirement');
 if(!['preview','balanced','cinematic'].includes(goal)||!Array.isArray(available)||available.some(e=>!engines.includes(e))||preferred!==null&&!engines.includes(preferred)||![width,height,frames].every(Number.isInteger)||width<1||height<1||frames<1||[budgetSeconds,budgetMiB].some(v=>v!==null&&(!Number.isFinite(v)||v<=0)))throw Error('Invalid engine selection settings');
 const order=goal==='preview'?['legacy','three','blender']:goal==='cinematic'?['blender','three','legacy']:['three','legacy','blender'];
 const candidates=engines.map(id=>{
  const c=engineCapabilities[id],reasons=[];
  if(!available.includes(id))reasons.push('unavailable');
  if(c.offline&&!allowOffline)reasons.push('offline-disabled');
  if(width*height>c.maxPixels)reasons.push('resolution');
  for(const f of features)if(!c.features.includes(f))reasons.push('missing:'+f);
  if(preferred&&id!==preferred)reasons.push('explicit-engine');
  const m=measurements?.engines?.[id],same=measurements?.width===width&&measurements?.height===height;
  const valid=same&&m&&Number.isFinite(m.seconds)&&m.seconds>0&&Number.isFinite(m.peakMiB)&&m.peakMiB>0;
  const estimate=valid?{seconds:m.seconds*frames,peakMiB:m.peakMiB,kind:'sample-extrapolation'}:null;
  if(budgetSeconds!==null&&(!estimate||estimate.seconds>budgetSeconds))reasons.push(estimate?'time-budget':'unmeasured-budget');
  if(budgetMiB!==null&&(!estimate||estimate.peakMiB>budgetMiB))reasons.push(estimate?'memory-budget':'unmeasured-budget');
  return {id,eligible:!reasons.length,reasons,estimate};
 });
 const chosen=order.find(id=>candidates.find(c=>c.id===id).eligible)||null;
 return {chosen,candidates,goal,note:'Capabilities are hard constraints; measurements are scene-specific estimates, not guarantees.'};
}
export async function planRenderProject(project,{library,goal='balanced',available,allowOffline=true,budgetSeconds=null,budgetMiB=null,measurements=null,frames=1,keepExplicit=true}={}){
 validateTimeline(project);const p=JSON.parse(JSON.stringify(project)),decisions=[];
 for(const [assetId,a] of Object.entries(p.assets)){
  if(a.kind!=='object'||a.type!=='model3d')continue;
  const props=a.props||{},features=await inspectRequirements(props,library);
  const preferred=keepExplicit?(props.backend??p.renderBackend??null):null;
  const d=selectEngine({features,width:props.render?.width??640,height:props.render?.height??360,frames,goal,available,allowOffline,budgetSeconds,budgetMiB,measurements,preferred});
  decisions.push({assetId,...d});if(!d.chosen)throw Error('No compatible engine for '+assetId+': '+d.candidates.map(c=>c.id+'='+c.reasons.join(',')).join('; '));
  a.props={...props,backend:d.chosen};
 }
 // Actual asset dispatch is explicit; choose a registered default for the session.
 if(decisions.length)p.renderBackend=decisions[0].chosen;
 return {project:validateTimeline(p),decisions};
}
