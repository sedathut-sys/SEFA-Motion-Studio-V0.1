import React,{useLayoutEffect,useRef,useState} from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,delayRender,continueRender,cancelRender,staticFile} from 'remotion';
import {createRenderSession} from './engine/render/session.mjs';
import {createThreeBackend} from './engine/render/three.mjs';
import {createAssetLibrary,resolveLibraryProject} from './engine/assets/library.mjs';
import {prepareLibraryResources} from './engine/assets/three-resources.mjs';
import {assetProbe} from './projects/asset-probe.mjs';
const get=async path=>{const res=await fetch(staticFile('library/'+path));if(!res.ok)throw Error('Missing local library file '+path);return res};
export function AssetPlayer({project}){
 const frame=useCurrentFrame(),ref=useRef(null),latest=useRef(frame),session=useRef(null);latest.current=frame;
 const [handle]=useState(()=>delayRender('Verify and prepare visual asset library'));const [ready,setReady]=useState(false);
 useLayoutEffect(()=>{let live=true,s;const run=async()=>{const lib=createAssetLibrary(await (await get('manifest.json')).json(),async path=>(await get(path)).arrayBuffer());const p=await resolveLibraryProject(project,lib);if(!live)return;s=createRenderSession(p,[createThreeBackend({prepareResources:prepareLibraryResources})]);session.current=s;await s.prepare();if(live){s.draw(ref.current.getContext('2d'),latest.current);setReady(true);continueRender(handle)}};run().catch(e=>{if(live)cancelRender(e)});return()=>{live=false;s?.dispose()}},[project,handle]);
 useLayoutEffect(()=>{if(ready)session.current.draw(ref.current.getContext('2d'),frame)},[frame,ready]);return <AbsoluteFill><canvas ref={ref} width={project.width} height={project.height} style={{width:'100%',height:'100%'}}/></AbsoluteFill>
}
const p=assetProbe();registerRoot(()=> <Composition id={p.id} component={AssetPlayer} defaultProps={{project:p}} width={p.width} height={p.height} fps={p.fps} durationInFrames={p.durationInFrames}/>);
