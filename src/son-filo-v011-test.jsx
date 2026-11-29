import React,{useLayoutEffect,useRef} from 'react';
import {AbsoluteFill,Composition,registerRoot,useCurrentFrame} from 'remotion';
import {sonFiloTest as p} from './projects/son-filo-v011-test.mjs';
import {renderTimeline} from './engine/timeline/render.mjs';
const Film=()=>{const f=useCurrentFrame(),ref=useRef(null);useLayoutEffect(()=>renderTimeline(ref.current.getContext('2d'),p,f),[f]);return <AbsoluteFill><canvas ref={ref} width={p.width} height={p.height} style={{width:'100%',height:'100%'}}/></AbsoluteFill>};
registerRoot(()=> <Composition id={p.id} component={Film} width={p.width} height={p.height} fps={p.fps} durationInFrames={p.durationInFrames}/>);
