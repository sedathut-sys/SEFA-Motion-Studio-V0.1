import React,{useLayoutEffect,useRef,useState} from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,delayRender,continueRender,cancelRender,staticFile} from 'remotion';
import {createRenderSession} from './engine/render/session.mjs';
import {createBlenderBackend} from './engine/render/blender.mjs';
import {createThreeBackend} from './engine/render/three.mjs';
import {blenderProbe} from './projects/blender-probe.mjs';
const get=async name=>{const res=await fetch(staticFile('blender-cache/'+name));if(!res.ok)throw Error('Missing Blender cache: '+name);return res};
export function BlenderPlayer({project}){
 const frame=useCurrentFrame(),ref=useRef(null),latest=useRef(frame),session=useRef(null);latest.current=frame;
 const [handle]=useState(()=>delayRender('Prepare Blender cache'));const [ready,setReady]=useState(false);
 useLayoutEffect(()=>{let live=true;let s;const init=async()=>{const manifest=await (await get('manifest.json')).json();if(!live)return;
  const adapter=createBlenderBackend(manifest,{readBytes:async name=>(await get(name)).arrayBuffer()});s=createRenderSession(project,[createThreeBackend(),adapter]);session.current=s;await s.prepare();if(live){s.draw(ref.current.getContext('2d'),latest.current);setReady(true);continueRender(handle)}};
 init().catch(e=>{if(live)cancelRender(e)});return()=>{live=false;s?.dispose()}},[project,handle]);
 useLayoutEffect(()=>{if(ready)session.current.draw(ref.current.getContext('2d'),frame)},[frame,ready]);
 return <AbsoluteFill><canvas ref={ref} width={project.width} height={project.height} style={{width:'100%',height:'100%'}}/></AbsoluteFill>
}
const p=blenderProbe();
registerRoot(()=> <Composition id={p.id} component={BlenderPlayer} defaultProps={{project:p}} width={p.width} height={p.height} fps={p.fps} durationInFrames={p.durationInFrames}/>);
