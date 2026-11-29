import React,{useLayoutEffect,useRef,useState} from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,delayRender,continueRender,cancelRender,staticFile} from 'remotion';
import {createAssetLibrary} from './engine/assets/library.mjs';
import {prepareProductionProject,createProductionSession} from './engine/render/production.mjs';
import {productionProbe} from './projects/production-probe.mjs';
const get=async path=>{const r=await fetch(staticFile(path));if(!r.ok)throw Error('Missing local file '+path);return r};
export function ProductionPlayer({project}){
 const frame=useCurrentFrame(),ref=useRef(null),latest=useRef(frame),session=useRef(null);latest.current=frame;
 const [handle]=useState(()=>delayRender('Prepare complete production session'));const [ready,setReady]=useState(false);
 useLayoutEffect(()=>{let live=true,s;const init=async()=>{
  const lib=createAssetLibrary(await (await get('library/manifest.json')).json(),async path=>(await get('library/'+path)).arrayBuffer());
  const {project:p}=await prepareProductionProject(project,{library:lib,goal:'balanced'});
  const manifest=await (await get('blender-cache/manifest.json')).json();if(!live)return;
  s=await createProductionSession(p,{manifest,readBytes:async name=>(await get('blender-cache/'+name)).arrayBuffer()});if(!live){s.dispose();return}
  session.current=s;await s.prepare();if(live){s.draw(ref.current.getContext('2d'),latest.current);setReady(true);continueRender(handle)}
 };init().catch(e=>{if(live)cancelRender(e)});return()=>{live=false;s?.dispose()}},[project,handle]);
 useLayoutEffect(()=>{if(ready)session.current.draw(ref.current.getContext('2d'),frame)},[frame,ready]);
 return <AbsoluteFill><canvas ref={ref} width={project.width} height={project.height} style={{width:'100%',height:'100%'}}/></AbsoluteFill>
}
const p=productionProbe();registerRoot(()=> <Composition id={p.id} component={ProductionPlayer} defaultProps={{project:p}} width={p.width} height={p.height} fps={p.fps} durationInFrames={p.durationInFrames}/>);
