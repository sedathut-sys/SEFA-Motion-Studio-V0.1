import React,{useLayoutEffect,useRef,useState} from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,delayRender,continueRender,cancelRender} from 'remotion';
import {createRenderSession} from './engine/render/session.mjs';
import {createThreeBackend} from './engine/render/three.mjs';
import {qualityProbe,glbProbe} from './projects/render-probe.mjs';
export const BackendPlayer=({project})=>{
 const frame=useCurrentFrame(),ref=useRef(null),latest=useRef(frame),session=useRef(null);latest.current=frame;
 const [handle]=useState(()=>delayRender('Prepare selected render backend'));
 const [ready,setReady]=useState(false);
 useLayoutEffect(()=>{let live=true;const s=createRenderSession(project,[createThreeBackend()]);session.current=s;s.prepare().then(()=>{if(live){s.draw(ref.current.getContext('2d'),latest.current);setReady(true);continueRender(handle)}}).catch(e=>{if(live)cancelRender(e)});return()=>{live=false;s.dispose()}},[project,handle]);
 useLayoutEffect(()=>{if(ready)session.current.draw(ref.current.getContext('2d'),frame)},[frame,ready]);
 return <AbsoluteFill><canvas ref={ref} width={project.width} height={project.height} style={{width:'100%',height:'100%'}}/></AbsoluteFill>;
};
const legacy=qualityProbe('legacy'),three=qualityProbe('three'),glb=glbProbe();
export const RenderProbeCompositions=()=> <>{[legacy,three,glb].map(p=><Composition key={p.id} id={p.id} component={BackendPlayer} defaultProps={{project:p}} width={p.width} height={p.height} fps={p.fps} durationInFrames={p.durationInFrames}/>)}</>;
registerRoot(RenderProbeCompositions);
