import React,{useLayoutEffect,useRef,useState} from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame,delayRender,continueRender,cancelRender,staticFile} from 'remotion';
import {createAssetLibrary} from './engine/assets/library.mjs';
import {createProductionSession,requiredOfflineFrames} from './engine/render/production.mjs';
import {instantiateTemplate,prepareTemplate} from './engine/templates/engine.mjs';
import {templateRequests} from './projects/template-probe.mjs';
const get=async path=>{const r=await fetch(staticFile(path));if(!r.ok)throw Error('Missing local file '+path);return r};
export function TemplatePlayer({request}){
 const frame=useCurrentFrame(),ref=useRef(null),latest=useRef(frame),session=useRef(null);latest.current=frame;
 const [handle]=useState(()=>delayRender('Prepare template'));const [ready,setReady]=useState(false),[spec]=useState(()=>instantiateTemplate(request));
 useLayoutEffect(()=>{let live=true,s;const init=async()=>{
  const lib=createAssetLibrary(await (await get('library/manifest.json')).json(),async path=>(await get('library/'+path)).arrayBuffer());
  const {project}=await prepareTemplate(request,{library:lib});
  const frames=Array.from({length:project.durationInFrames},(_,i)=>i),needs=await requiredOfflineFrames(project,frames);
  const manifest=needs.length?await (await get('blender-cache/manifest.json')).json():undefined;
  if(!live)return;s=await createProductionSession(project,{manifest,readBytes:async n=>(await get('blender-cache/'+n)).arrayBuffer(),frames});if(!live){s.dispose();return}session.current=s;await s.prepare();if(live){s.draw(ref.current.getContext('2d'),latest.current);setReady(true);continueRender(handle)}
 };init().catch(e=>{if(live)cancelRender(e)});return()=>{live=false;s?.dispose()}},[request,handle]);
 useLayoutEffect(()=>{if(ready)session.current.draw(ref.current.getContext('2d'),frame)},[frame,ready]);
 return <AbsoluteFill><canvas ref={ref} width={spec.width} height={spec.height} style={{width:'100%',height:'100%'}}/></AbsoluteFill>
}
registerRoot(()=> <>{Object.entries(templateRequests).map(([id,request])=>{const p=instantiateTemplate(request);return <Composition key={id} id={id} component={TemplatePlayer} defaultProps={{request}} width={p.width} height={p.height} fps={p.fps} durationInFrames={p.durationInFrames} calculateMetadata={({props})=>{const x=instantiateTemplate(props.request);return {width:x.width,height:x.height,fps:x.fps,durationInFrames:x.durationInFrames}}}/>})}</>);
