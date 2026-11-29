import React,{useLayoutEffect,useRef,useState} from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,delayRender,continueRender,cancelRender,staticFile} from 'remotion';
import {createAssetLibrary} from './engine/assets/library.mjs';
import {createProductionSession,prepareProductionProject,requiredOfflineFrames} from './engine/render/production.mjs';
import {makeExportPlan,sourceFrame} from './engine/export/profile.mjs';
import {createDrawCache} from './engine/performance/preview.mjs';
import {exportProbe} from './projects/export-probe.mjs';
const get=async path=>{const r=await fetch(staticFile(path));if(!r.ok)throw Error('Missing local file '+path);return r};
function ExportPlayer({project,settings,kind,frame:stillFrame}){
 const frame=useCurrentFrame(),ref=useRef(null),latest=useRef(frame),session=useRef(null),surface=useRef(null),cache=useRef(null);if(!cache.current)cache.current=createDrawCache();latest.current=frame;
 const [handle]=useState(()=>delayRender('Prepare export')), [ready,setReady]=useState(false),[plan]=useState(()=>makeExportPlan(project,settings,kind));
 function draw(f){const c=surface.current,ctx=ref.current.getContext('2d');cache.current.draw(c.getContext('2d'),sourceFrame(plan,kind==='still'?stillFrame:f),(ctx,n)=>session.current.draw(ctx,n));ctx.fillStyle='#000000';ctx.fillRect(0,0,plan.width,plan.height);ctx.drawImage(c,plan.offsetX,plan.offsetY)}
 useLayoutEffect(()=>{let live=true,s;const run=async()=>{
 const lib=createAssetLibrary(await(await get('library/manifest.json')).json(),async path=>(await get('library/'+path)).arrayBuffer());
 const {project:p}=await prepareProductionProject(plan.project,{library:lib,goal:project.commandGoal??'balanced'});
 const frames=kind==='still'?[sourceFrame(plan,stillFrame)]:[...new Set(Array.from({length:plan.frames},(_,i)=>sourceFrame(plan,i)))],needs=await requiredOfflineFrames(p,frames);
 const manifest=needs.length?await(await get('blender-cache/manifest.json')).json():undefined;
 if(!live)return;s=await createProductionSession(p,{manifest,readBytes:async n=>(await get('blender-cache/'+n)).arrayBuffer(),frames});
 if(!live){s.dispose();return}session.current=s;cache.current.invalidate();surface.current=document.createElement('canvas');surface.current.width=plan.contentWidth;surface.current.height=plan.contentHeight;await s.prepare();if(live){draw(latest.current);setReady(true);continueRender(handle)}
 };run().catch(e=>{if(live)cancelRender(e)});return()=>{live=false;s?.dispose()}},[plan,handle]);
 useLayoutEffect(()=>{if(ready)draw(frame)},[frame,ready]);
 return <AbsoluteFill><canvas ref={ref} width={plan.width} height={plan.height} style={{width:'100%',height:'100%'}}/></AbsoluteFill>
}
const defaults={project:exportProbe(),settings:{},kind:'video',frame:0};
registerRoot(()=> <Composition id="ProjectExport" component={ExportPlayer} defaultProps={defaults} width={1920} height={1080} fps={30} durationInFrames={30} calculateMetadata={({props})=>{const p=makeExportPlan(props.project,props.settings,props.kind);return {width:p.width,height:p.height,fps:p.settings.fps,durationInFrames:props.kind==='still'?1:p.frames}}}/>);
